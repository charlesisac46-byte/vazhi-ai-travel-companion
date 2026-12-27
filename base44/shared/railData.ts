// Operating stops transcribed from the user's September 2026 rail guide.
// Unopened Adambakkam and planned Phase II/Yellow stations are intentionally excluded.
export const LINES: Record<string, string[]> = {
  blue: ['Wimco Nagar Depot','Wimco Nagar','Tiruvottiyur','Tiruvottiyur Theradi','Kaladipet','Tollgate','New Washermanpet','Tondiarpet','Sir Theagaraya College','Washermanpet','Mannadi','High Court','Central','Government Estate','LIC','Thousand Lights','AG DMS','Teynampet','Nandanam','Saidapet','Little Mount','Guindy','Alandur','Nanganallur Road','Meenambakkam','Chennai Airport'],
  green: ['Central','Egmore','Nehru Park','Kilpauk','Pachaiyappas College','Shenoy Nagar','Anna Nagar East','Anna Nagar Tower','Thirumangalam','Koyambedu','Koyambedu Depot','CMBT','Arumbakkam','Vadapalani','Ashok Nagar','Ekkattuthangal','Alandur','St Thomas Mount'],
  south: ['Chennai Beach','Chennai Fort','Chennai Park','Chennai Egmore','Chennai Chetpet','Nungambakkam','Kodambakkam','Mambalam','Saidapet','Guindy','St Thomas Mount','Palavanthangal','Meenambakkam','Tirusulam','Pallavaram','Chromepet','Tambaram Sanatorium','Tambaram','Perungalathur','Vandalur','Urapakkam','Guduvancheri','Potheri Halt','Kattangulathur','Maraimalai Nagar','Singaperumal Koil','Paranur','Chengalpattu'],
  north: ['Chennai Beach','Royapuram','Washermanpet','Korukkupet','Tondiarpet','VOC Nagar','Tiruvottiyur','Wimco Nagar','Kathivakkam','Ennore','Attipattu Pudunagar','Attipattu','Nandiambakkam Halt','Minjur','Anupampattu','Ponneri','Kavaraipettai','Gummidipoondi'],
  west: ['Chennai Central','Basin Bridge','Vyasarpadi Jeeva','Perambur','Perambur Carriage Works','Perambur Loco Works','Villivakkam','Korattur','Pattaravakkam','Ambattur','Thirumullaivoyal','Annanur','Avadi','Hindu College','Pattabiram','Nemilichery','Tiruninravur','Veppampattu','Sevvapet Road','Putlur Halt','Tiruvallur','Egattur Halt','Kadambattur','S Panambakkam','Manur','Tiruvalangadu','Mosur','Puliyamangalam','Arakkonam','Tiruttani'],
  mrts: ['Chennai Beach','Chennai Fort','Park Town','Chintadripet','Chepauk','Thiruvallikeni','Light House','Thirumayilai','Mandaiveli','Greenways Road','Kotturpuram','Kasturba Nagar','Indira Nagar','Thiruvanmiyur','Taramani','Perungudi','Velachery','Puzhuthivakkam','St Thomas Mount']
};
export const SOUTH_KM = [0,2,3,4,6,8,9,11,13,15,17,19,20,21,23,25,27,29,32,35,37,40,44,46,47,52,55,60];
export const WEST_ANCHORS: Record<number, number> = {0:0,1:2,3:6,6:9,9:16,16:29,20:42,22:47,25:58,28:69,29:83};
export function lineKm(line: string, index: number) {
  if (line === 'south') return SOUTH_KM[index];
  if (line === 'west') {
    const anchors = Object.keys(WEST_ANCHORS).map(Number).sort((a,b) => a-b);
    const lower = anchors.filter(i => i <= index).pop()!;
    const upper = anchors.find(i => i >= index)!;
    if (lower === upper) return WEST_ANCHORS[lower];
    return WEST_ANCHORS[lower] + (WEST_ANCHORS[upper]-WEST_ANCHORS[lower])*(index-lower)/(upper-lower);
  }
  const length: Record<string, number> = {blue:32.65,green:22,north:48,mrts:23.98};
  return (length[line] || 0) * index / (LINES[line].length - 1);
}