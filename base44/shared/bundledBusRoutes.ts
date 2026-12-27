import data from './chennaiBusData.json' with { type: 'json' };

// Compact data rows: [bus number, ordered stop indices, source URL index].
// Out-of-bounds gaps are split rather than joined into invented route segments.
export const BUNDLED_BUS_ROUTES = data.routes.map(([number, indices, source]) => ({
  number,
  stops: indices.map(index => data.stops[index]),
  sourceUrl: data.sourceUrls[source]
}));