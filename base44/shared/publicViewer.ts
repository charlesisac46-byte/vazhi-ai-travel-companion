// Public operations may read public catalog data, never elevated private entities.
export async function publicViewer(base44) {
  try { return await base44.auth.me(); }
  catch (error) { if ([401,403].includes(error.status) || [401,403].includes(error.response?.status)) return null; throw error; }
}
// Paid AI must have a server-verified account; a browser counter or guest flag is not authorization.
export function paidAIRestriction(user, guest, language) {
  if (user?.id && !guest) return null;
  return Response.json({ code: 'ACCOUNT_REQUIRED', error: language === 'ta' ? 'செயற்கை நுண்ணறிவு வசதிகளைப் பயன்படுத்த உள்நுழையவும்.' : 'Sign in to use AI features.' }, { status: 401 });
}
export function validLocalPlans(plans) {
  return Array.isArray(plans) && plans.length > 0 && plans.length <= 5 && JSON.stringify(plans).length <= 80000 && plans.every(p => typeof p.id === 'string' && p.id.startsWith('guest-') && typeof p.title === 'string' && p.title.length <= 300 && Array.isArray(p.itinerary) && p.itinerary.length <= 7 && p.itinerary.every(d => Array.isArray(d.stops) && d.stops.length <= 20));
}