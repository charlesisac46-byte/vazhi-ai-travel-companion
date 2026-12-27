// Figures from the supplied guides, cross-checked against the published MTC and CMRL tables.
export const MTC_SOURCE = 'https://mtcbus.tn.gov.in/Home/fares';
export const CMRL_SOURCE = 'https://chennaimetrorail.org/cmrl-fare-table/';
export const BUS_FARES = {
  ordinary: [5,6,7,8,9,10,11,12,13,14,15,15,16,16,17,17,18,18,19,19,20,20,21,21,22,22,23,23,24,24],
  express: [7,9,10,12,13,15,16,18,19,21,22,22,24,24,25,25,27,27,28,28,30,30,31,31,33,33,34,34,35,35],
  deluxe: [11,13,15,17,19,21,23,25,27,29,31,31,33,33,35,35,37,37,39,39,41,41,43,43,45,45,47,47,49,49],
  ac: [15,15,20,20,20,30,30,30,40,40,40,40,40,40,50,50,50,50,60,60,60,60,60,70,70,70,70,80,80,80]
};
// A route's actual fare-stage boundaries aren't given in the guide. Km / 2 is an approximation, NOT a ticket quote.
export function busFare(distanceKm: number, boardings = 1) {
  if (!(distanceKm > 0)) return null;
  const stages = Math.max(1, Math.ceil(distanceKm / 2));
  if (stages > 30) return null;
  const perLeg = {
    ordinary: BUS_FARES.ordinary[stages - 1] + 1,
    express: BUS_FARES.express[stages - 1] + 1,
    deluxe: BUS_FARES.deluxe[stages - 1] + 1,
    ac: BUS_FARES.ac[stages - 1] + 1
  };
  return { stages, perLeg, low: perLeg.ordinary * boardings, high: perLeg.ac * boardings };
}
export function metroFare(km: number) { return km <= 2 ? 10 : km <= 5 ? 20 : km <= 12 ? 30 : km <= 21 ? 40 : 50; }
// Suburban guide provides example journeys, NOT a complete pair-by-pair fare table.
export const SUBURBAN_EXAMPLES: Record<string, number> = {
  'Chennai Beach|Tambaram': 10, 'Chennai Beach|Chengalpattu': 15,
  'Chennai Central|Tiruvallur': 15, 'Chennai Central|Arakkonam': 20,
  'Chennai Central|Tiruttani': 25
};
export function trainFare(from: string, to: string, km: number, mrtsOnly: boolean) {
  const exact = SUBURBAN_EXAMPLES[`${from}|${to}`] || SUBURBAN_EXAMPLES[`${to}|${from}`];
  if (exact) return { fare: exact, reference: true };
  return { fare: mrtsOnly ? (km <= 12 ? 5 : 10) : Math.max(5, Math.ceil(km / 20) * 5), reference: false };
}