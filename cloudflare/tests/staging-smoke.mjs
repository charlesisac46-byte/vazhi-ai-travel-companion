import assert from 'node:assert/strict';
const base=process.env.VAZHI_STAGING_URL || 'https://vazhi-staging.charlesisac46.workers.dev';
const health=await fetch(base+'/health');assert.equal(health.status,200);assert.equal((await health.json()).schemaVersion,2);
const all=[];for(let offset=0;;offset+=100){const res=await fetch(base+'/api/places?limit=100&offset='+offset);assert.equal(res.status,200);const {data}=await res.json();all.push(...data);if(data.length<100)break;}
assert.equal(all.length,214);assert.equal(new Set(all.map(x=>x.id)).size,214);
const detail=await fetch(base+'/api/places/'+all[0].id);assert.equal(detail.status,200);assert.equal((await detail.json()).id,all[0].id);
for(const query of ['limit=101','limit=0','offset=-1','limit=abc'])assert.equal((await fetch(base+'/api/places?'+query)).status,400);
assert.equal((await fetch(base+'/api/places',{method:'POST'})).status,405);
assert.equal((await fetch(base+'/api/places/nonexistent')).status,404);
for(const path of ['/api/users','/api/plans','/api/chat_messages']){const res=await fetch(base+path);assert.equal(res.status,503);assert.equal((await res.json()).status,'migration-in-progress');}
console.log('Staging smoke tests passed; private endpoints remain disabled.');