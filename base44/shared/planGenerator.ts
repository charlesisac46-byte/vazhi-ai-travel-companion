import { stripFormatting } from './textFormat.ts';
import { cleanPlaces, catalogForAI, zoneOf, placeKey, roundTo10, FARE_FACTS, CROWD_KEY_HELP } from './chennai.ts';

// ---------------------------------------------------------------------------
// How planning works
// 1. GPT (gpt-5.4-mini) receives EVERY place in the database (cost, crowd by time, area,
//    hidden-gem flag) and designs the whole trip: places, meals, transport, shopping.
// 2. The server never trusts the AI's maths. Place prices come from the database, then
//    fitBudget() guarantees the total is never above the budget and is at least 90 percent
//    of it (it tops the plan up with a shopping and treats allowance if needed).
// 3. If OpenAI is unreachable, a built-in planner (same rules) still returns a full plan.
// ---------------------------------------------------------------------------

const RELATIONSHIP_GUIDANCE = {
  couple: 'This trip is for a romantic couple. Favor scenic, quiet, and intimate spots (beaches at sunset, quiet gardens, cozy cafes) over crowded family attractions.',
  family: 'This trip is for a family, likely with children. Favor kid-friendly, safe, easy-going spots (parks, museums, family restaurants) and avoid adult-oriented nightlife.',
  friends: 'This trip is for a group of friends. Favor fun, social, lively spots (markets, street food, group activities, photogenic places).',
  solo: 'This trip is for a solo traveler. Favor safe, easy-to-navigate spots and flexible pacing.'
};

const RELATIONSHIP_CATEGORY_PRIORITY = {
  couple: ['beach', 'park', 'heritage', 'church', 'temple', 'nature', 'museum', 'market', 'mall'],
  family: ['park', 'museum', 'beach', 'nature', 'temple', 'church', 'heritage', 'mall', 'market'],
  friends: ['market', 'beach', 'mall', 'nature', 'heritage', 'museum', 'park', 'temple', 'church'],
  solo: ['museum', 'heritage', 'temple', 'church', 'nature', 'park', 'market', 'beach', 'mall']
};

// The interest chips in the Plan screen and the place categories in the database.
const INTEREST_TO_CATS = {
  beaches: ['beach'], temples: ['temple'], food: ['food'], shopping: ['market', 'mall'],
  nature: ['nature', 'park'], heritage: ['heritage', 'church'], markets: ['market'], museums: ['museum']
};

const MIN_SHARE = 0.9;
const AIM_SHARE = 0.95;

const T = {
  en: {
    day: 'Day', meal: 'Local meal', mealDesc: 'A filling local meal for the group.',
    transport: 'Autos and local transport', transportDesc: 'Autos or cabs between the stops of the day.',
    shopping: 'Shopping and treats', shoppingDesc: 'Room for souvenirs, snacks, tea and small treats.'
  },
  ta: {
    day: 'நாள்', meal: 'உள்ளூர் உணவு', mealDesc: 'குழுவுக்கு வயிறு நிறைய உள்ளூர் உணவு.',
    transport: 'ஆட்டோ மற்றும் உள்ளூர் போக்குவரத்து', transportDesc: 'அன்றைய இடங்களுக்கு இடையே ஆட்டோ அல்லது கார்.',
    shopping: 'ஷாப்பிங் மற்றும் சிற்றுண்டி', shoppingDesc: 'நினைவுப் பொருட்கள், சிற்றுண்டி, தேநீர் மற்றும் சிறிய விருந்துகளுக்கான தொகை.'
  }
};

const PLAN_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'summary', 'days'],
  properties: {
    title: { type: 'string' },
    summary: { type: 'string' },
    days: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['day', 'title', 'items'],
        properties: {
          day: { type: 'integer' },
          title: { type: 'string' },
          items: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['kind', 'placeId', 'name', 'description', 'time', 'duration', 'costTotal'],
              properties: {
                kind: { type: 'string', enum: ['place', 'meal', 'transport', 'shopping', 'activity', 'stay'] },
                placeId: { type: 'string' },
                name: { type: 'string' },
                description: { type: 'string' },
                time: { type: 'string' },
                duration: { type: 'string' },
                costTotal: { type: 'number' }
              }
            }
          }
        }
      }
    }
  }
};

const sumDay = (d) => d.items.reduce((s, i) => s + i.cost, 0);
const sumDays = (days) => days.reduce((s, d) => s + sumDay(d), 0);

// Turn the AI answer into trusted items. Prices of database places always come from the database.
function normalizeAIPlan(parsed, { byId, groupSize, tripLength, language }) {
  const seen = new Set();
  const out = [];
  const rawDays = Array.isArray(parsed && parsed.days) ? parsed.days.slice(0, tripLength) : [];
  rawDays.forEach((rd, idx) => {
    const items = [];
    for (const it of (Array.isArray(rd.items) ? rd.items : [])) {
      const place = it.placeId ? byId.get(it.placeId) : null;
      if (place) {
        const key = placeKey(place);
        if (seen.has(key)) continue;
        seen.add(key);
        const isFood = place.category === 'food';
        const localDesc = (language === 'ta' && place.descriptionTamil) ? place.descriptionTamil : (place.description || '');
        items.push({
          type: isFood ? 'meal' : (place.category === 'hotel' ? 'stay' : 'place'),
          fixed: true,
          name: (language === 'ta' && place.nameTamil) ? place.nameTamil : place.name,
          description: stripFormatting(it.description) || localDesc,
          area: place.area || '',
          time: String(it.time || ''),
          duration: String(it.duration || ''),
          cost: Math.round(place.typicalCost * groupSize)
        });
      } else {
        const type = ['meal', 'transport', 'shopping', 'activity', 'stay'].includes(it.kind) ? it.kind : 'activity';
        const cost = roundTo10(Number(it.costTotal) || 0);
        items.push({
          type, fixed: false,
          name: stripFormatting(it.name) || (T[language] || T.en)[type] || 'Stop',
          description: stripFormatting(it.description),
          area: '', time: String(it.time || ''), duration: String(it.duration || ''), cost
        });
      }
    }
    out.push({ day: idx + 1, title: stripFormatting(rd.title), items });
  });
  return out;
}

// Guarantee: total <= budget, and total >= 90 percent of budget.
function fitBudget(days, budget, language) {
  const t = T[language] || T.en;
  const allItems = () => days.flatMap((d) => d.items);

  if (sumDays(days) > budget) {
    const flex = allItems().filter((i) => !i.fixed);
    const flexTotal = flex.reduce((s, i) => s + i.cost, 0);
    const fixedTotal = sumDays(days) - flexTotal;
    if (fixedTotal <= budget) {
      const factor = flexTotal > 0 ? (budget - fixedTotal) / flexTotal : 0;
      for (const i of flex) i.cost = Math.floor((i.cost * factor) / 10) * 10;
    } else {
      for (const i of flex) i.cost = 0;
      while (sumDays(days) > budget) {
        let worst = null; let worstDay = null;
        for (const d of days) for (const i of d.items) if (i.fixed && (!worst || i.cost > worst.cost)) { worst = i; worstDay = d; }
        if (!worst) break;
        worstDay.items = worstDay.items.filter((i) => i !== worst);
      }
    }
  }
  // Remove empty paid lines that ended up at zero (transport / meals / shopping).
  for (const d of days) d.items = d.items.filter((i) => i.fixed || i.cost > 0);

  const min = Math.ceil(budget * MIN_SHARE);
  const aim = Math.floor(budget * AIM_SHARE);
  if (sumDays(days) < min && days.length) {
    const shortfall = aim - sumDays(days);
    const n = days.length;
    const base = Math.floor(shortfall / n / 10) * 10;
    const rest = Math.floor((shortfall - base * n) / 10) * 10;
    days.forEach((d, idx) => {
      const add = base + (idx === n - 1 ? rest : 0);
      if (add < 10) return;
      const existing = d.items.find((i) => i.type === 'shopping');
      if (existing) { existing.cost += add; return; }
      const lastArea = [...d.items].reverse().find((i) => i.area);
      d.items.push({
        type: 'shopping', fixed: false, name: t.shopping, description: t.shoppingDesc,
        area: lastArea ? lastArea.area : '', time: '6:30 PM', duration: '1 hr', cost: add
      });
    });
  }
  // Final safety net.
  let guard = 0;
  while (sumDays(days) > budget && guard++ < 200) {
    const biggest = allItems().filter((i) => !i.fixed).sort((a, b) => b.cost - a.cost)[0];
    if (!biggest) break;
    biggest.cost = Math.max(0, biggest.cost - 10);
  }
  return days;
}

async function planWithAI(ai, ctx) {
  const { catalog, budget, groupSize, tripLength, relationship, interests, language } = ctx;
  const min = Math.ceil(budget * MIN_SHARE);
  const aim = Math.floor(budget * AIM_SHARE);
  const langName = language === 'ta' ? 'Tamil (தமிழ்)' : 'English';
  const autos = Math.ceil(groupSize / 3);
  const cabs = Math.ceil(groupSize / 4);

  const system = `You are Vazhi, an expert local Chennai trip planner. You design complete, realistic trips that sensibly spend the traveller's whole budget.

TRIP: ${tripLength} day(s), ${groupSize} people (${relationship}), total budget Rs ${budget} for the whole group and all days together.
INTERESTS: ${interests.length ? interests.join(', ') : 'no preference'}. The interest chips map to catalog categories: Beaches=beach, Temples=temple, Food=food, Shopping=market and mall, Nature=nature and park, Heritage=heritage and church, Markets=market, Museums=museum.
${RELATIONSHIP_GUIDANCE[relationship] || ''}

BUDGET RULES (most important):
1. All item costs added together must be between Rs ${min} and Rs ${budget}. Aim for about Rs ${aim}. Never exceed Rs ${budget}.
2. costTotal is the cost for the WHOLE group of ${groupSize} for that item, in rupees.
3. Spend the money across the whole trip: entry fees and paid experiences, every meal, local transport, and shopping or treats. A large budget should use premium places and better restaurants from the catalog (tier premium). A small budget should use free or low-cost places and cheap local food.
4. If a catalog place is used, set kind "place", set placeId to its id, and costTotal to costPP x ${groupSize}.
5. Meals: prefer catalog places with cat "food" (their costPP is the meal cost per person). If none fits, use kind "meal", placeId "", and a realistic price for the whole group.
6. Transport: exactly one kind "transport" item per day, placeId "", covering all legs of that day. Price it from the real distances between that day's stops. ${groupSize} people need ${autos} auto(s) (3 per auto) or ${cabs} cab(s) (4 per cab).
7. Use a hotel stay (kind "stay") only if the trip has 2 or more days and the budget clearly allows it while still paying for food and transport.
8. Use kind "shopping" or "activity" (placeId "") for extras such as souvenirs, snacks, boat rides, to bring the total near the aim.

ROUTE RULES:
- Each day stays inside one travel zone (zone field). City and south can be combined in one day. Zones ecr and far are separate day trips: use them only if the trip has 2 or more days or the budget is above Rs 6000, and never mix them with city places on the same day.
- Never repeat a place and never use two entries for the same real place.
- Order stops so travel is short. Put each place at a time of day when its crowd letter is l if possible. ${CROWD_KEY_HELP}
- Mix well-known places with hidden ones (hidden true) that match the interests.
- Plan 5 to 8 items per day including meals and the transport line.

STYLE: title and summary must not mention rupee amounts. Descriptions are one short plain sentence, no symbols, no markdown. Write title, summary, day titles, descriptions and the names of non-catalog items in ${langName}. time looks like "9:00 AM", duration looks like "1 hr".

CHENNAI FARES: ${FARE_FACTS}

CATALOG (the only places you may use): ${JSON.stringify(catalog)}`;

  const messages = [{ role: 'system', content: system }, { role: 'user', content: 'Create the plan now.' }];
  let parsed = await ai.json(messages, 'trip_plan', PLAN_SCHEMA);
  let days = normalizeAIPlan(parsed, ctx);
  let total = sumDays(days);

  // One revision only when the first draft misses the budget by a lot.
  if (total < budget * 0.8 || total > budget * 1.05) {
    try {
      messages.push({ role: 'assistant', content: JSON.stringify(parsed) });
      messages.push({
        role: 'user',
        content: total < budget * 0.8
          ? 'This plan only adds up to Rs ' + total + ', far below the minimum of Rs ' + min + '. Revise the whole plan so the total is close to Rs ' + aim + ' and never above Rs ' + budget + ': choose better restaurants, paid or premium experiences from the catalog, realistic transport and shopping. Return the full plan again.'
          : 'This plan adds up to Rs ' + total + ', above the budget of Rs ' + budget + '. Revise the whole plan so the total is close to Rs ' + aim + '. Return the full plan again.'
      });
      const parsed2 = await ai.json(messages, 'trip_plan', PLAN_SCHEMA);
      const days2 = normalizeAIPlan(parsed2, ctx);
      const total2 = sumDays(days2);
      if (Math.abs(total2 - aim) < Math.abs(total - aim)) { parsed = parsed2; days = days2; total = total2; }
    } catch (e) {
      console.error('Plan revision failed, keeping first draft:', e && e.message);
    }
  }
  return { title: stripFormatting(parsed.title), summary: stripFormatting(parsed.summary), days };
}

// ---------------------------------------------------------------------------
// Built-in planner used only if OpenAI cannot be reached.
// ---------------------------------------------------------------------------
function fallbackPlan(places, { budget, groupSize, tripLength, relationship, interests, language }) {
  const t = T[language] || T.en;
  const prio = RELATIONSHIP_CATEGORY_PRIORITY[relationship] || RELATIONSHIP_CATEGORY_PRIORITY.solo;
  const wantedCats = new Set();
  for (const i of interests) for (const c of (INTEREST_TO_CATS[String(i).toLowerCase()] || [])) wantedCats.add(c);

  const usable = places.filter((p) => ['city', 'south'].includes(zoneOf(p.area)));
  const dayBudget = (budget * AIM_SHARE) / tripLength;
  const vehicles = Math.ceil(groupSize / 3);
  const used = new Set();
  const score = (p) => {
    let s = p.lesserKnown ? 3 : 0;
    const r = prio.indexOf(p.category);
    s += r >= 0 ? (prio.length - r) : 0;
    if (wantedCats.has(p.category)) s += 6;
    return s;
  };
  const desc = (p) => (language === 'ta' && p.descriptionTamil) ? p.descriptionTamil : (p.description || '');
  const nm = (p) => (language === 'ta' && p.nameTamil) ? p.nameTamil : p.name;
  const days = [];

  for (let d = 1; d <= tripLength; d++) {
    const zone = d % 2 === 1 ? 'city' : 'south';
    let pool = usable.filter((p) => !used.has(placeKey(p)) && zoneOf(p.area) === zone);
    if (pool.length < 6) pool = usable.filter((p) => !used.has(placeKey(p)));

    const sights = pool.filter((p) => p.category !== 'food' && p.category !== 'hotel')
      .sort((a, b) => score(b) - score(a));
    const picked = [];
    let spent = 0;
    for (const p of sights) {
      if (picked.length >= 3) break;
      const c = Math.round(p.typicalCost * groupSize);
      if (spent + c > dayBudget * 0.45) continue;
      picked.push(p); spent += c; used.add(placeKey(p));
    }

    const mealPP = (dayBudget * 0.35) / 2 / groupSize;
    const foods = pool.filter((p) => p.category === 'food' && !used.has(placeKey(p)) && p.typicalCost <= mealPP * 1.3)
      .sort((a, b) => b.typicalCost - a.typicalCost);
    const meals = [];
    for (let m = 0; m < 2; m++) {
      const f = foods[m];
      if (f) { used.add(placeKey(f)); meals.push({ place: f }); } else meals.push({ place: null });
    }

    const items = [];
    const times = ['9:00 AM', '1:00 PM', '3:00 PM', '5:00 PM', '8:00 PM'];
    const sightItem = (p, time) => ({
      type: 'place', fixed: true, name: nm(p), description: desc(p), area: p.area || '', time, duration: '1.5 hrs',
      cost: Math.round(p.typicalCost * groupSize)
    });
    const mealItem = (m, time) => m.place
      ? { type: 'meal', fixed: true, name: nm(m.place), description: desc(m.place), area: m.place.area || '', time, duration: '1 hr', cost: Math.round(m.place.typicalCost * groupSize) }
      : { type: 'meal', fixed: false, name: t.meal, description: t.mealDesc, area: '', time, duration: '1 hr', cost: roundTo10(mealPP * groupSize) };

    if (picked[0]) items.push(sightItem(picked[0], times[0]));
    items.push(mealItem(meals[0], times[1]));
    if (picked[1]) items.push(sightItem(picked[1], times[2]));
    if (picked[2]) items.push(sightItem(picked[2], times[3]));
    items.push(mealItem(meals[1], times[4]));
    const legs = Math.max(1, picked.length + 1);
    items.push({
      type: 'transport', fixed: false, name: t.transport, description: t.transportDesc, area: '', time: 'All day', duration: '',
      cost: roundTo10(Math.min(legs * 90 * vehicles, dayBudget * 0.25))
    });
    days.push({ day: d, title: '', items });
  }
  return days;
}

export async function generateItinerary(ai, base44, { budget, groupSize, tripLength, relationship, interests, language }) {
  // Clamp caller-supplied numbers to sane bounds (CWE-400).
  tripLength = Math.min(Math.max(Math.round(Number(tripLength)) || 1, 1), 14);
  groupSize = Math.min(Math.max(Math.round(Number(groupSize)) || 1, 1), 50);
  budget = Math.min(Math.max(Math.round(Number(budget)) || 100, 100), 200000);
  language = language === 'ta' ? 'ta' : 'en';
  relationship = RELATIONSHIP_GUIDANCE[relationship] ? relationship : 'solo';
  interests = Array.isArray(interests) ? interests.map((i) => String(i).slice(0, 30)).slice(0, 12) : [];

  const raw = await base44.entities.Place.list('-created_date', 300);
  const places = cleanPlaces(raw);
  const byId = new Map(places.map((p) => [p.id, p]));
  const ctx = { byId, catalog: catalogForAI(places, language), budget, groupSize, tripLength, relationship, interests, language };

  let days = null;
  let title = '';
  let summary = '';
  try {
    const r = await planWithAI(ai, ctx);
    if (r.days.some((d) => d.items.length)) { days = r.days; title = r.title; summary = r.summary; }
  } catch (e) {
    console.error('AI planning failed, using built-in planner:', e && e.message);
  }
  if (!days) days = fallbackPlan(places, ctx);

  // Make sure we return exactly tripLength days, each numbered and titled.
  const t = T[language];
  days = days.slice(0, tripLength).map((d, i) => ({ ...d, day: i + 1, title: d.title || (t.day + ' ' + (i + 1)) }));
  days = fitBudget(days, budget, language);

  const outDays = days.map((d) => ({
    day: d.day,
    title: d.title,
    stops: d.items.map((i) => ({
      name: i.name, description: i.description || '', estimatedCost: i.cost,
      duration: i.duration || '', area: i.area || '', type: i.type, time: i.time || ''
    }))
  }));
  const totalEstimatedCost = sumDays(days);

  if (!title) title = language === 'ta' ? (tripLength + ' நாள் சென்னை பயணம்') : (tripLength + '-Day Chennai Trip');
  if (!summary) {
    summary = language === 'ta'
      ? (groupSize + ' பேருக்கான ' + tripLength + ' நாள் சென்னை திட்டம்.')
      : ('A ' + tripLength + '-day Chennai plan for ' + groupSize + ' ' + (groupSize === 1 ? 'person' : 'people') + '.');
  }
  return { title, summary, totalEstimatedCost, days: outDays };
}

// Short, speakable summary used by the chat and voice assistant.
export function planSpokenSummary(plan, { budget, groupSize, tripLength, language }) {
  const money = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
  const parts: string[] = [];
  const dayLines = (plan.days || []).map((d) => {
    const names = (d.stops || []).filter((s) => s.type !== 'transport' && s.type !== 'shopping').map((s) => s.name).join(', ');
    const cost = (d.stops || []).reduce((s, x) => s + (x.estimatedCost || 0), 0);
    return language === 'ta'
      ? ('நாள் ' + d.day + ', சுமார் ' + money(cost) + ': ' + names + '.')
      : ('Day ' + d.day + ', about ' + money(cost) + ': ' + names + '.');
  });
  if (language === 'ta') {
    parts.push('உங்கள் ' + tripLength + ' நாள் திட்டம் தயார். திட்டம் தாவலில் சேமித்துவிட்டேன். ' + money(budget) + ' பட்ஜெட்டில் சுமார் ' + money(plan.totalEstimatedCost) + ' செலவாகும்.');
  } else {
    parts.push('Your ' + tripLength + '-day plan for ' + groupSize + ' ' + (groupSize === 1 ? 'person' : 'people') + ' is ready and saved in your Plan tab. It comes to about ' + money(plan.totalEstimatedCost) + ' of your ' + money(budget) + ' budget.');
  }
  return stripFormatting(parts.concat(dayLines).join(' '));
}