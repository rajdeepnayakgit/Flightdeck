import test from 'node:test';
import assert from 'node:assert/strict';
import {readRequest,checkTrip,sampleFlights,validISO,tripText} from '../model.mjs';
const now=new Date(2026,11,19), defaults={adults:1,cabin:'economy'};
test('city names, past/invalid dates, and relative dates',()=>{
 const x=readRequest('Bhubaneswar to Hyderabad next Friday for 2 adults',defaults,now).next;
 assert.deepEqual(x,{from:'BBI',to:'HYD',date:'2026-12-25',adults:2,cabin:'economy'});
 assert.equal(checkTrip(x,now),'');
 assert.equal(validISO('2027-02-30'),false);
 assert.match(checkTrip({...x,date:'2026-12-18'},now),/passed/);
});
test('round trip and reverse chronology',()=>{
 const x=readRequest('BBI to BOM on 2027-01-12 round trip',defaults,now).next;
 assert.match(checkTrip(x,now),/flying back/);
 const y=readRequest('return on 2027-01-16',x,now).next;
 assert.equal(y.back,'2027-01-16'); assert.equal(checkTrip(y,now),'');
 assert.match(checkTrip({...y,back:'2027-01-10'},now),/before/);
 assert.match(tripText(y),/Return:/);
});
test('sorting, filtering, totals, and intentional handoff',()=>{
 const t={...defaults,from:'BBI',to:'DEL',date:'2027-01-12',adults:2};
 const f=sampleFlights(t,'cheapest');
 assert.equal(f[0].id,'value'); assert.ok(f[0].total<f[1].total);
 assert.equal(sampleFlights(t,'nonstop').length,2);
 assert.equal(f[0].total,2*sampleFlights({...t,adults:1},'cheapest')[0].total);
 assert.equal(readRequest('nonstop',t,now).sort,'nonstop');
 assert.equal(readRequest('book it',t,now).intent,true);
 assert.match(readRequest('BBI to DEL for 9 passengers',t,now).problem,/1 to 6/);
});
test('rank explanations match each real sort rule',async()=>{
 const {rankReason,rankScore}=await import('../model.mjs');
 for(const t of [
  {...defaults,from:'BBI',to:'HYD',date:'2027-01-12'},
  {...defaults,from:'DEL',to:'DXB',date:'2027-01-12',back:'2027-01-18',adults:3,cabin:'business'}
 ]){
  for(const sort of ['recommended','cheapest','fastest','nonstop']){
   const fares=sampleFlights(t,sort);
   const metric=f=>sort==='recommended'?rankScore(f,t):sort==='fastest'?f.len:f.total;
   assert.ok(fares.every((f,i)=>i===0||metric(fares[i-1])<=metric(f)));
   assert.ok(fares.every(f=>rankReason(f,sort,t).length>30));
   if(sort==='nonstop')assert.ok(fares.every(f=>f.stops===0));
  }
 }
});
test('live search sends the chosen trip and no demo price',async()=>{
 const {liveSearchURL}=await import('../model.mjs');
 const t={...defaults,from:'BBI',to:'DEL',date:'2027-01-15',adults:2,cabin:'business'};
 const a=new URL(liveSearchURL(t,'nonstop',now));
 assert.equal(a.host,'www.skyscanner.co.in');
 assert.equal(a.pathname,'/transport/flights/bbi/del/270115/');
 assert.equal(a.searchParams.get('adultsv2'),'2');
 assert.equal(a.searchParams.get('preferdirects'),'true');
 assert.equal(a.searchParams.get('cabinclass'),'business');
 assert.ok(!a.searchParams.has('price'));
 const b=new URL(liveSearchURL({...t,back:'2027-01-22'},'recommended',now));
 assert.equal(b.pathname,'/transport/flights/bbi/del/270115/270122/');
 assert.equal(b.searchParams.get('rtn'),'1');
 assert.equal(liveSearchURL({...t,date:'2026-12-18'},'recommended',now),'');
});

test('unsupported explicit route cannot reuse previous destination; new route clears old return',()=>{
 const prior={...defaults,from:'BBI',to:'DEL',date:'2027-01-12',back:'2027-01-16'};
 assert.match(readRequest('BBI to Paris',prior,now).problem,/recognize/);
 assert.match(readRequest('from London to DEL',prior,now).problem,/recognize/);
 const next=readRequest('BBI to HYD on 2027-01-20',prior,now).next;
 assert.equal(next.back,'');assert.equal(next.to,'HYD');
});
test('date introduced with for is not misread as traveler count; negative count is rejected',()=>{
 const x=readRequest('BBI to DEL for 2027-01-12',defaults,now);
 assert.equal(x.problem,'');assert.equal(x.next.adults,1);assert.equal(x.next.date,'2027-01-12');
 assert.match(readRequest('BBI to DEL for -2 adults',defaults,now).problem,/1 to 6/);
 assert.match(checkTrip({...defaults,from:'__proto__',to:'DEL',date:'2027-01-12'},now),/Which cities/);
 assert.equal(validISO(['2027-01-12']),false);
});

test('fractional traveler counts cannot silently become whole travelers',()=>{
 for(const term of ['2.5 adults','for 2.5','-2.5 passengers']){
  assert.match(readRequest(term,defaults,now).problem,/1 to 6/);
 }
});
test('changing either airport clears the stale return date',()=>{
 const prior={...defaults,from:'BBI',to:'DEL',date:'2027-01-12',back:'2027-01-16'};
 for(const term of ['to HYD','from HYD']){
  const x=readRequest(term,prior,now);
  assert.equal(x.problem,'');assert.equal(x.next.back,'');
 }
});
