import { LINES } from './railData.ts';
export const key = (value: string) => String(value || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
// Neighbourhood-level matches are approximate; only add places near an operating stop.
const AREAS: Record<string, {metro?: string; train?: string; coords?: [number,number]}> = {
  tnagar: {train:'Mambalam',coords:[13.0418,80.2341]},
  mylapore: {train:'Thirumayilai',coords:[13.0341,80.2697]},
  triplicane: {train:'Thiruvallikeni',coords:[13.059,80.276]},
  nungambakkam: {train:'Nungambakkam',coords:[13.0604,80.2421]},
  adyar: {train:'Indira Nagar',coords:[13.006,80.257]},
  thiruvanmiyur: {train:'Thiruvanmiyur',coords:[12.985,80.26]},
  egmore: {metro:'Egmore',train:'Chennai Egmore',coords:[13.0732,80.2609]},
  vadapalani: {metro:'Vadapalani',coords:[13.0524,80.212]},
  cmbt: {metro:'CMBT',coords:[13.068,80.204]},
  airport: {metro:'Chennai Airport',train:'Tirusulam',coords:[12.981,80.165]},
  chennaicentral: {metro:'Central',train:'Chennai Central',coords:[13.0827,80.275]},
  annanagareast: {metro:'Anna Nagar East',coords:[13.085,80.22]},
  koyambedu: {metro:'Koyambedu',coords:[13.071,80.194]},
  tambaram: {train:'Tambaram',coords:[12.925,80.12]},
  guindy: {metro:'Guindy',train:'Guindy',coords:[13.0066,80.2206]},
  stthomasmount: {metro:'St Thomas Mount',train:'St Thomas Mount',coords:[12.995,80.199]},
  perambur: {train:'Perambur',coords:[13.106,80.245]},
  avadi: {train:'Avadi',coords:[13.119,80.102]},
  saidapet: {metro:'Saidapet',train:'Saidapet',coords:[13.022,80.228]},
  kilpauk: {metro:'Kilpauk',coords:[13.078,80.238]},
  chetpet: {train:'Chennai Chetpet',coords:[13.071,80.248]},
  velachery: {train:'Velachery',coords:[12.976,80.221]}
};
const ALIASES: Record<string,string> = {central:'chennaicentral',mgrcentral:'chennaicentral',tirusulamairport:'airport',thirumayilai:'mylapore',chennaiairport:'airport',annanagar:'annanagareast',thiruvallur:'tiruvallur'};
export function lookup(place: string, mode: 'metro'|'train') {
  const value = key(place);
  const lineNames = Object.entries(LINES).filter(([line]) => mode === 'metro' ? ['blue','green'].includes(line) : !['blue','green'].includes(line));
  for (const [, names] of lineNames) for (const name of names) if (key(name) === value || key(name+' station') === value || key(name+' metro station') === value || key(name+' railway station') === value) return {station:name,km:0};
  const station = AREAS[ALIASES[value] || value]?.[mode];
  return station ? {station,km:0.8} : null;
}
export function coordinates(place: string): [number,number] | null {
  return AREAS[ALIASES[key(place)] || key(place)]?.coords || null;
}