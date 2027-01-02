export const airports = Object.freeze({
  BBI:['Bhubaneswar','bhubaneshwar','bbsr'], HYD:['Hyderabad','hyd'], DEL:['New Delhi','delhi'], BOM:['Mumbai','bombay'],
  BLR:['Bengaluru','bangalore'], CCU:['Kolkata','calcutta'], MAA:['Chennai','madras'], PNQ:['Pune'], AMD:['Ahmedabad'],
  COK:['Kochi','cochin'], GOI:['Goa Dabolim','goa'], GOX:['Goa Mopa','mopa'], LKO:['Lucknow'], JAI:['Jaipur'],
  IXB:['Bagdogra'], IXR:['Ranchi'], RPR:['Raipur'], VNS:['Varanasi'], PAT:['Patna'], VTZ:['Visakhapatnam','vizag'],
  SIN:['Singapore'], DXB:['Dubai'], BKK:['Bangkok'], KTM:['Kathmandu'], KUL:['Kuala Lumpur'], CMB:['Colombo']
});
const dows=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
const months=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const names=Object.entries(airports).flatMap(([code,labels])=>[code,...labels].map(label=>[label.toLowerCase(),code])).sort((a,b)=>b[0].length-a[0].length);
const uniqueNames=[...new Map(names).entries()];
const safe = value => value.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&');
const airportsInText = new RegExp('\\b(' + uniqueNames.map(([n])=>safe(n)).join('|') + ')\\b','gi');
const codes = new Map(uniqueNames);
export const money = n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
export const city = code => typeof code==='string'&&Object.hasOwn(airports,code)?airports[code][0]:'';
export function dayISO(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export function offsetDate(day,n){const d=new Date(day.getFullYear(),day.getMonth(),day.getDate()+n);return dayISO(d)}
export function validISO(v){return typeof v==='string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v)) && new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v}
export const dateLabel = v=>validISO(v)?new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(v+'T00:00:00Z')):'';
export const cabinLabel = v=>({economy:'Economy',premiumeconomy:'Premium economy',business:'Business'})[v]??'Economy';
export function readRequest(input,prior={},today=new Date()){
  const t=input.toLowerCase().replace(/\s+/g,' ').trim(), next={...prior};
  let changed=false, intent=false, problem='';
  const hits=[...t.matchAll(airportsInText)].map(m=>({index:m.index,label:m[0],code:codes.get(m[0])}));
  const route=/\b(?:to|into|towards)\b|→|\s-\s/.test(t);
  if(hits.length>=2){
    next.from=hits[0].code;next.to=hits[1].code;changed=true
  }
  else if(hits.length===1){const h=hits[0], before=t.slice(0,h.index);if(/\b(from|leaving)\s*$/.test(before)){next.from=h.code;changed=true}else if(/\b(to|into|towards|destination)\s*$/.test(before)){next.to=h.code;changed=true}else if(!next.from){next.from=h.code;changed=true}else if(!next.to&&next.from!==h.code){next.to=h.code;changed=true}}
  if(prior.from&&prior.to&&(next.from!==prior.from||next.to!==prior.to)){next.back='';next.needsReturn=false}
  if(route&&hits.length<2&&((/\bfrom\b.*\bto\b/.test(t)||(!changed&&/\b(?:from|fly|flight)\b/.test(t)))||hits.some(h=>/^(?:\s+)?(?:to|into|towards)\b/.test(t.slice(h.index+h.label.length)))))problem='I couldn’t recognize that route. Use one of the airports in Edit trip details.';
  const ds=[];
  const datePattern=/\b\d{4}-\d{2}-\d{2}\b|\b(?:today|tomorrow)\b|\bnext (?:sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b|\b(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*)(?:\s+\d{4})?)\b|\b(?:(?:jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*)\s+\d{1,2}(?:st|nd|rd|th)?(?:\s+\d{4})?)\b/g;
  for(const m of t.matchAll(datePattern)){
    const v=m[0];let iso;
    if(/^\d{4}-/.test(v))iso=v;
    else if(v==='today'||v==='tomorrow')iso=offsetDate(today,v==='today'?0:1);
    else if(v.startsWith('next '))iso=offsetDate(today,(dows.indexOf(v.slice(5))-today.getDay()+7)%7||7);
    else {const month=months.indexOf(v.match(/[a-z]{3,}/)?.[0]?.slice(0,3));const day=Number(v.match(/\d{1,2}/)?.[0]);const explicit=v.match(/\b\d{4}\b/);let year=Number(explicit?.[0]??today.getFullYear());const format=()=>[year,String(month+1).padStart(2,'0'),String(day).padStart(2,'0')].join('-');iso=format();if(!explicit&&iso<dayISO(today)){year++;iso=format()}}
    if(!validISO(iso))problem='That date doesn’t look valid. Try YYYY-MM-DD.';else ds.push(iso);
  }
  const wantsReturn=/\b(round[ -]?trip|return|coming back|come back)\b/.test(t);
  if(ds.length){if(wantsReturn&&ds.length===1&&next.date&&/\b(return|back)\b.{0,15}\b(?:on|today|tomorrow|next|\d)/.test(t)&&!hits.length){next.back=ds[0];next.needsReturn=false}else{next.date=ds[0];if(ds[1]){next.back=ds[1];next.needsReturn=false}else if(wantsReturn&&!next.back)next.needsReturn=true}changed=true}
  else if(wantsReturn&&!next.back){next.needsReturn=true;changed=true}
  if(/\bone[ -]?way\b/.test(t)){next.back='';next.needsReturn=false;changed=true}
  const adults=t.match(/(?<![\w-])(-?\d+(?:\.\d+)?|one|two|three|four|five|six)\s*(?:adults?|people|passengers?|travelers?|travellers?|tickets?)\b/)??t.match(/\bfor (-?\d+(?:\.\d+)?)(?![\d.-])\b/);
  if(adults){const n=Number(adults[1])||['','one','two','three','four','five','six'].indexOf(adults[1]);if(!Number.isInteger(n)||n<1||n>6)problem='The demo supports 1 to 6 adult travelers.';else{next.adults=n;changed=true}}
  if(/\b(?:children|child|infants?|bab(?:y|ies))\b/.test(t))problem='This demo only compares adult fares. For children or infants, search directly on the provider’s site.';
  for(const [re,c] of [[/\bpremium economy\b/,'premiumeconomy'],[/\bbusiness(?: class)?\b/,'business'],[/\beconomy\b/,'economy']]){if(re.test(t)){next.cabin=c;changed=true;break}}
  let sort;
  if(/\b(any stops|all flights|include stops)\b/.test(t))sort='recommended';
  else if(/\b(non[ -]?stop|direct|no stops)\b/.test(t))sort='nonstop';
  else if(/\b(cheapest|low(?:est)? price|cheaper|budget)\b/.test(t))sort='cheapest';
  else if(/\b(fastest|quickest|shortest)\b/.test(t))sort='fastest';
  else if(/\b(best|recommended)\b/.test(t))sort='recommended';
  if(/\b(book|pay|reserve|ticket)\b/.test(t))intent=true;
  return {next,changed,sort,intent,problem};
}
export function checkTrip(t,today=new Date()){
  if(typeof t.from!=='string'||typeof t.to!=='string'||!Object.hasOwn(airports,t.from)||!Object.hasOwn(airports,t.to))return 'Which cities are you flying from and to? Try “Bhubaneswar to Hyderabad.”';
  if(t.from===t.to)return 'Choose different departure and arrival airports.';
  if(!validISO(t.date))return 'What date are you flying out? Try “2027-01-18” or “next Friday.”';
  if(t.date<dayISO(today))return 'The departure date has passed. Choose today or a future date.';
  if(t.needsReturn&&!t.back)return 'When are you flying back? Try “return on 2027-01-24.”';
  if(t.back&&(!validISO(t.back)||t.back<t.date))return 'The return date can’t be before departure.';
  if(!Number.isInteger(Number(t.adults))||Number(t.adults)<1||Number(t.adults)>6)return 'Choose 1 to 6 adults.';
  return '';
}
const time=n=>String(Math.floor(n/60)%24).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
export const duration=n=>Math.floor(n/60)+'h '+(n%60? n%60+'m':'').trim();
export function sampleFlights(t,sort='recommended'){
 const seq=[...t.from+t.to].reduce((a,c)=>a+c.charCodeAt(0),0),international=[t.from,t.to].some(c=>['SIN','DXB','BKK','KTM','KUL','CMB'].includes(c));
 const d=(international?150:65)+(seq%9)*10,base=(international?10500:3900)+(seq%13)*110;
 const multiplier={business:2.45,premiumeconomy:1.38,economy:1}[t.cabin]??1, n=Number(t.adults)||1;
 const recs=[
  {id:'morning',name:'Morning nonstop',stops:0,m:405,len:d+15,cost:base+530,tag:'Morning departure'},
  {id:'value',name:'Value connection',stops:1,m:580,len:d+105,cost:base,tag:'Lowest sample fare'},
  {id:'late',name:'Afternoon nonstop',stops:0,m:900,len:d,cost:base+1240,tag:'Shortest sample trip'}
 ].map((f,i)=>({...f,depart:time(f.m),arrive:time(f.m+f.len),returnDepart:time(545+i*120),returnArrive:time(545+i*120+f.len+5),total:Math.round(f.cost*multiplier*(t.back?1.9:1)/10)*10*n}));
 if(sort==='nonstop')return recs.filter(r=>r.stops===0).sort((a,b)=>a.total-b.total);
 if(sort==='cheapest')return recs.sort((a,b)=>a.total-b.total);
 if(sort==='fastest')return recs.sort((a,b)=>a.len-b.len||a.total-b.total);
 return recs.sort((a,b)=>rankScore(a,t)-rankScore(b,t)||a.total-b.total);
}
export function rankScore(f,t){
 const legs=t.back?2:1;
 return f.total/Number(t.adults)+4*(legs*f.len+(t.back?5:0))+500*f.stops*legs;
}
export function rankReason(f,sort,t){
 const totalMinutes=(t.back?2*f.len+5:f.len), stopCount=f.stops*(t.back?2:1);
 if(sort==='cheapest')return 'Lowest price first · '+money(f.total)+' total for all travelers.';
 if(sort==='fastest')return 'Shortest flight time first · '+duration(totalMinutes)+' total in transit.';
 if(sort==='nonstop')return 'Nonstop only, then lowest price · '+money(f.total)+' total.';
 return 'Balance of price, time and stops · '+money(f.total/Number(t.adults))+' per adult, '+duration(totalMinutes)+' in transit, '+stopCount+(stopCount===1?' stop.':' stops.');
}
export function tripText(t){return [city(t.from)+' ('+t.from+') to '+city(t.to)+' ('+t.to+')','Departure: '+dateLabel(t.date),...(t.back?['Return: '+dateLabel(t.back)]:[]),t.adults+' adult'+(Number(t.adults)===1?'':'s')+' · '+cabinLabel(t.cabin)].join('\n')}

export function liveSearchURL(t,sort='recommended',today=new Date()){
 if(checkTrip(t,today))return '';
 const short=v=>v.slice(2).replaceAll('-','');
 const paths=[t.from.toLowerCase(),t.to.toLowerCase(),short(t.date)];
 if(t.back)paths.push(short(t.back));
 const url=new URL('https://www.skyscanner.co.in/transport/flights/'+paths.join('/')+'/');
 const cabin=['economy','premiumeconomy','business'].includes(t.cabin)?t.cabin:'economy';
 url.search=new URLSearchParams({adultsv2:String(t.adults),cabinclass:cabin,rtn:t.back?'1':'0',preferdirects:sort==='nonstop'?'true':'false',outboundaltsenabled:'false',inboundaltsenabled:'false'});
 if(['cheapest','fastest'].includes(sort))url.searchParams.set('sortby',sort);
 return url.toString();
}
