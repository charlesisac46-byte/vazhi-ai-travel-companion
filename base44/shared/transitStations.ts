// Operational corridors only. Metro names follow the CMRL station information pages;
// suburban/MRTS names follow the published Southern Railway corridor maps.
const METRO = {
  blue: ['Wimco Nagar Depot', 'Wimco Nagar', 'Thiruvottriyur', 'Thiruvottriyur Theradi', 'Kaladipet', 'Tollgate', 'New Washermenpet', 'Tondiarpet', 'Sir Thiyagaraya College', 'Washermenpet', 'Mannadi', 'High Court', 'Chennai Central', 'Government Estate', 'LIC', 'Thousand Lights', 'AG DMS', 'Teynampet', 'Nandanam', 'Saidapet', 'Little Mount', 'Guindy', 'Alandur', 'Nanganallur Road', 'Meenambakkam', 'Chennai Airport'],
  green: ['Chennai Central', 'Egmore', 'Nehru Park', 'Kilpauk', 'Pachaiyappas College', 'Shenoy Nagar', 'Anna Nagar East', 'Anna Nagar Tower', 'Thirumangalam', 'Koyambedu', 'CMBT', 'Arumbakkam', 'Vadapalani', 'Ashok Nagar', 'Ekkattuthangal', 'Alandur', 'St Thomas Mount']
};
const TRAIN = {
  south: ['Chennai Beach', 'Chennai Fort', 'Chennai Park', 'Chennai Egmore', 'Chetpet', 'Nungambakkam', 'Kodambakkam', 'Mambalam', 'Saidapet', 'Guindy', 'St Thomas Mount', 'Palavanthangal', 'Meenambakkam', 'Tirusulam', 'Pallavaram', 'Chromepet', 'Tambaram Sanatorium', 'Tambaram', 'Perungalathur', 'Vandalur', 'Guduvancheri', 'Chengalpattu'],
  west: ['Chennai Central', 'Basin Bridge', 'Vyasarpadi Jeeva', 'Perambur', 'Perambur Carriage Works', 'Perambur Loco Works', 'Villivakkam', 'Korattur', 'Pattaravakkam', 'Ambattur', 'Tirumullaivoyal', 'Avadi', 'Hindu College', 'Pattabiram', 'Tiruninravur', 'Tiruvallur', 'Arakkonam'],
  north: ['Chennai Central', 'Basin Bridge', 'Korukkupet', 'Tondiarpet', 'V O C Nagar', 'Tiruvottiyur', 'Wimco Nagar', 'Kathivakkam', 'Ennore', 'Athipattu', 'Ponneri', 'Gummidipoondi'],
  mrts: ['Chennai Beach', 'Chennai Fort', 'Chennai Park Town', 'Chintadripet', 'Chepauk', 'Thiruvallikeni', 'Light House', 'Thirumayilai', 'Mandaveli', 'Greenways Road', 'Kotturpuram', 'Kasturba Nagar', 'Indira Nagar', 'Thiruvanmiyur', 'Taramani', 'Perungudi', 'Velachery', 'Puzhuthivakkam', 'St Thomas Mount']
};
const ALIASES = {
  'central': 'chennaicentral', 'mgrcentral': 'chennaicentral', 'puratchithalaivardrmgramachandrancentral': 'chennaicentral',
  'airport': 'chennaiairport', 'chennaiinternationalairport': 'chennaiairport',
  'highcourt': 'highcourt', 'alandurmetro': 'alandur', 'arignarannaalandur': 'alandur',
  'ag-dms': 'agdms', 'ot ananganallurroad': 'nanganallurroad',
  'stthomasmount': 'stthomasmount', 'saintthomasmount': 'stthomasmount',
  'egmoremetro': 'egmore', 'chennaiegmoremetro': 'egmore',
  'pazhavanthangal': 'palavanthangal', 'thiruvotriyur': 'thiruvottriyur',
  'thousandlightsmetro': 'thousandlights', 'governmentestatemetro': 'governmentestate'
};
function key(value) {
  const raw = String(value || '').toLowerCase().replace(/(?:metro|suburban|railway|rail|station|junction)/g, '').replace(/[^a-z0-9]/g, '');
  return ALIASES[raw] || raw;
}
export function verifiedRailPair(mode, from, to) {
  const corridors = mode === 'metro' ? METRO : TRAIN;
  const a = key(from), b = key(to);
  if (!a || !b || a === b) return false;
  const lines = Object.values(corridors);
  if (!lines.some(line => line.some(name => key(name) === a)) || !lines.some(line => line.some(name => key(name) === b))) return false;
  // Interchanges are permitted only when both corridors share an operational station.
  return lines.some(first => first.some(name => key(name) === a) && lines.some(second =>
    second.some(name => key(name) === b) && first.some(stop => second.some(other => key(stop) === key(other)))));
}