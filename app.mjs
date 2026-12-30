import {airports,city,dayISO,offsetDate,dateLabel,cabinLabel,money,duration,readRequest,checkTrip,sampleFlights,tripText,rankReason,liveSearchURL} from './model.mjs';
const $=sel=>document.querySelector(sel), form=$('#trip'), controls=form.elements, log=$('#messages'), results=$('#results'), summary=$('#summary'), sortSelect=$('#sort'), dialog=$('#review'), content=$('#review-content');
let editing=false;
let t={from:'',to:'',date:'',back:'',adults:1,cabin:'economy',needsReturn:false}, displayed=null, sort='recommended', selection=null, mode='live';
function el(tag,cls,str){const n=document.createElement(tag);if(cls)n.className=cls;if(str!==undefined)n.textContent=str;return n}
for(const side of ['from','to']){controls[side].add(new Option('Choose airport',''));for(const [code,[name]] of Object.entries(airports).sort((a,b)=>a[1][0].localeCompare(b[1][0])))controls[side].add(new Option(name+' ('+code+')',code))}
controls.date.min=dayISO(new Date());controls.back.min=dayISO(new Date());
function sync(){for(const k of ['from','to','date','back','adults','cabin'])controls[k].value=t[k]??'';controls.back.min=t.date||dayISO(new Date());sortSelect.value=sort}
function speak(message,user=false){const p=el('p','bubble'+(user?' user':''));p.append(el('span','',user?'You':'Flightdeck'),document.createTextNode(message));log.append(p);while(log.children.length>22)log.firstChild.remove();log.scrollTop=log.scrollHeight}
function render(){if(!displayed)return;const x=displayed,fares=sampleFlights(x,sort);summary.textContent=x.from+' to '+x.to+' · '+dateLabel(x.date)+(x.back?' to '+dateLabel(x.back):'')+' · '+x.adults+' adult'+(Number(x.adults)===1?'':'s');$('#sortwrap').hidden=false;results.replaceChildren();for(const [i,f] of fares.entries()){const ticket=el('article','ticket');const info=el('div');info.append(el('div','tag','#'+(i+1)+' · '+f.tag),el('h3','',f.name),el('p','',f.depart+' – '+f.arrive+' · '+duration(f.len)+(f.stops?' · 1 stop':' · Nonstop')));if(x.back)info.append(el('p','returnline','Return: '+f.returnDepart+' – '+f.returnArrive));info.append(el('p','rankreason',rankReason(f,sort,x)));$('#ranking').hidden=false;const price=el('div','cost');const button=el('button','primary','Review');button.type='button';button.setAttribute('aria-label','Review '+f.name);button.addEventListener('click',()=>review(f,x));price.append(el('strong','',money(f.total)),el('small','','Sample total'),button);ticket.append(info,price);results.append(ticket)}}
function renderLive(){
 const href=liveSearchURL(t,sort),card=$('#live-card'),label=$('#live-summary');
 card.hidden=!href;
 label.textContent=href?'Your trip is ready to search on Skyscanner.':'Enter your route and dates to prepare a prefilled search.';
 if(!href){$('#live-search').removeAttribute('href');return}
 $('#live-search').href=href;
 const details=$('#live-details');
 details.replaceChildren();
 for(const [name,val] of [['Route',city(t.from)+' ('+t.from+') to '+city(t.to)+' ('+t.to+')'],['Dates',dateLabel(t.date)+(t.back?' to '+dateLabel(t.back):' · One way')],['Travelers',t.adults+' adult'+(Number(t.adults)===1?'':'s')],['Cabin',cabinLabel(t.cabin)+(sort==='nonstop'?' · Nonstop only':'')]]){const div=el('div');div.append(el('dt','',name),el('dd','',val));details.append(div)}
}
function useTrip(talk=true){
 editing=false;
 const issue=checkTrip(t);sync();
 if(dialog.open)dialog.close();
 selection=null;
 if(issue){
   displayed=null;
   results.replaceChildren();summary.textContent=issue;$('#sortwrap').hidden=true;$('#ranking').hidden=true;
   renderLive();
   if(talk)speak(issue);return
 }
 displayed={...t};renderLive();
 if(mode==='live'){if(talk)speak('Your live search is ready for '+city(t.from)+' to '+city(t.to)+'. Choose Check live prices on Skyscanner.');return}
 render();if(talk){const n=sampleFlights(t,sort).length;speak('I found '+n+' fictional '+(n===1?'option':'options')+' for '+city(t.from)+' to '+city(t.to)+'. Select Review to see one.');}
}
function setMode(next){
 if(mode===next)return;mode=next;const live=mode==='live';
 $('#mode-live').setAttribute('aria-pressed',String(live));$('#mode-demo').setAttribute('aria-pressed',String(!live));
 $('#live-results').hidden=!live;$('#demo-results').hidden=live;
 $('#mode-title').textContent=live?'Live search':'Simulation mode';
 $('#mode-note').textContent=live?'Live prices and availability are shown on Skyscanner. Flightdeck doesn’t issue tickets or take payments.':'Fares and schedules in this tab are fictional. They do not reflect prices you can book.';
 $('#trip-submit').textContent=live?'Review live search':'Compare sample fares';
 $('#manual').open=live;
 if(dialog.open)dialog.close();if(!editing)useTrip(false);
}
function handle(value){if(!value.trim())return;speak(value,true);const a=readRequest(value,t);if(a.problem){speak(a.problem+' Previous trip unchanged.');return}if(a.changed)t=a.next;if(a.sort){sort=a.sort;sortSelect.value=sort}if(a.changed||a.sort){useTrip();return}if(a.intent){speak(mode==='live'?'I don’t make bookings or take payments. Use Check live prices on Skyscanner to view real options.':'I don’t make bookings or take payments. Switch to Live search to see real options.');return}speak('Include cities and a date, use Edit trip details, or try “nonstop.”')}
$('#ask').addEventListener('submit',e=>{e.preventDefault();const p=$('#prompt');if(!p.value.trim()){p.focus();return}handle(p.value);p.value=''});
$('#example').addEventListener('click',()=>{t={from:'',to:'',date:'',back:'',adults:1,cabin:'economy',needsReturn:false};sort='recommended';handle('Bhubaneswar to Delhi on '+offsetDate(new Date(),21)+' for 2 adults')});
form.addEventListener('submit',e=>{e.preventDefault();const v=new FormData(form);t=Object.fromEntries(v);t.adults=Number(t.adults);useTrip()});
form.addEventListener('input',()=>{
 editing=true;
 controls.back.min=controls.date.value||dayISO(new Date());
 displayed=null;selection=null;results.replaceChildren();summary.textContent='Review your updated trip to see sample options.';$('#sortwrap').hidden=true;$('#ranking').hidden=true;
 $('#live-card').hidden=true;$('#live-search').removeAttribute('href');$('#live-summary').textContent='Review your updated trip to prepare a live search.';
});
sortSelect.addEventListener('change',()=>{sort=sortSelect.value;if(!editing){render();renderLive()}});
$('#mode-live').addEventListener('click',()=>setMode('live'));$('#mode-demo').addEventListener('click',()=>setMode('demo'));
function review(f,x){selection={...x};const dl=el('dl');const values=[['Route',city(x.from)+' ('+x.from+') to '+city(x.to)+' ('+x.to+')'],['Departure',dateLabel(x.date)+' · '+f.depart],...(x.back?[['Return',dateLabel(x.back)+' · '+f.returnDepart]]:[]),['Travelers',x.adults+' adult'+(Number(x.adults)===1?'':'s')+' · '+cabinLabel(x.cabin)],['Illustrative total',money(f.total)],['Sample option',f.name]];
for(const [label,value] of values){const group=el('div');group.append(el('dt','',label),el('dd','',value));dl.append(group)}content.replaceChildren(dl);$('#live').href=liveSearchURL(x,sort)||'https://www.skyscanner.co.in/';$('#copy-status').textContent='';dialog.showModal();dialog.querySelector('button').focus()}
$('#copy').addEventListener('click',async()=>{if(!selection)return;const text=tripText(selection);try{await navigator.clipboard.writeText(text);$('#copy-status').textContent='Copied. Enter these details on Skyscanner to see live fares.'}catch{let area=content.querySelector('textarea');if(!area){area=el('textarea','copymanual');area.readOnly=true;area.setAttribute('aria-label','Trip details to copy');content.append(area)}area.value=text;area.focus();area.select();$('#copy-status').textContent='Trip details are selected. Copy them to use in the live search.'}});
sync();
