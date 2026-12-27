import { base44 as sdk } from '@/api/base44Client';
import { isGuestMode, GUEST_ID, requestAccount } from '@/lib/guestSession';
import { localEntity } from '@/lib/guestStore';
const local = { Plan: localEntity('Plan'), ChatMessage: localEntity('ChatMessage') };
const denied = (reason = 'save') => { requestAccount(reason === 'ai' ? 'ai' : 'save'); const error = new Error('Account required'); error.code = 'ACCOUNT_REQUIRED'; throw error; };
async function invoke(name, input = {}) {
  if (!isGuestMode()) return sdk.functions.invoke(name, input);
  if (name === 'getLiveCrowd') return { data: { results: [] } };
  if (['speakReply', 'transcribeVoice', 'chatReply', 'translatePlan'].includes(name) || (name === 'generatePlan' && input.relationship !== 'tourist')) return denied('ai');
  const data = { ...input, guest: true };
  if (name === 'translatePlan') data.localPlans = await Promise.all(input.planIds.slice(0, 5).map(id => local.Plan.get(id)));
  const response = await sdk.functions.invoke(name, data);
  if (name === 'translatePlan') for (const item of response.data?.translations || []) {
    const plan = await local.Plan.get(item.id);
    await local.Plan.update(item.id, { translations: { ...plan.translations, [input.language]: item.translation } });
  }
  if (name === 'chatReply' && response.data?.localPlan) await local.Plan.create(response.data.localPlan);
  return response;
}
// Keep signed-in calls untouched; only personal guest data is routed to this device.
const auth = { ...sdk.auth, me: () => isGuestMode() ? Promise.resolve({ id: GUEST_ID, role: 'guest', full_name: '' }) : sdk.auth.me() };
const functions = { ...sdk.functions, invoke };
const entities = new Proxy({}, { get: (_, name) => {
  if (!isGuestMode()) return sdk.entities[name];
  if (local[name]) return local[name];
  if (name === 'Place' || name === 'BusRoute') return new Proxy({}, { get: (_, op) => op === 'subscribe' ? () => () => {} : ['list','filter','get'].includes(op) ? sdk.entities[name][op] : denied });
  return new Proxy({}, { get: () => denied });
} });
// Avoid enumerating the SDK: its privileged-service accessor is server-only.
export const base44 = new Proxy(sdk, { get: (target, prop) => prop === 'entities' ? entities : prop === 'auth' ? auth : prop === 'functions' ? functions : Reflect.get(target, prop) });