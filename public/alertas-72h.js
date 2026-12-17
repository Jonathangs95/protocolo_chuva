(()=>{'use strict';
const app=document.getElementById('app'),nav=document.getElementById('nav'),header=app?.querySelector('header'),method=document.getElementById('method-open');
if(!app||!nav||!header||!method)return;
const mk=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!=null)el.textContent=txt;return el};
const btn=mk('button','pc-alerts-trigger');btn.type='button';btn.hidden=true;btn.setAttribute('aria-label','Alertas meteorológicos');btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-controls','pc-alerts-pop');btn.title='Alertas meteorológicos';
btn.innerHTML='<span aria-hidden="true" style="font-size:21px">🔔</span>';const count=mk('span','pc-alerts-count');count.hidden=true;btn.append(count);header.insertBefore(btn,method);
const pop=mk('section','pc-alerts-pop');pop.id='pc-alerts-pop';pop.hidden=true;pop.setAttribute('role','region');pop.setAttribute('aria-label','Central de alertas meteorológicos');
const head=mk('div','pc-alerts-head'),title=mk('div');title.append(mk('h2','','Alertas meteorológicos'),mk('p','','SP Interior · próximas 72h'));const close=mk('button','pc-alerts-close','×');close.type='button';close.setAttribute('aria-label','Fechar alertas');head.append(title,close);const body=mk('div','pc-alerts-body');body.setAttribute('aria-live','polite');pop.append(head,body,mk('div','pc-alerts-footer','Prioridade operacional estimada. Consulte os avisos oficiais. Não inclui dados de agenda comercial.'));app.append(pop);
let feed=null,error='',lastLoad=0,busy=false,seen=new Set();
try{const stored=JSON.parse(localStorage.getItem('pc-alertas-72h-seen-v1')||'[]');if(Array.isArray(stored))seen=new Set(stored.filter(x=>typeof x==='string'))}catch{}
const time=v=>{const t=Date.parse(v||'');return Number.isFinite(t)?new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'}).format(t):'Não informado'};
const dateOnly=v=>new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeZone:'America/Sao_Paulo'}).format(new Date(v));
const hourOnly=v=>new Intl.DateTimeFormat('pt-BR',{timeStyle:'short',timeZone:'America/Sao_Paulo'}).format(new Date(v));
const period=(start,end)=>Number.isFinite(Date.parse(start))&&Number.isFinite(Date.parse(end))&&dateOnly(start)===dateOnly(end)?dateOnly(start)+' · '+hourOnly(start)+'–'+hourOnly(end):time(start)+' a '+time(end);
const addField=(item,label,value,cls='')=>{if(!value)return;const p=mk('p',cls);p.append(mk('strong','',label+': '),document.createTextNode(value));item.append(p)};
const quantitativeWind=v=>{if(typeof v!=='string')return '';const missing=/(não (?:informad[oa]s?|quantificad[oa]s?|especificad[oa]s?)|sem velocidade|sem valor)/i,hasSpeed=s=>/\d/.test(s)&&/km\s*\/\s*h/i.test(s);if(!missing.test(v))return hasSpeed(v)?v.trim():'';return v.split(';').map(s=>s.trim()).filter(s=>hasSpeed(s)&&!missing.test(s)).join('; ')};
const visible=()=>!app.hidden&&nav.firstElementChild?.classList.contains('active');
const active=()=>Array.isArray(feed?.alerts)?feed.alerts.filter(a=>a&&typeof a.id==='string'&&Number.isFinite(Date.parse(a.end_at))&&Date.parse(a.end_at)>=Date.now()):[];
const identifier=a=>a.id+':'+(a.revision||'1');
function position(){const rect=btn.getBoundingClientRect();pop.style.right=Math.max(12,window.innerWidth-rect.right)+'px';let top=Math.max(12,rect.bottom+8);if(window.innerHeight-top<220)top=12;pop.style.top=top+'px';pop.style.maxHeight=Math.max(140,Math.min(620,window.innerHeight-top-12))+'px'}
function unread(){return active().filter(a=>!seen.has(identifier(a)))}
function mark(){for(const a of active())seen.add(identifier(a));try{localStorage.setItem('pc-alertas-72h-seen-v1',JSON.stringify([...seen].slice(-500)))}catch{}}
function updateCount(){const n=unread().length;count.hidden=!n;count.textContent=n>99?'99+':String(n);btn.setAttribute('aria-label',n?'Alertas meteorológicos, '+n+' não visualizados':'Alertas meteorológicos')}
function render(){body.replaceChildren();const status=mk('div','pc-alerts-status');const stale=feed&&(!Number.isFinite(Date.parse(feed.checked_at))||Date.now()-Date.parse(feed.checked_at)>24*3600000);
const statusText=error?error+(feed?' Último boletim: '+time(feed.checked_at):''):!feed?'Consultando boletim…':[stale?'Boletim desatualizado':'',feed.status==='partial'?'Cobertura parcial':feed.status==='unavailable'?'Cobertura indisponível':''].filter(Boolean).join(' · ');
if(statusText){status.textContent=statusText;body.append(status)}
if(!feed)return;const list=active().sort((a,b)=>({critica:0,alta:1,atencao:2}[a.priority]??3)-({critica:0,alta:1,atencao:2}[b.priority]??3));
if(!list.length){body.append(mk('div','pc-alerts-status',feed.status==='ok'&&!stale?'Nenhum alerta vigente registrado no boletim. Não equivale a ausência de risco.':'Não há informação vigente suficiente para confirmar os riscos.'));return}
for(const a of list){const item=mk('article','pc-alerts-item');item.dataset.priority=['critica','alta','atencao'].includes(a.priority)?a.priority:'atencao';const label={critica:'Prioridade crítica',alta:'Prioridade alta',atencao:'Atenção'}[item.dataset.priority];item.append(mk('div','pc-alerts-level',label+(a.change?' · '+a.change:'')),mk('h3','',a.title||'Alerta meteorológico'));
if(Array.isArray(a.regions)&&a.regions.length){const regionNames=a.regions.map(String);const regional=regionNames.some(n=>/^(Região de |Vale do Paraíba|Macro Metropolitana)/i.test(n));addField(item,regional?'Regiões':'Municípios',regionNames.map(n=>n.replace(/^Região de\s+/i,'')).join(', '),'pc-alerts-regions')}
addField(item,'Vigência',period(a.start_at,a.end_at));
const wind=quantitativeWind(a.wind),gusts=quantitativeWind(a.gusts);
const genericWind=/sem distinção|tipo não especificado|ventos intensos|^ventos\b/i.test(wind)&&!/vento sustentado a 10 m/i.test(wind);
addField(item,'Chuva',typeof a.rain==='string'?a.rain.replace(/;\s*probabilidade não informada\.?/gi,'.'):a.rain);
addField(item,genericWind?'Ventos':'Vento sustentado',wind.replace(/^aviso cita\s+/i,'').replace(/^ventos intensos de\s+/i,'').replace(/\s+sem distinção$/i,' (tipo não especificado)'));
addField(item,'Rajadas',gusts);
addField(item,'Aviso oficial',a.official_level);
addField(item,'Impacto',a.impact);
for(const s of Array.isArray(a.sources)?a.sources:[]){try{const u=new URL(s.url);if(u.protocol!=='https:')continue;const link=mk('a','',s.label||u.hostname);link.href=u.href;link.target='_blank';link.rel='noopener noreferrer';item.append(link)}catch{}}
body.append(item)}
}
function hide(focus=false){pop.hidden=true;btn.setAttribute('aria-expanded','false');if(focus&&!btn.hidden)btn.focus()}
function open(){if(!visible())return;render();pop.hidden=false;btn.setAttribute('aria-expanded','true');position();mark();updateCount()}
async function refresh(){if(busy||!visible())return;busy=true;lastLoad=Date.now();try{const response=await fetch('/alertas_72h.json',{cache:'no-store'});if(!response.ok)throw Error();const data=await response.json();if(data.schema_version!==1||!Array.isArray(data.alerts))throw Error();feed=data;error=''}catch{error='Boletim temporariamente indisponível.'}finally{busy=false;render();updateCount();if(visible()&&unread().length&&pop.hidden){open()}if(!pop.hidden){mark();updateCount();position()}}}
function sync(){const v=visible();btn.hidden=!v;header.classList.toggle('pc-alerts-exec',v);if(!v){hide();return}if(Date.now()-lastLoad>60000)refresh();else if(unread().length&&pop.hidden){open()}}
btn.addEventListener('click',()=>{if(pop.hidden){open();if(Date.now()-lastLoad>60000)refresh()}else hide()});close.addEventListener('click',()=>hide(true));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden)hide(true)});document.addEventListener('click',e=>{if(!pop.hidden&&!pop.contains(e.target)&&!btn.contains(e.target))hide()});window.addEventListener('resize',()=>{if(!pop.hidden)position()});window.addEventListener('scroll',()=>{if(!pop.hidden)position()},{passive:true});
new MutationObserver(sync).observe(nav,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});new MutationObserver(sync).observe(app,{attributes:true,attributeFilter:['hidden']});setInterval(()=>{if(visible())refresh()},120000);sync();
})();