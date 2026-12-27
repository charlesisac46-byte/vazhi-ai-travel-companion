// Local, offline station search for the Metro and Suburban pickers.
// Matches full names, word starts, typed abbreviations (e.g. "trl") and railway station codes.
import { METRO_STATIONS, SUBURBAN_STATIONS } from '@/lib/stationData';

// Well-known railway codes (Southern Railway). Only ones we are sure about.
const CODES = {
  'Chennai Central': ['mas'], 'Chennai Beach': ['msb'], 'Chennai Egmore': ['ms'],
  Tiruvallur: ['trl'], Tambaram: ['tbm'], Chengalpattu: ['cgl'], Avadi: ['avd'], Ambattur: ['abu'],
  Perambur: ['per'], Guindy: ['gy'], 'St Thomas Mount': ['stm'], Pallavaram: ['pv'],
  Chromepet: ['cmp'], Mambalam: ['mbm'], Saidapet: ['sdm'], Tiruttani: ['trt'], Arakkonam: ['ajj'],
  Gummidipoondi: ['gpd'], Ennore: ['enr'], Minjur: ['mjr'], Villivakkam: ['vlk'], Korattur: ['kor'],
  Velachery: ['vlcy'], Ponneri: ['pon']
};

// Familiar interchange names and railway codes resolve to the Metro station only in Metro mode.
const METRO_ALIASES = {
  CENTRAL: ['mas', 'chennai central'], EGMORE: ['ms', 'chennai egmore'],
  'ST THOMAS MOUNT': ['stm'], GUINDY: ['gy'], SAIDAPET: ['sdm']
};
const codesFor = (mode, name) => mode === 'metro' ? (METRO_ALIASES[name] || []) : (CODES[name] || []);
const stationResult = (s, mode) => ({ name: s.label, lat: s.lat, lng: s.lng, line: mode });

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const squash = (s) => norm(s).replace(/ /g, '');
// Letters of q appear in order inside name (e.g. "trl" -> "tiruvallur").
const subsequence = (q, name) => { let i = 0; for (const c of name) if (c === q[i]) i++; return i === q.length; };

export const titleCase = (s) => String(s).toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/\bAgdms\b/, 'AG-DMS').replace(/\bLic\b/, 'LIC').replace(/\bCmbt\b/, 'CMBT').replace(/\bAg-dms\b/, 'AG-DMS');

export function stationsFor(mode) {
  const list = mode === 'metro' ? METRO_STATIONS : SUBURBAN_STATIONS;
  // Metro names are stored in capitals; suburban names are already in normal case.
  return list.map((s) => ({ ...s, label: mode === 'metro' ? titleCase(s.name) : s.name }));
}

export function resolveExactStation(mode, query) {
  const q = squash(query);
  if (!q || !['metro', 'train'].includes(mode)) return null;
  const matches = stationsFor(mode).filter((s) => squash(s.name) === q || squash(s.label) === q || codesFor(mode, s.name).some((c) => squash(c) === q));
  return matches.length === 1 ? stationResult(matches[0], mode) : null;
}

export function searchStations(mode, query, limit = 6) {
  const q = norm(query);
  if (!q) return [];
  const qs = q.replace(/ /g, '');
  const scored = [];
  for (const s of stationsFor(mode)) {
    const n = norm(s.name), ns = squash(s.name);
    let score = 0;
    if (codesFor(mode, s.name).some((c) => squash(c) === qs)) score = 100;
    else if (n === q) score = 95;
    else if (n.startsWith(q)) score = 80;
    else if (n.split(' ').some((w) => w.startsWith(q))) score = 60;
    else if (ns.includes(qs)) score = 40;
    else if (qs.length >= 3 && subsequence(qs, ns) && ns[0] === qs[0]) score = 20;
    if (score) scored.push({ s, score });
  }
  scored.sort((a, b) => b.score - a.score || a.s.label.localeCompare(b.s.label));
  return scored.slice(0, limit).map(({ s }) => stationResult(s, mode));
}