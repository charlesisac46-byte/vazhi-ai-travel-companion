import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/lib/appClient';
import { cachePlan, getOfflinePlan } from '@/lib/planOffline';

const pending = new Map();
const stored = new Map();
const failed = new Set();
export function forgetPlanTranslations(userId, planId) {
  for (const key of [...stored.keys()]) if (key.startsWith(`${userId}:${planId}:`)) stored.delete(key);
  for (const key of [...failed]) if (key.startsWith(`${userId}:${planId}:`)) failed.delete(key);
}
const key = (userId, plan, lang, scope) => `${userId}:${plan.id}:${lang}:${scope}`;
export function displayPlan(plan, lang, userId) {
  if (!plan || plan.language === lang) return plan;
  const offline = getOfflinePlan(userId, plan.id)?.translations?.[lang];
  const translation = stored.get(`${userId}:${plan.id}:${lang}:full`) || (offline?.itinerary ? offline : null) || plan.translations?.[lang] || stored.get(`${userId}:${plan.id}:${lang}:title`) || offline;
  if (!translation) return plan;
  return { ...plan, title: translation.title || plan.title, summary: translation.summary ?? plan.summary, itinerary: Array.isArray(translation.itinerary) ? (plan.itinerary || []).map((day, index) => ({ ...day, title: translation.itinerary[index]?.title || day.title, stops: (day.stops || []).map((stop, i) => ({ ...stop, ...translation.itinerary[index]?.stops?.[i] })) })) : plan.itinerary };
}
export function useLocalizedPlans(plans, lang, scope = 'title', online = true, userId) {
  const [revision, setRevision] = useState(0);
  const signature = (plans || []).map(p => `${p.id}:${p.updated_date || ''}:${Boolean(p.translations?.[lang]?.itinerary)}`).join(',');
  useEffect(() => {
    if (!online || !userId || !plans?.length) return;
    const missing = plans.filter(p => p.id && !p.id.startsWith('temp-') && p.language !== lang && !failed.has(key(userId,p,lang,scope)) && !(p.translations?.[lang] && (scope === 'title' || p.translations[lang].itinerary)) && !stored.has(key(userId,p,lang,scope)) && !(getOfflinePlan(userId,p.id)?.translations?.[lang]?.[scope==='title'?'title':'itinerary']));
    const fresh = missing.filter(p => !pending.has(key(userId,p,lang,scope)));
    if (fresh.length) {
      const request = base44.functions.invoke('translatePlan', { planIds: fresh.slice(0,scope==='title'?20:5).map(p=>p.id), language:lang, scope }).then(response => {
        for (const item of response.data.translations || []) {
          const plan = fresh.find(p=>p.id===item.id);
          if (!plan) continue;
          stored.set(key(userId,plan,lang,scope),item.translation);
          const cached = getOfflinePlan(userId,plan.id) || plan;
          cachePlan(userId,{...cached,translations:{...cached.translations,[lang]:{...cached.translations?.[lang],...item.translation}}});
        }
        setRevision(v=>v+1);
      }).catch(()=>{ fresh.slice(0,scope==='title'?20:5).forEach(p=>failed.add(key(userId,p,lang,scope))); setRevision(v=>v+1); }).finally(()=>fresh.slice(0,scope==='title'?20:5).forEach(p=>pending.delete(key(userId,p,lang,scope))));
      fresh.slice(0,scope==='title'?20:5).forEach(p=>pending.set(key(userId,p,lang,scope),request));
    }
    const existing = missing.filter(p=>pending.has(key(userId,p,lang,scope))).map(p=>pending.get(key(userId,p,lang,scope)));
    if (existing.length && !fresh.length) Promise.all(existing).then(()=>setRevision(v=>v+1));
  }, [signature, lang, scope, online, userId, revision]);
  return useMemo(() => ({ plans:(plans || []).map(p=>displayPlan(p,lang,userId)), loading:!!online && !!userId && !!plans?.some(p=>p.language!==lang && !(p.translations?.[lang] && (scope==='title'||p.translations[lang].itinerary)) && !failed.has(key(userId,p,lang,scope)) && !stored.has(key(userId,p,lang,scope)) && !getOfflinePlan(userId,p.id)?.translations?.[lang]?.[scope==='title'?'title':'itinerary']) }), [plans,lang,scope,userId,online,revision]);
}