// Mode metadata for the Pay Fair mode chips. Fare numbers now come live from the
// estimateFare backend function, not from any local per-km formula.
export const FARE_MODES = {
  auto: { key: 'auto', name: 'Auto Rickshaw', nameTamil: 'ஆட்டோ ரிக்ஷா' },
  cab: { key: 'cab', name: 'Cab (Mini)', nameTamil: 'கார் (மினி)' },
  metro: { key: 'metro', name: 'Metro', nameTamil: 'மெட்ரோ' },
  train: { key: 'train', name: 'Suburban Train', nameTamil: 'புறநகர் ரயில்' },
  bus: { key: 'bus', name: 'Bus', nameTamil: 'பேருந்து' }
};