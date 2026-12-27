// Planning defaults, not live app quotes. Replaced by verified daily provider rates when available.
export const FARE_CONFIG = {
  auto: { meterBase: 25, includedKm: 1.8, perKm: 12, nightMultiplier: 1.5, planningMultiplier: 2.3 },
  gstPct: 5,
  peakMultiplier: 1.3,
  cab: {
    ola: { base: 75, includedKm: 2, perKm: 14, perMinute: 1.5, bookingFee: 20 },
    uber: { base: 80, includedKm: 2, perKm: 15, perMinute: 1.5, bookingFee: 20 },
    rapido: { base: 70, includedKm: 2, perKm: 13, perMinute: 1.5, bookingFee: 15 }
  },
  autoApps: {
    ola: { base: 45, includedKm: 1.8, perKm: 15, perMinute: 0.5, bookingFee: 10 },
    uber: { base: 50, includedKm: 1.8, perKm: 16, perMinute: 0.5, bookingFee: 10 },
    rapido: { base: 40, includedKm: 1.8, perKm: 14, perMinute: 0.5, bookingFee: 10 }
  }
};
export function validRates(data) {
  const check = r => r && Number.isFinite(r.base) && r.base >= 20 && r.base <= 400 && Number.isFinite(r.includedKm) && r.includedKm >= 0 && r.includedKm <= 5 && Number.isFinite(r.perKm) && r.perKm >= 5 && r.perKm <= 60 && Number.isFinite(r.perMinute) && r.perMinute >= 0 && r.perMinute <= 8 && Number.isFinite(r.bookingFee) && r.bookingFee >= 0 && r.bookingFee <= 100;
  return data && ['cab','autoApps'].every(group => ['ola','uber','rapido'].every(name => check(data[group]?.[name]))) && Number.isFinite(data.gstPct) && data.gstPct >= 0 && data.gstPct <= 20;
}
export function autoMeter(km, date = new Date()) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hourCycle: 'h23' }).format(date));
  const c = FARE_CONFIG.auto;
  return Math.ceil((c.meterBase + Math.max(0, km - c.includedKm) * c.perKm) * ((hour >= 23 || hour < 5) ? c.nightMultiplier : 1));
}
export function appFare(rate, km, minutes, gstPct) {
  return Math.ceil((rate.base + Math.max(0, km - rate.includedKm) * rate.perKm + minutes * rate.perMinute + rate.bookingFee) * (1 + gstPct / 100));
}