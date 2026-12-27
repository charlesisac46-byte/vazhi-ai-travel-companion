const key = name => `vazhi-guest-${name}`;
export const guestRows = name => JSON.parse(localStorage.getItem(key(name)) || '[]');
function save(name, rows) { localStorage.setItem(key(name), JSON.stringify(rows)); window.dispatchEvent(new Event(key(name))); }
export function localEntity(name) {
  return {
    list: async (sort = '-created_date', limit = 1000, offset = 0) => {
      const field = sort.replace(/^-/, ''), direction = sort.startsWith('-') ? -1 : 1;
      return guestRows(name).sort((a, b) => String(a[field] || '').localeCompare(String(b[field] || '')) * direction).slice(offset, offset + limit);
    },
    get: async id => { const row = guestRows(name).find(r => r.id === id); if (!row) throw new Error('Plan not found'); return row; },
    create: async data => { const now = new Date().toISOString(); const row = { ...data, id: 'guest-' + crypto.randomUUID(), created_date: now, updated_date: now }; save(name, [row, ...guestRows(name)]); return row; },
    update: async (id, data) => { const rows = guestRows(name), row = rows.find(r => r.id === id); if (!row) throw new Error('Plan not found'); const next = { ...row, ...data, id, updated_date: new Date().toISOString() }; save(name, rows.map(r => r.id === id ? next : r)); return next; },
    delete: async id => save(name, guestRows(name).filter(r => r.id !== id)),
    subscribe: callback => { const handler = () => callback({ type: 'update' }); const storage = e => { if (e.key === key(name)) handler(); }; window.addEventListener(key(name), handler); window.addEventListener('storage', storage); return () => { window.removeEventListener(key(name), handler); window.removeEventListener('storage', storage); }; }
  };
}
export async function moveGuestPlans(sdk, userId) {
  // A persisted source key makes retry after a lost response idempotent per account.
  for (const plan of guestRows('Plan')) {
    const existing = await sdk.entities.Plan.filter({ guestSourceId: plan.id, created_by_id: userId });
    if (!existing.length) {
      const { id, created_date, updated_date, created_by_id, ...data } = plan;
      await sdk.entities.Plan.create({ ...data, guestSourceId: id });
    }
    await localEntity('Plan').delete(plan.id);
    localStorage.removeItem(`vazhi-cache-plan-guest-device-${plan.id}`);
  }
  localStorage.removeItem('vazhi-cache-plans-guest-device');
}