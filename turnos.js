// Turnos de trabajo: se guardan solo en este dispositivo (extra4.shifts), nunca en el código.
(()=>{
const TOOL='Turnos de trabajo',KINDS={work:'💼 Te toca trabajar',off:'🌴 Vacaciones'};
const E=(t,c,v)=>{const x=document.createElement(t);if(c)x.className=c;if(v!==undefined)x.textContent=v;return x};
const B=(p,t,f)=>{const b=E('button','',t);b.onclick=f;p.append(b);return b};
const all=()=>{const s=extra4.shifts;return s&&typeof s==='object'&&!Array.isArray(s)?s:{}};
const kind=d=>{const k=all()[d];return Object.hasOwn(KINDS,k)?k:''};
const put=changes=>{const s={...all()};for(const [d,k] of changes){if(k)s[d]=k;else delete s[d]}extra4.shifts=s;store4()};
const active=()=>data.filter(e=>!e.done&&!e.absent&&+new Date(e.d+'T'+(e.t||'23:59'))>=Date.now()&&kind(e.d)==='work').sort((a,b)=>(a.d+(a.t||'')).localeCompare(b.d+(b.t||'')));
const open=()=>{go('Ajustes');tool=TOOL;show4()};

// Acepta 08/01/2027 o 2027-01-08; las líneas con "vacaciones" se guardan como tales.
function parse(text){const found=[],bad=[];
  for(const line of text.split(/\r?\n/)){if(!line.trim())continue;
    const k=/vacaciones/i.test(line)?'off':'work';let n=0,invalid=false;
    for(const m of line.matchAll(/(\d{4})-(\d{1,2})-(\d{1,2})|(\d{1,2})\/(\d{1,2})\/(\d{4})/g)){
      const [y,mo,d]=(m[1]?[m[1],m[2],m[3]]:[m[6],m[5],m[4]]).map(Number),x=new Date(y,mo-1,d,12);
      if(x.getMonth()===mo-1&&x.getDate()===d){found.push([y+'-'+pad(mo)+'-'+pad(d),k]);n++}else invalid=true}
    if(!n||invalid)bad.push(line.trim())}
  return {found,bad}}

const oldRender=render;render=function(){oldRender();if(page!=='Agenda')return;
  const list=filtered().filter(e=>!calendar||(day?e.d===day:e.d.startsWith(year+'-'+pad(cm))));
  $('rows').querySelectorAll('article').forEach((a,i)=>{const k=list[i]&&kind(list[i].d);if(k)a.querySelector('.details')?.append(E('p','shiftTag '+k,KINDS[k]))});
  const grid=$('grid');if(!calendar||!grid)return;let any=false;
  grid.querySelectorAll('button').forEach((b,i)=>{const k=kind(dt(cm,i+1));if(!k)return;any=true;b.classList.add('shiftDay',k);b.setAttribute('aria-label',(i+1)+', '+KINDS[k])});
  if(any)grid.after(E('p','shiftLegend','Borde naranja: te toca trabajar · Borde verde: vacaciones'))};

const oldDraw=draw;draw=function(){oldDraw();
  if(page==='Ajustes'){const menu=v4.querySelector('.ac3menu');if(menu){const s=E('section','ac3card');s.append(E('h3','','Trabajo'));B(s,TOOL+'  ›',()=>{tool=TOOL;show4();$('toolbody').scrollIntoView({block:'start',behavior:'smooth'})});menu.prepend(s)}}
  if(page==='Inicio'&&Object.keys(all()).length){const x=$('extra'),s=E('section','sixCard'),a=active();
    s.append(E('h3','',a.length?'Citas en días de trabajo':'Trabajo y ensayos'));
    if(!a.length)s.append(E('p','','Ninguna cita pendiente cae en un día de trabajo.'));
    for(const e of a.slice(0,5))s.append(E('p','shiftTag work',fmt(e.d)+' · '+(e.t||'Hora pendiente')+' · '+names[e.h]+' · '+e.k));
    if(a.length>5)s.append(E('p','','Y '+(a.length-5)+' más.'));
    B(s,'Ver mis turnos',open);const first=x.querySelector('.sixCard');if(first)first.after(s);else x.append(s)}};

let month=null;
const oldShow=show4;show4=function(){oldShow();if(tool!==TOOL)return;const z=$('toolbody');if(!z)return;
  if(!month||month.getFullYear()!==year){const n=new Date();month=new Date(year,n.getFullYear()===year?n.getMonth():0,1,12)}
  z.replaceChildren(E('h3','',TOOL),E('p','','Toca un día para cambiarlo: trabajo, vacaciones o libre. Se guarda solo en este dispositivo.'));
  const m=month.getMonth(),nav=E('nav','shiftNav'),move=n=>()=>{const x=new Date(year,m+n,1,12);if(x.getFullYear()===year){month=x;show4()}};
  B(nav,'‹',move(-1)).setAttribute('aria-label','Mes anterior');nav.append(E('strong','',month.toLocaleDateString('es-ES',{month:'long',year:'numeric'})));B(nav,'›',move(1)).setAttribute('aria-label','Mes siguiente');z.append(nav);
  const g=E('div','grid');for(const w of 'LMXJVSD')g.append(E('small','',w));
  for(let i=0;i<(new Date(year,m,1).getDay()+6)%7;i++)g.append(E('span'));
  for(let d=1;d<=new Date(year,m+1,0).getDate();d++){const key=dt(m+1,d),k=kind(key),b=B(g,String(d),()=>{put([[key,k==='work'?'off':k==='off'?'':'work']]);show4()});if(k)b.classList.add('shiftDay',k);b.setAttribute('aria-label',d+', '+(KINDS[k]||'Libre'))}
  z.append(g,E('p','shiftLegend','Borde naranja: te toca trabajar · Borde verde: vacaciones'));
  const label=E('label','','Pegar varias fechas'),area=E('textarea');area.rows=6;area.placeholder='08/01/2027\nVacaciones 22/03/2027';label.append(area);z.append(label);
  B(z,'Añadir fechas',()=>{const {found,bad}=parse(area.value);if(!found.length)return alert('No se encontraron fechas válidas. Usa el formato 08/01/2027.');put(found);month=new Date(found[0][0]+'T12:00');if(month.getFullYear()!==year)alert('Las fechas son de '+month.getFullYear()+'; cambia de temporada para verlas.');show4();alert(new Set(found.map(f=>f[0])).size+' días guardados.'+(bad.length?'\nRevisa estas líneas:\n'+bad.join('\n'):''))});
  const keys=Object.keys(all()).filter(d=>d.startsWith(year+'-'));
  if(keys.length)B(z,'Borrar los turnos de '+year,()=>{if(confirm('¿Borrar los '+keys.length+' días guardados de '+year+'?')){put(keys.map(d=>[d,'']));show4()}})};
// Enlace personal: ./#turnos=20270108,20270114&vacaciones=20270322. Lo que va tras # no se envía al servidor.
function fromLink(){const q=new URLSearchParams(location.hash.slice(1));if(!q.has('turnos')&&!q.has('vacaciones'))return;
  history.replaceState(null,'',location.pathname+location.search);
  const lines=(v,t)=>(v||'').split(',').filter(x=>/^\d{8}$/.test(x)).map(x=>t+x.slice(0,4)+'-'+x.slice(4,6)+'-'+x.slice(6)),
    {found}=parse([...lines(q.get('turnos'),''),...lines(q.get('vacaciones'),'Vacaciones ')].join('\n'));
  if(!found.length)return alert('El enlace no contiene turnos válidos.');
  if(confirm('¿Guardar '+found.length+' días de trabajo y vacaciones en esta agenda?')){put(found);go('Agenda');render()}}
draw();if(page==='Agenda')render();
addEventListener('hashchange',fromLink);fromLink();
})();
