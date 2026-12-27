import test from 'node:test';
import assert from 'node:assert/strict';
import {safeReturnTo} from '../src/lib/authReturnTo.js';
import {paidAIRestriction,validLocalPlans} from '../base44/shared/publicViewer.ts';
test('safe redirects',()=>{for(const [input,expected] of [['/plan','/plan'],['https://example.org','/'],['//example.org','/'],['/settings?access_token=dummy&x=1','/settings?x=1'],['/','/']]){globalThis.window={location:{origin:'https://vazhi.example',search:'?returnTo='+encodeURIComponent(input)}};assert.equal(safeReturnTo(),expected)}});
test('paid AI requires an account',()=>{for(const [u,g,expected] of [[null,false,401],[{id:'test'},true,401],[{id:'test'},false,null],[{},false,401]])assert.equal(paidAIRestriction(u,g,'en')?.status??null,expected)});
test('guest plan validation',()=>{assert.equal(validLocalPlans([]),false);assert.equal(validLocalPlans(null),false);assert.equal(validLocalPlans([{id:'guest-test',title:'Test',itinerary:[]}]),true);assert.equal(validLocalPlans([{id:'other',title:'Test',itinerary:[]}]),false)});
