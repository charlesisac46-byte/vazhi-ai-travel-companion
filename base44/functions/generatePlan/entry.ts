import { createClientFromRequest } from 'npm:@base44/sdk@0.8.49';
import { secrets } from 'base44:runtime';
import { generateItinerary } from '../../shared/planGenerator.ts';
import { makeAI } from '../../shared/openai.ts';
import { buildTouristPlan } from '../../shared/touristPlanner.ts';
import { publicViewer, paidAIRestriction } from '../../shared/publicViewer.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await publicViewer(base44);

    const body = await req.json().catch(() => ({}));
    const budget = Number(body.budget) || 2000;
    const groupSize = Number(body.groupSize) || 1;
    const tripLength = Number(body.tripLength) || 1;
    const interests = Array.isArray(body.interests) ? body.interests : [];
    const language = body.language === 'ta' ? 'ta' : 'en';
    if ((!user || body.guest) && (!Number.isFinite(budget) || budget < 100 || budget > 1000000 || !Number.isInteger(groupSize) || groupSize < 1 || groupSize > 30 || !Number.isInteger(tripLength) || tripLength < 1 || tripLength > 7 || interests.length > 8 || interests.some(x => typeof x !== 'string' || x.length > 30))) return Response.json({ error: language === 'ta' ? 'பயண விவரங்களைச் சரிபார்க்கவும்.' : 'Please check your trip details.' }, { status: 400 });
    if (body.relationship === 'tourist') {
      return Response.json(await buildTouristPlan(base44, { budget: Number(body.budget), groupSize: Number(body.groupSize), tripLength: Number(body.tripLength), language }));
    }
    const accessError = paidAIRestriction(user, body.guest, language);
    if (accessError) return accessError;
    const relationship = ['couple', 'family', 'friends', 'solo'].includes(body.relationship) ? body.relationship : 'solo';

    const ai = makeAI(secrets.get('OPENAI_API_KEY'));
    const result = await generateItinerary(ai, base44, { budget, groupSize, tripLength, relationship, interests, language });

    return Response.json({ plan: result });
  } catch (error) {
    console.error('generatePlan error:', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}