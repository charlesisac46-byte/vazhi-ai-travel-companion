import { loadCache, saveCache, removeCache } from '@/lib/offlineCache';
const listKey = userId => `plans-${userId}`;
const key = (userId, id) => `plan-${userId}-${id}`;
export function getOfflinePlan(userId, id) { return userId ? loadCache(key(userId, id)) : null; }
export function cachePlans(userId, plans) {
  if (!userId) return;
  if (!Array.isArray(plans)) return;
  // Keep locally saved copies when an older server list has yet to refresh.
  plans.forEach(p => { if (p?.id && Array.isArray(p.itinerary) && p.itinerary.length) saveCache(key(userId, p.id), p); });
  saveCache(listKey(userId), plans);
}
export function cachePlan(userId, plan) {
  if (!userId || !plan?.id) return;
  saveCache(key(userId, plan.id), plan);
  const list = loadCache(listKey(userId)) || [];
  saveCache(listKey(userId), [plan, ...list.filter(p => p.id !== plan.id)]);
}
export function removeOfflinePlan(userId, id) {
  if (!userId) return;
  removeCache(key(userId, id));
  saveCache(listKey(userId), (loadCache(listKey(userId)) || []).filter(p => p.id !== id));
}
export function getOfflinePlans(userId) { return userId ? loadCache(listKey(userId)) || [] : []; }