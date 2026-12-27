const KEY = 'vazhi-guest-mode';
export const GUEST_ID = 'guest-device';
export const isGuestMode = () => localStorage.getItem(KEY) === 'true';
export function enterGuest() { localStorage.setItem(KEY, 'true'); window.dispatchEvent(new Event('vazhi-session')); }
export function leaveGuest() { localStorage.removeItem(KEY); window.dispatchEvent(new Event('vazhi-session')); }
export function requestAccount(reason = 'save') { window.dispatchEvent(new CustomEvent('vazhi-account-needed', { detail: reason })); }
export const quotaMessage = lang => lang === 'ta' ? 'இன்று மேலும் கேள்விகள் கேட்க உள்நுழையவும்' : 'Sign in for more questions today';
export function guestAllowance(lang, consume = false) {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const stored = JSON.parse(localStorage.getItem('vazhi-guest-questions') || '{}');
  const count = stored.day === day ? Number(stored.count) || 0 : 0;
  if (count >= 20) { requestAccount('quota'); const error = new Error(quotaMessage(lang)); error.code = 'GUEST_LIMIT'; throw error; }
  if (consume) localStorage.setItem('vazhi-guest-questions', JSON.stringify({ day, count: count + 1 }));
}