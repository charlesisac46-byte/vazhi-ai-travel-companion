import { createClientFromRequest } from 'npm:@base44/sdk@0.8.49';
import { secrets } from 'base44:runtime';
import { stripFormatting } from '../../shared/textFormat.ts';
import { generateItinerary, planSpokenSummary } from '../../shared/planGenerator.ts';
import { cleanPlaces, catalogForAI, FARE_FACTS, CROWD_KEY_HELP, chennaiNow } from '../../shared/chennai.ts';
import { makeAI } from '../../shared/openai.ts';
import { publicViewer, paidAIRestriction } from '../../shared/publicViewer.ts';

function detectPlanRequest(message) {
  const lower = message.toLowerCase();
  const wantsPlan = /(plan|itinerary|trip)/.test(lower) && /(create|make|generate|suggest|build|design|plan for|plan a)/.test(lower);
  if (!wantsPlan) return null;

  const budgetMatch = lower.match(/₹\s?(\d{3,6})|(\d{3,6})\s?(rupees|rs\.?|₹)/);
  const budget = budgetMatch ? Number(budgetMatch[1] || budgetMatch[2]) : null;
  if (!budget) return null;

  const daysMatch = lower.match(/(\d+)\s*-?\s*day/);
  const tripLength = daysMatch ? Number(daysMatch[1]) : 1;

  let relationship = 'solo';
  let groupSize = 1;
  if (/\bcouple\b/.test(lower)) { relationship = 'couple'; groupSize = 2; }
  else if (/\bfamil(y|ies)\b/.test(lower)) { relationship = 'family'; groupSize = 4; }
  else if (/\bfriends?\b/.test(lower)) { relationship = 'friends'; groupSize = 3; }
  else if (/\bsolo\b|\balone\b|\bmyself\b/.test(lower)) { relationship = 'solo'; groupSize = 1; }

  const groupMatch = lower.match(/(\d+)\s*(people|persons|pax|of us)/);
  if (groupMatch) groupSize = Number(groupMatch[1]);

  return { budget, tripLength, relationship, groupSize };
}

function extractBudget(message) {
  const lower = String(message || '').toLowerCase();
  const m = lower.match(/₹\s?(\d{3,6})|(\d{3,6})\s?(rupees|rs\.?|₹)/);
  return m ? Number(m[1] || m[2]) : null;
}

const CATEGORY_HINTS = [
  ['beach', /\bbeach(es)?\b|கடற்கரை/],
  ['temple', /\btemple(s)?\b|கோவில்|கோயில்/],
  ['food', /\bfood|eat|restaurant|cafe|breakfast|lunch|dinner|சாப்பாடு|உணவு|ஹோட்டல்/],
  ['shopping', /\bshopping|shop|market|bazaar|வாங்க|சந்தை/],
  ['nature', /\bnature|park|garden|eco|wetland|இயற்கை|பூங்கா/],
  ['museum', /\bmuseum|அருங்காட்சியகம்/],
  ['heritage', /\bheritage|historical|history|பாரம்பரியம்|வரலாறு/],
  ['church', /\bchurch(es)?\b|தேவாலயம்/],
  ['quiet', /\bquiet|peaceful|calm|less crowded|not crowded|uncrowded|அமைதியான|கூட்டம் குறை/]
];

function needsLiveWebSearch(message) {
  const lower = String(message || '').toLowerCase();
  return (
    /\b(now|today|tonight|currently|latest|recent|new|newly opened|opened|opening|this week|upcoming)\b/.test(lower) ||
    /\b(crowd|crowded|busy|less crowded|quiet|popular now|how crowded)\b|கூட்டம்|அமைதியான/.test(lower) ||
    /\b(recommend|suggest|find|where can i|where should i|good place|best place|places to visit|things to do|restaurant|cafe|food|shopping|shop)\b/.test(lower)
  );
}

function extractWebSources(response) {
  const seen = new Set();
  const sources = [];
  for (const item of (response && response.output) || []) {
    if (item.type !== 'message') continue;
    for (const part of item.content || []) {
      for (const ann of part.annotations || []) {
        if (ann.type === 'url_citation' && ann.url && !seen.has(ann.url)) {
          seen.add(ann.url);
          sources.push({ title: ann.title || ann.url, url: ann.url });
        }
      }
    }
  }
  return sources.slice(0, 6);
}

function buildExploreContext(rawPlaces, message, language, savedPlans) {
  const places = cleanPlaces(rawPlaces);
  const catalog = catalogForAI(places, language);
  const lower = String(message || '').toLowerCase();
  const now = chennaiNow();
  const queryBudget = extractBudget(message);
  const requestedCats = new Set(CATEGORY_HINTS.filter(([, re]) => re.test(lower)).map(([key]) => key));
  const wantsCrowd = /\bcrowd|busy|quiet|peaceful|less crowded|uncrowded\b|கூட்டம்|அமைதியான/.test(lower);
  const scored = catalog.map((item, idx) => {
    const original = places[idx];
    const name = String(original.name || '').toLowerCase();
    const area = String(original.area || '').toLowerCase();
    let score = 0;
    if (name && lower.includes(name)) score += 40;
    if (area && lower.includes(area)) score += 20;
    if (requestedCats.has(item.cat)) score += 10;
    if (requestedCats.has('shopping') && ['market', 'mall'].includes(item.cat)) score += 10;
    if (requestedCats.has('nature') && ['nature', 'park'].includes(item.cat)) score += 10;
    if (requestedCats.has('heritage') && ['heritage', 'church'].includes(item.cat)) score += 10;
    if (requestedCats.has('quiet') && Array.isArray(item.tags) && item.tags.map(String).includes('quiet')) score += 10;
    if (requestedCats.has('quiet') && String(item.crowd || '')[now.tod === 'morning' ? 0 : now.tod === 'afternoon' ? 1 : 2] === 'l') score += 8;
    if (wantsCrowd && String(item.crowd || '')[now.tod === 'morning' ? 0 : now.tod === 'afternoon' ? 1 : 2] === 'l') score += 5;
    if (queryBudget !== null) score += item.costPP <= queryBudget ? 3 : -2;
    if (item.hidden) score += 1;
    return { item: { ...item, nameEn: original.name, description: original.description ? String(original.description).slice(0, 140) : undefined }, score };
  });

  scored.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));
  const selected = scored.slice(0, 120).map((x) => x.item);
  const selectedIds = new Set(selected.map((x) => x.id));
  // Keep a little category coverage so a generic question can still discover useful options.
  for (const cat of ['beach', 'food', 'market', 'park', 'museum', 'temple', 'heritage', 'mall', 'church']) {
    const extra = scored.find((x) => x.item.cat === cat && !selectedIds.has(x.item.id));
    if (extra) { selected.push(extra.item); selectedIds.add(extra.item.id); }
  }

  const planContext = (Array.isArray(savedPlans) ? savedPlans : []).slice(0, 5).map((p) => ({
    title: p.title || '', budget: Number(p.budget) || 0, groupSize: Number(p.groupSize) || 1,
    tripLength: Number(p.tripLength) || 1, interests: Array.isArray(p.interests) ? p.interests.slice(0, 8) : []
  }));

  return { now, queryBudget, catalog: selected, planContext };
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await publicViewer(base44);

    const body = await req.json().catch(() => ({}));
    const guest = !user || body.guest === true;
    const message = String(body.message || '').slice(0, 2000);
    const language = body.language === 'ta' ? 'ta' : 'en';
    const suppliedPlanContext = !guest && Array.isArray(body.planContext) ? body.planContext : [];
    if (!message) return Response.json({ error: 'message required' }, { status: 400 });
    const accessError = paidAIRestriction(user, body.guest, language);
    if (accessError) return accessError;

    // Normal Chat and Voice requests also get live Explore data. This keeps one source of truth
    // for place names, areas, prices, hidden-gem flags and time-based crowd information.
    let exploreContext = { now: chennaiNow(), queryBudget: extractBudget(message), catalog: [], planContext: [] };
    try {
      const [rawPlaces, recentPlans] = await Promise.all([
        base44.entities.Place.list('-created_date', 300),
        guest ? Promise.resolve([]) : base44.entities.Plan.list('-created_date', 5).catch(() => [])
      ]);
      exploreContext = buildExploreContext(rawPlaces, message, language, recentPlans);
    } catch (e) {
      console.error('Explore context load failed:', e && e.message);
    }
    const activePlanContext = suppliedPlanContext.length ? suppliedPlanContext : exploreContext.planContext;

    const planIntent = detectPlanRequest(message);
    if (guest && planIntent) { planIntent.tripLength = Math.max(1, Math.min(7, planIntent.tripLength)); planIntent.groupSize = Math.max(1, Math.min(30, planIntent.groupSize)); }
    if (planIntent) {
      const ai = makeAI(secrets.get('OPENAI_API_KEY'));
      const plan = await generateItinerary(ai, base44, {
        budget: planIntent.budget,
        groupSize: planIntent.groupSize,
        tripLength: planIntent.tripLength,
        relationship: planIntent.relationship,
        interests: [],
        language
      });
      if (plan && plan.title) {
        const localPlan = {
          title: plan.title,
          language,
          budget: planIntent.budget,
          groupSize: planIntent.groupSize,
          tripLength: planIntent.tripLength,
          relationship: planIntent.relationship,
          interests: [],
          summary: plan.summary || '',
          totalEstimatedCost: plan.totalEstimatedCost || 0,
          itinerary: plan.days || [],
          status: 'active'
        };
        if (!guest) await base44.entities.Plan.create(localPlan);
        const intro = language === 'ta'
          ? 'உங்கள் திட்டத்தை உருவாக்கி திட்டம் தாவலில் சேர்த்துவிட்டேன். இதுதான். '
          : "I've created this plan and added it to your Plan tab. Here it is. ";
        const reply = stripFormatting(intro + planSpokenSummary(plan, {
          budget: planIntent.budget,
          groupSize: planIntent.groupSize,
          tripLength: planIntent.tripLength,
          language
        }));
        return Response.json({ reply, ...(guest ? { localPlan } : {}) });
      }
    }

    const liveWeb = !guest && needsLiveWebSearch(message);
    const sys = `You are Vazhi, a helpful Chennai travel and local assistant.
Always reply in the exact language the user speaks or writes in: Tamil or English. Keep answers concise, natural and clean for a mobile UI.

LIVE EXPLORE DATA BELOW IS YOUR PREFERRED, VERIFIED LOCAL SOURCE.
- Use the catalog as your first choice when recommending places, food, shopping, hidden gems, areas, typical costs, budget tiers or crowd levels, because this data is verified by the app.
- You may ALSO use your own knowledge of real, well-known Chennai places and crowds when the catalog does not cover the user's question. You know many genuine Chennai spots (e.g. Marina Beach, Marina at sunset, Mylapore Kapaleeshwarar, San Thome Basilica, Elliot's Beach, Besant Nagar, VGP, Guindy National Park, DakshinaChitra, Anna Centenary Library, Express Avenue, Phoenix Marketcity, Pondy Bazaar, T Nagar, Marina/Beach metro, etc.). Feel free to recommend these real places and give honest, useful guidance.
- When you recommend a place from your own knowledge that is NOT in the catalog, give a short, honest note like "not in my Explore list but well worth it". Never fabricate fake addresses, exact phone numbers, exact prices, or exact opening hours — keep those general and approximate.
- Prefer catalog places when they fit, so the user gets data the app can verify.
- costPP means typical cost per person in rupees. It is an estimate, not a guaranteed current price. Never present it as an exact live price.
- crowd is three letters for morning, afternoon, evening: l = low, m = medium, h = high. Current Chennai time is ${exploreContext.now.text}, currently ${exploreContext.now.tod}. Use the matching crowd letter when the user asks what is less crowded now. For a famous place not in the catalog, use your general knowledge of typical Chennai crowd patterns by time of day (beaches busiest late evening, temples busiest mornings and festival days, malls busiest evenings and weekends).
- A hidden=true place is a lesser-known Explore place.
- If the user gives a budget, respect it when suggesting options and prefer options whose total can realistically fit. The user's stated request budget is ${exploreContext.queryBudget !== null ? 'Rs ' + exploreContext.queryBudget : 'not stated'}.
- Never force the user to spend their whole budget in ordinary advice. For a trip-plan request, the dedicated planner handles the detailed budget math.
- For fares, use these app facts and call them approximate because fares can change: ${FARE_FACTS}
- Use area and zone information in the catalog when explaining where places are or how to group nearby stops. Do not invent exact road distances or travel times.
- For current crowd questions, prefer live web search when available. If a current crowd signal cannot be verified, say so instead of guessing.
- For new or recently opened places, prefer live web search and clearly treat them as web-discovered, not curated Explore data.

LIVE WEB SEARCH FOR THIS REQUEST: ${liveWeb ? 'YES' : 'NO'}

RECENT SAVED PLAN CONTEXT:
${JSON.stringify(activePlanContext)}

RELEVANT EXPLORE CATALOG:
${JSON.stringify(exploreContext.catalog)}

${CROWD_KEY_HELP}`;

    let raw = '';
    let sources = [];
    if (liveWeb) {
      const openaiRes = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + secrets.get('OPENAI_API_KEY')
      },
      body: JSON.stringify({
        model: 'gpt-5.4-mini',
        tools: [{
          type: 'web_search',
          user_location: { type: 'approximate', country: 'IN', region: 'Tamil Nadu', city: 'Chennai', timezone: 'Asia/Kolkata' }
        }],
        tool_choice: 'required',
        input: [{ role: 'system', content: sys }, { role: 'user', content: message }]
      })
    });

      if (!openaiRes.ok) {
        const errText = await openaiRes.text();
        console.error('OpenAI Responses request failed:', errText);
        throw new Error('Live search is temporarily unavailable');
      }
      const openaiData = await openaiRes.json();
      raw = openaiData.output_text || '';
      sources = extractWebSources(openaiData);
    } else {
      const openaiRes = await fetch('https://api.openai.com/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + secrets.get('OPENAI_API_KEY')
          },
          body: JSON.stringify({
            model: 'gpt-5.4-mini',
            ...(guest ? { max_completion_tokens: 1000 } : {}),
            messages: [{ role: 'system', content: guest ? sys + `\nReply only in ${language === 'ta' ? 'Tamil script' : 'English'}. For Tamil, use no Latin letters, even for place names and app labels: use மெரினா கடற்கரை and சுற்றிப் பாருங்கள் instead of Marina Beach and Explore. Do not claim live verification.` : sys }, { role: 'user', content: message }]
          })
        }
      );
      if (!openaiRes.ok) {
        const errText = await openaiRes.text();
        console.error('OpenAI request failed:', errText);
        throw new Error('OpenAI request failed');
      }
      const openaiData = await openaiRes.json();
      raw = openaiData.choices && openaiData.choices[0] && openaiData.choices[0].message ? openaiData.choices[0].message.content : '';
    }

    const reply = stripFormatting(raw).replace(/【[^】]*】/g, '').trim();
    return Response.json({ reply, sources });
  } catch (error) {
    console.error('chatReply error:', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}