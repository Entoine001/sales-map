{
const $=i=>document.getElementById(i), CO={amazon:'Amazon',tesla:'Tesla'}, YEARS=d3.range(2000,2026);
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
// Map geometry: the supplied SVG is an Equal Earth projection; these values match it.
const proj=d3.geoEqualEarth().scale(179.75).translate([477.9,478.8]), VB=[-14,236,984,486];
// Places. g = group kept together over time, at = anchor [lon,lat], side = label side.
const UNL=[-21,-37];
const PL={US:{g:'US',at:[-98,39.5],side:'l',cc:['US']},NA:{g:'US',at:[-98,39.5],side:'l',cc:['US','CA']},
 GB:{g:'GB',at:[-2,53.3],side:'l',cc:['GB']},DE:{g:'DE',at:[10.4,51],side:'r',cc:['DE']},JP:{g:'JP',at:[138,36.5],side:'r',cc:['JP']},
 CN:{g:'CN',at:[104,35.5],side:'b',cc:['CN']},NO:{g:'NO',at:[9.5,61.3],side:'r',cc:['NO']},NL:{g:'NL',at:[5.3,52.2],side:'b',cc:['NL']},
 EU:{g:'EU',at:[19,40],side:'b',cc:'AL AD AT BY BE BA BG HR CY CZ DK EE FO FI FR DE GR HU IS IE IT XK LV LI LT LU MT MD MC ME NL MK NO PL PT RO SM RS SK SI ES SE CH UA GB VA'.split(' ')},
 ASIA:{g:'ASIA',at:[104,35.5],side:'b',cc:'AF BD BT BN KH CN HK IN ID JP KZ KG LA MO MY MV MN MM NP KP PK PH SG KR LK TW TJ TH TL TM UZ VN'.split(' ')}};
for(const c of ['INTL','RINT','ROW','OTH','ALL'])PL[c]={g:'UN',at:UNL,side:'r',cc:[],un:1};
const GN={US:'United States',UN:'No country given'}, ORDER=['US','NA','DE','GB','JP','CN','NL','NO','EU','ASIA'];
const SHADE={US:1,NA:1,DE:.72,GB:.52,JP:.34,CN:.68,NL:.46,NO:.3,EU:.62,ASIA:.34};
const NOTES={amazon:{2010:'Amazon starts naming Germany, Japan and the United Kingdom.',2013:'Amazon’s United States figure replaces North America.'},
 tesla:{2008:'Tesla’s first car sales, in the last quarter. No split by place.',2009:'Tesla starts giving regions.',2013:'Tesla names the United States and Norway in place of regions.',2014:'Tesla starts naming China.',2016:'Tesla starts naming the Netherlands.',2020:'Tesla stops naming Norway and the Netherlands.'}};
const S={mode:'both',layout:'one',metric:'usd',year:2025,sel:[],un:true,speed:1,chart:'bars',log:false};
let D={amazon:{},tesla:{}},ROWS=[],paths=[],NAME={},panes=[],timer=null,csv='';

const usd=v=>v>=1e6?'$'+(v/1e6).toFixed(2)+'T':v>=1e3?'$'+(v/1e3).toFixed(v>=1e4?1:2)+'B':'$'+(v>=100?v.toFixed(0):v.toFixed(1))+'M';
const pct=v=>(v>=.1?(v*100).toFixed(0):(v*100).toFixed(1))+'%';
const gro=v=>v==null?'n/a':(v>=0?'+':'−')+Math.abs(v*100).toFixed(Math.abs(v)<.1?1:0)+'%';
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const cos=()=>S.mode==='both'?['amazon','tesla']:[S.mode];
const items=(c,y=S.year)=>D[c][y]?.items||[];
const total=(c,y=S.year)=>D[c][y]?.total||0;
const grow=(c,code,y)=>{const a=items(c,y).find(d=>d.code===code),b=items(c,y-1).find(d=>d.code===code);return a&&b?a.v/b.v-1:null};
const tgrow=(c,y)=>total(c,y)&&total(c,y-1)?total(c,y)/total(c,y-1)-1:null;
const val=(c,d,y=S.year)=>S.metric==='usd'?usd(d.v):S.metric==='share'?pct(d.v/total(c,y)):gro(grow(c,d.code,y));
const dur=()=>still?0:S.playing?Math.min(500,900/S.speed):450;

function press(id,v){for(const b of $(id).children)b.setAttribute('aria-pressed',b.dataset.v===String(v))}
function seg(id,key,f){$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S[key]=key==='speed'?+b.dataset.v:b.dataset.v;f?.();draw()})}

/* ---------- map ---------- */
const zoom=d3.zoom().scaleExtent([1,14]).extent([[VB[0],VB[1]],[VB[0]+VB[2],VB[1]+VB[3]]]).translateExtent([[VB[0],VB[1]],[VB[0]+VB[2],VB[1]+VB[3]]])
 .filter(e=>!e.button&&!(e.type==='touchstart'&&e.touches.length<2&&d3.zoomTransform(e.currentTarget).k===1))
 .on('zoom',function(e){for(const p of panes){if(p.svg.node()!==this)p.svg.property('__zoom',e.transform);place(p,e.transform)}});
function place(p,t){p.t=t;p.world.attr('transform',t);const k=t.k;p.world.select('.land').attr('stroke-width',.5/Math.sqrt(k)/1.1);p.world.selectAll('.grat,.rim').attr('stroke-width',.6/k);
 p.svg.style('touch-action',k>1?'none':'pan-y');p.bubs.selectAll('g.bub').attr('transform',d=>pos(p,d))}
const unit=p=>(p.el.clientWidth||900)/VB[2];
const pos=(p,d)=>{const[x,y]=proj(PL[d.code].at);return`translate(${x},${y}) scale(${1/(p.t.k*unit(p))})`};
function build(){
 const old=panes[0]?.t||d3.zoomIdentity,sets=S.mode==='both'&&S.layout==='two'?[['amazon'],['tesla']]:[cos()];
 $('maps').className='maps'+(sets.length>1?' two':'');$('maps').replaceChildren();panes=[];
 for(const set of sets){
  const el=document.createElement('div');el.className='pane';if(sets.length>1){const h=document.createElement('h3');h.textContent=CO[set[0]];el.append(h)}
  $('maps').append(el);
  const svg=d3.select(el).append('svg').attr('viewBox',VB.join(' ')).attr('role','group').attr('aria-label','World map of sales by place: '+set.map(c=>CO[c]).join(' and '));
  const defs=svg.append('defs');
  const g=defs.append('radialGradient').attr('id','sea').attr('cx','45%').attr('cy','35%').attr('r','75%');g.append('stop').attr('stop-color','var(--sea2)');g.append('stop').attr('offset','100%').attr('stop-color','var(--globe)');
  for(const c in CO){const h=defs.append('radialGradient').attr('id','glow-'+c);[[45,1],[70,.35],[100,0]].forEach(([o,a])=>h.append('stop').attr('offset',o+'%').attr('stop-color',`var(--${c})`).attr('stop-opacity',a))}
  const world=svg.append('g'),path=d3.geoPath(proj);
  world.append('path').attr('class','sphere').attr('d',path({type:'Sphere'}));
  world.append('path').attr('class','grat').attr('d',path(d3.geoGraticule().step([20,20])()));
  world.append('path').attr('class','rim').attr('d',path({type:'Sphere'}));
  const p={el,svg,world,set,t:old};panes.push(p);
  p.land=world.append('g').attr('class','land').selectAll('path').data(paths).join('path').attr('d',d=>d.d)
   .on('pointermove',(e,d)=>tip(e,countryTip(p,d.id))).on('pointerleave',hide).on('click',(e,d)=>{const h=hits(p,d.id);if(h.length)toggle(PL[h[0].code].g)});
  p.bubs=world.append('g');svg.call(zoom).on('dblclick.zoom',null).property('__zoom',old);place(p,old);
 }
}
const hits=(p,cc)=>p.set.flatMap(c=>items(c).filter(d=>PL[d.code].cc.includes(cc)).map(d=>({...d,c})));
const AZ=(cc,y)=>y<2010&&['GB','DE','FR','JP'].includes(cc);
function radius(){
 const w=panes[0].el.clientWidth||900,top=Math.max(20,Math.min(50,w*.05));
 if(S.metric==='share')return{f:(c,v)=>top*Math.sqrt(v/total(c)),max:1,kind:'share'};
 const max=d3.max(cos(),c=>d3.max(ROWS.filter(r=>r.co===c),r=>r.v));return{f:(c,v)=>top*Math.sqrt(v/max),max,kind:'usd'};
}
function drawMap(){
 const R=radius(),T=dur();
 for(const p of panes){
  const over=p.set.length>1,w=p.el.clientWidth||900,small=w<620;
  p.land.each(function(d){
   const h=hits(p,d.id),s=d3.max(h,x=>x.v/total(x.c))||0,site=!h.length&&p.set.includes('amazon')&&AZ(d.id,S.year);
   this.style.fill=h.length?`color-mix(in oklab,var(--${new Set(h.map(x=>x.c)).size>1||over?'both':h[0].c}) ${Math.round(22+58*Math.sqrt(s))}%,var(--land))`:site?`color-mix(in oklab,var(--both) 16%,var(--land))`:'';
   this.setAttribute('class',(h.length?'has':'')+(h.some(x=>S.sel.includes(PL[x.code].g))?' sel':''));
  });
  let B=p.set.flatMap(c=>items(c).filter(d=>S.un||!PL[d.code].un).map(d=>({...d,c,g:PL[d.code].g,r:Math.max(3,R.f(c,d.v)),un:PL[d.code].un,gr:grow(c,d.code,S.year)})));
  for(const b of B){const o=over&&B.find(x=>x!==b&&x.g===b.g);b.pair=!!o;b.dx=o?(b.c==='amazon'?-o.r:o.r):0;b.side=o?(b.c==='amazon'?'l':'r'):small&&b.code==='GB'?'t':PL[b.code].side;b.in=b.r>=36&&!b.un;b.label=(b.un&&small?'No country':small?({US:'US',NA:'N. America',GB:'UK',NL:'NL'}[b.code]||b.place):b.un?'No country given':b.place)}
  B.sort((a,b)=>b.r-a.r);
  const j=p.bubs.selectAll('g.bub').data(B,d=>d.c+d.g).join(en=>{const g=en.append('g').attr('class','bub').attr('tabindex',0).attr('role','button');
    const i=g.append('g').attr('class','i');i.append('circle').attr('class','halo').attr('r',0);i.append('circle').attr('class','dot').attr('r',0);i.append('circle').attr('class','hit').attr('fill','transparent');i.append('path').attr('class','ld').attr('stroke','var(--ink)');const t=g.append('text');t.append('tspan').attr('class','n');t.append('tspan').attr('class','v');return g},
    up=>up,ex=>ex.remove());
  j.order().attr('class',d=>'bub'+(d.un?' un':'')+(S.metric==='growth'&&d.gr<0?' down':'')+(S.sel.includes(d.g)?' sel':S.sel.length?' dim':'')).attr('transform',d=>pos(p,d))
   .attr('aria-label',d=>`${CO[d.c]}, ${d.place}: ${val(d.c,d)}`).attr('aria-pressed',d=>S.sel.includes(d.g))
   .on('pointermove',(e,d)=>tip(e,bubTip(d))).on('pointerleave',hide).on('click',(e,d)=>{e.stopPropagation();toggle(d.g)}).on('keydown',(e,d)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle(d.g)}});
  j.select('.i').transition().duration(T).attr('transform',d=>`translate(${d.dx},0)`);
  j.select('.halo').attr('fill',d=>`url(#glow-${d.c})`).style('opacity',d=>d.un||(S.metric==='growth'&&d.gr<0)?0:'var(--glow)').transition().duration(T).attr('r',d=>d.r*1.75+5);
  j.select('.dot').style('fill',d=>`var(--${d.c})`).style('stroke',d=>d.un||(S.metric==='growth'&&d.gr<0)?`var(--${d.c})`:null).transition().duration(T).attr('r',d=>d.r);
  j.select('.hit').attr('r',d=>d.pair?d.r+1:Math.max(16,d.r));
  j.select('.ld').attr('d',d=>d.side==='b'&&!d.in?`M0,${d.r}V${d.r+16}`:null);
  j.select('text').each(function(d){const t=d3.select(this),n=t.select('.n'),v=t.select('.v');
   const off=d.r+6,x=d.in?d.dx:d.side==='l'?d.dx-off:d.side==='r'?d.dx+off:d.dx,y=d.in?-3:d.side==='b'?d.r+28:d.side==='t'?-d.r-7:-2;
   t.attr('class',d.in?'in':null).attr('text-anchor',d.in||'bt'.includes(d.side)?'middle':d.side==='l'?'end':'start');
   n.attr('x',x).attr('y',y).text(d.pair&&d.c==='tesla'?'Tesla':d.pair?(small?'Amazon':d.label):d.label);v.attr('x',d.side==='t'?null:x).attr('y',d.side==='t'?null:y+15).attr('dx',d.side==='t'?4:null).text(d.pair&&d.c==='amazon'&&!small&&!d.in?'Amazon '+val(d.c,d):val(d.c,d))});
 }
 legend(R);
}
function legend(R){
 const c=cos()[0],vals=R.kind==='share'?[.1,.5]:R.max>3e5?[1e4,1e5]:[1e3,1e4],top=Math.max(20,Math.min(50,(panes[0].el.clientWidth||900)*.05));
 let x=0;const cy=Math.max(20,...vals.map(v=>top*Math.sqrt(v/R.max)+1)),cs=vals.map(v=>{const r=top*Math.sqrt(v/R.max),s=`<circle cx="${x+r+1}" cy="${cy}" r="${r}" fill="none" stroke="var(--mut)"/>`;x+=2*r+6;const t=`<text x="${x}" y="${cy+5}" font-size="14" fill="var(--mut)">${R.kind==='share'?pct(v):usd(v).replace(/\.0+(?=\D)/,'')}</text>`;x+=52;return s+t}).join('');
 $('legend').innerHTML=(S.mode==='both'?cos().map(c=>`<span><i style="display:inline-block;width:12px;height:12px;border-radius:50%;background:var(--${c});box-shadow:0 0 10px var(--${c});margin-right:6px"></i>${CO[c]}</span>`).join(''):'')+`<svg width="${x}" height="${Math.ceil(Math.max(40,...vals.map(v=>2*top*Math.sqrt(v/R.max)+2)))}" style="margin-block:4px" role="img" aria-label="Bubble size">${cs}</svg>`+(S.metric==='growth'?'<span>Hollow = falling. Size is dollars.</span>':'');
}
function toggle(g){S.sel=S.sel.includes(g)?S.sel.filter(x=>x!==g):[...S.sel,g];S.chart=S.sel.length?'lines':'bars';hide();draw()}
function go(lon0,lat0,lon1,lat1){const a=proj([lon0,lat1]),b=proj([lon1,lat0]);fly([(a[0]+b[0])/2,(a[1]+b[1])/2],Math.min(VB[2]/Math.abs(b[0]-a[0]),VB[3]/Math.abs(b[1]-a[1])))}
function fly(c,k){k=Math.max(1,Math.min(14,k));panes[0].svg.transition().duration(still?0:700).call(zoom.transform,d3.zoomIdentity.translate(VB[0]+VB[2]/2,VB[1]+VB[3]/2).scale(k).translate(-c[0],-c[1]))}

/* ---------- tooltips ---------- */
function tip(e,h){const t=$('tip');t.innerHTML=h;t.style.opacity=1;const w=t.offsetWidth,H=t.offsetHeight;t.style.transform=`translate(${Math.max(8,Math.min(innerWidth-w-8,e.clientX+16))}px,${e.clientY+20+H>innerHeight?e.clientY-H-12:e.clientY+18}px)`}
function hide(){$('tip').style.opacity=0}
const line=(a,b)=>`<div><span>${a}</span><span>${b}</span></div>`;
const bubTip=d=>`<b>${esc(d.un?d.place:d.place)}, ${S.year}</b>${line(CO[d.c],usd(d.v))}${line('Share of its sales',pct(d.v/total(d.c)))}${line('Change on '+(S.year-1),gro(grow(d.c,d.code,S.year)))}${d.un?'<span>Published without a country.</span>':''}`;
function countryTip(p,cc){
 const h=hits(p,cc);let s=`<b>${esc(NAME[cc])}, ${S.year}</b>`;
 for(const c of p.set){const d=h.find(x=>x.c===c),r=items(c).find(x=>PL[x.code].un);
  s+=d?line(PL[d.code].cc.length>1?`${CO[c]}, all ${d.place}`:CO[c],usd(d.v)+' · '+pct(d.v/total(c))):total(c)?`<span style="display:block">${CO[c]}: no figure published${r?`. Any sales are in “${r.place}”.`:'.'}</span>`:`<span style="display:block">${CO[c]}: no car sales yet.</span>`}
 if(p.set.includes('amazon')&&AZ(cc,S.year))s+='<span style="display:block">Amazon had a site here.</span>';return s;
}

/* ---------- panel, title, timeline ---------- */
function drawSide(){
 $('side').innerHTML=cos().map(c=>{
  const t=total(c),its=items(c),sel=its.filter(d=>S.sel.includes(PL[d.code].g)),st=`--c:var(--${c})`;
  if(!t)return`<div class="co" style="${st}"><div class="hd"><span><i></i>${CO[c]}</span></div><div class="big">$0</div><p class="empty">No car sales before late 2008. Move the timeline forward.</p></div>`;
  const v=sel.length?d3.sum(sel,d=>d.v):t,g=sel.length===1?grow(c,sel[0].code,S.year):sel.length?null:tgrow(c,S.year),mx=d3.max(its,d=>d.v);
  const none=S.sel.length&&!sel.length;
  const head=none?`<div class="big">–</div><p class="sub">No figure for this selection in ${S.year}</p>`:`<div class="big">${S.metric==='growth'?gro(g):S.metric==='share'&&sel.length?pct(v/t):usd(v)}</div><p class="sub">${sel.length?esc(sel.map(d=>d.place).join(' + '))+(S.metric==='share'?', '+usd(v):', '+pct(v/t)+' of sales'):S.metric==='growth'?'Total sales '+usd(t):'Total sales'}${S.metric!=='growth'&&g!=null?', '+gro(g)+' on '+(S.year-1):''}</p>`;
  return`<div class="co" style="${st}"><div class="hd"><span><i></i>${CO[c]}</span><span>${S.year}</span></div>${head}${[...its].sort((a,b)=>b.v-a.v).map(d=>`<button type="button" class="row${PL[d.code].un?' un':''}" data-g="${PL[d.code].g}" aria-pressed="${S.sel.includes(PL[d.code].g)}"><span>${esc(d.place)}</span><b>${val(c,d)}</b><u><s style="width:${Math.max(1,d.v/mx*100)}%"></s></u></button>`).join('')}</div>`}).join('');
}
function drawTitle(){
 const y=S.year,lead=c=>{const d=items(c).filter(d=>!PL[d.code].un).sort((a,b)=>b.v-a.v)[0];return d&&{n:d.code==='US'?'the United States':d.place,p:Math.round(d.v/total(c)*100)}};
 const[a,b]=cos().map(lead),A=CO[cos()[0]];let s;
 if(S.mode==='both')s=!b?`In ${y}, ${a.n} made ${a.p}% of Amazon’s sales. ${total('tesla')?'Tesla had just started.':'Tesla had none yet.'}`:a.n===b.n?`In ${y}, ${a.n} made ${a.p}% of Amazon’s sales and ${b.p}% of Tesla’s`:`In ${y}, Amazon’s top market was ${a.n} (${a.p}%). Tesla’s was ${b.n} (${b.p}%)`;
 else s=a?`${A} made ${a.p}% of its ${y} sales in ${a.n}`:total(S.mode)?`Tesla’s first car sales came in late ${y}`:`Tesla had no car sales in ${y}`;
 $('h').textContent=s;
}
function drawTime(){
 const y=S.year;$('year').value=y;$('yr').textContent=y;$('year').style.setProperty('--p',(y-2000)/25*100+'%');
 document.documentElement.style.setProperty('--c1',`var(--${S.mode==='tesla'?'tesla':'amazon'})`);
 $('yrs').innerHTML=YEARS.map(v=>`<button type="button" tabindex="-1" data-y="${v}" class="${v===y?'on ':''}${v===y||(innerWidth<640?v%10===0&&Math.abs(v-y)>6:v%5===0)?'k ':''}${cos().some(c=>NOTES[c][v])?'brk':''}">${v%5===0||innerWidth>1280?(v%5===0?v:'’'+String(v).slice(2)):'·'}</button>`).join('');
 $('note').textContent=cos().map(c=>NOTES[c][y]).filter(Boolean).join(' ');
 $('play').setAttribute('aria-label',S.playing?'Pause':'Play the years');$('play').querySelector('path').setAttribute('d',S.playing?'M3 1h5v18H3zM12 1h5v18h-5z':'M4 1l15 9-15 9z');
}

/* ---------- history charts ---------- */
const col=(c,code)=>PL[code].un?`url(#h-${c})`:`color-mix(in oklab,var(--${c}) ${SHADE[code]*100}%,var(--panel))`;
const hatch=c=>`<defs><pattern id="h-${c}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="var(--panel)"/><rect width="1.6" height="5" fill="var(--${c})"/></pattern></defs>`;
function drawCharts(){
 const lines=S.chart==='lines',cs=cos(),el=$('charts');
 $('logl').hidden=!(lines&&S.metric==='usd');
 $('hh').textContent=lines?(S.sel.length?'Selected places over time':'Total sales over time'):S.metric==='growth'?'Yearly growth in total sales':S.metric==='share'?'Share of sales by place':'Sales by place over time';
 el.className='charts'+(!lines&&cs.length>1?' two':'');
 el.innerHTML=(lines?['x']:cs).map(c=>`<div class="chart">${lines?'':`<h3>${CO[c]}</h3>`}<div class="keys" id="k-${c}"></div><svg id="c-${c}" role="img" aria-label="${$('hh').textContent}${lines?'':', '+CO[c]}"></svg></div>`).join('');
 lines?drawLines():cs.forEach(drawBars);
}
function frame(id){const n=$(id),W=n.clientWidth,H=290,m={t:20,r:10,b:26,l:54};return{s:d3.select(n).attr('viewBox',`0 0 ${W} ${H}`),W,H,m,x:d3.scaleBand(YEARS,[m.l,W-m.r]).paddingInner(.18)}}
function axes(f,y,fmt,ticks){
 const{s,W,m,x}=f;s.append('rect').attr('class','band').attr('x',x(S.year)-x.step()*.09).attr('width',x.step()).attr('y',m.t-8).attr('height',f.H-m.b-m.t+8);
 for(const t of ticks||y.ticks(4)){s.append('line').attr('class','gl').attr('x1',m.l).attr('x2',W-m.r).attr('y1',y(t)).attr('y2',y(t));s.append('text').attr('x',m.l-8).attr('y',y(t)+4).attr('text-anchor','end').text(fmt(t))}
 for(const v of YEARS){const on=v===S.year;if(on||(v%5===0&&Math.abs(v-S.year)>1))s.append('text').attr('class',on?'s':null).attr('x',x(v)+x.bandwidth()/2).attr('y',f.H-6).attr('text-anchor','middle').text(v)}
}
function hover(f,html){const at=e=>YEARS[Math.max(0,Math.min(25,Math.floor((d3.pointer(e,f.s.node())[0]-f.m.l)/f.x.step())))];f.s.on('pointermove',e=>tip(e,html(at(e)))).on('pointerleave',hide).on('click',e=>{stop();S.year=at(e);draw()})}
const ax=v=>v===0?'0':v>=1e3?'$'+d3.format('~r')(v/1e3)+'B':'$'+d3.format('~r')(v)+'M';
function drawBars(c){
 const f=frame('c-'+c),{s,H,m,x}=f;s.html(hatch(c));
 const ord=d=>PL[d.code].un?99:ORDER.indexOf(d.code);
 if(S.metric==='growth'){
  const g=YEARS.map(v=>({v,g:tgrow(c,v)})).filter(d=>d.g!=null),y=d3.scaleLinear([Math.min(-.1,d3.min(g,d=>d.g)),1],[H-m.b,m.t]);axes(f,y,t=>Math.round(t*100)+'%',[0,.25,.5,.75,1]);
  for(const d of g){const h=Math.min(1,d.g);s.append('rect').attr('x',x(d.v)).attr('width',x.bandwidth()).attr('y',y(Math.max(0,h))).attr('height',Math.max(2,Math.abs(y(h)-y(0)))).attr('fill',d.g<0?`url(#h-${c})`:`var(--${c})`).attr('rx',2);if(d.g>1&&!(g.some(o=>Math.abs(o.v-d.v)===1&&o.g>d.g)))s.append('text').attr('class','s').attr('x',x(d.v)+x.bandwidth()/2).attr('y',m.t-5).attr('text-anchor','middle').text(gro(d.g))}
  $('k-'+c).textContent='Bars stop at 100%. Hatched = falling.';hover(f,v=>`<b>${CO[c]}, ${v}</b>${line('Growth',gro(tgrow(c,v)))}${line('Total sales',usd(total(c,v)))}`);return;
 }
 const sh=S.metric==='share',y=d3.scaleLinear([0,sh?1:d3.max(YEARS,v=>total(c,v))],[H-m.b,m.t]);axes(f,y,sh?t=>t*100+'%':ax,sh?[0,.25,.5,.75,1]:null);
 const seen=new Map;
 for(const v of YEARS){let a=0;for(const d of [...items(c,v)].sort((p,q)=>ord(p)-ord(q))){const h=d.v/(sh?total(c,v):1),y1=y(a+h),y0=y(a);a+=h;seen.set(PL[d.code].un?'UN':d.code==='NA'?'US':d.code,d);
  s.append('rect').attr('x',x(v)).attr('width',x.bandwidth()).attr('y',y1).attr('height',Math.max(.5,y0-y1-(y0-y1>4?1.5:0))).attr('fill',col(c,d.code)).attr('opacity',S.sel.length&&!S.sel.includes(PL[d.code].g)?.25:1)}}
 $('k-'+c).innerHTML=[...seen].sort((a,b)=>ord(a[1])-ord(b[1])).map(([k,d])=>`<span><i style="background:${k==='UN'?`repeating-linear-gradient(135deg,var(--${c}) 0 2px,var(--panel) 2px 5px)`:col(c,d.code)}"></i>${k==='UN'?'No country given':k==='US'?'United States (North America until 2012)':esc(d.place)}</span>`).join('');
 hover(f,v=>total(c,v)?`<b>${CO[c]}, ${v}</b>${[...items(c,v)].sort((p,q)=>q.v-p.v).map(d=>line(esc(d.place),usd(d.v)+' · '+pct(d.v/total(c,v)))).join('')}${line('Total',usd(total(c,v)))}`:`<b>${CO[c]}, ${v}</b><span style="display:block">No car sales yet</span>`);
}
function drawLines(){
 const f=frame('c-x'),{s,H,W,m,x}=f,sh=S.metric==='share',gr=S.metric==='growth',log=S.log&&S.metric==='usd',DASH=[null,'7 4','2 4','10 3 2 3','1 3','12 5'];
 const ser=cos().flatMap(c=>(S.sel.length?S.sel:['ALLP']).map((g,i)=>({c,g,i,name:CO[c]+(g==='ALLP'?'':', '+(GN[g]||items(c,2025).concat(ROWS).find(d=>PL[d.code].g===g).place)),
  pts:YEARS.map(v=>{const d=g==='ALLP'?{code:'T',v:total(c,v)}:items(c,v).find(d=>PL[d.code].g===g);if(!d||!d.v)return null;const val=gr?(g==='ALLP'?tgrow(c,v):grow(c,d.code,v)):sh?d.v/total(c,v):d.v;return val==null?null:{y:v,v:val,code:d.code,usd:d.v}}).filter(Boolean)}))).filter(d=>d.pts.length);
 const all=ser.flatMap(d=>d.pts.map(p=>p.v));
 const y=log?d3.scaleLog([Math.pow(10,Math.floor(Math.log10(d3.min(all)))),d3.max(all)*1.15],[H-m.b,m.t]):d3.scaleLinear([gr?Math.min(-.1,d3.min(all)||0):0,gr?1:sh?Math.min(1,d3.max(all)*1.15):d3.max(all)*1.05||1],[H-m.b,m.t]).clamp(gr);
 axes(f,y,gr||sh?t=>Math.round(t*100)+'%':ax,log?y.ticks().filter(t=>Math.abs(Math.log10(t)%1)<1e-6):null);
 const X=p=>x(p.y)+x.bandwidth()/2;
 for(const d of ser){const l=d3.line(X,p=>y(p.v));
  for(let i=1,a=[d.pts[0]];i<=d.pts.length;i++){const p=d.pts[i],q=a.at(-1);if(p&&p.code===q.code&&p.y===q.y+1){a.push(p);continue}
   for(const k of ['line g','line'])s.append('path').attr('class',k).attr('stroke',`var(--${d.c})`).attr('stroke-dasharray',k==='line'?DASH[d.i%6]:null).attr('d',l(a));
   if(a.length===1)s.append('circle').attr('r',3).attr('cx',X(a[0])).attr('cy',y(a[0].v)).attr('fill',`var(--${d.c})`);a=p?[p]:[]}
  const now=d.pts.find(p=>p.y===S.year);if(now)s.append('circle').attr('r',6).attr('cx',X(now)).attr('cy',y(now.v)).attr('fill',`var(--${d.c})`).attr('stroke','var(--panel)').attr('stroke-width',2)}
 const show=p=>gr?gro(p.v):sh?pct(p.v)+' · '+usd(p.usd):usd(p.v);
 $('k-x').innerHTML=ser.map(d=>`<span><svg style="display:inline;width:26px;height:10px;cursor:default;vertical-align:1px;margin-right:6px" viewBox="0 0 26 10"><path d="M0 5H26" class="line" stroke="var(--${d.c})" stroke-dasharray="${DASH[d.i%6]||''}"/></svg>${esc(d.name)}</span>`).join('')+(S.sel.length?'<span>Gaps in a line: the company changed what it publishes.</span>':'')+(gr?'<span>Values above 100% are cut.</span>':'');
 hover(f,v=>`<b>${v}</b>${ser.map(d=>{const p=d.pts.find(p=>p.y===v);return line(esc(d.name),p?show(p):'–')}).join('')}`);
}

/* ---------- data page ---------- */
function drawData(){
 $('tables').innerHTML=Object.keys(CO).map(c=>{const codes=[...new Set(ROWS.filter(r=>r.co===c&&!PL[r.code].un).map(r=>r.code))].sort((a,b)=>ORDER.indexOf(a)-ORDER.indexOf(b)),nm=k=>ROWS.find(r=>r.code===k).place;
  const f=d=>d?(d.v>=100?d3.format(',.0f')(d.v):d.v.toFixed(1))+(d.calc?'*':''):'<em>–</em>';
  return`<div class="tbl"><h2>${CO[c]}</h2><div class="scroll" tabindex="0"><table><thead><tr><th>Year</th>${codes.map(k=>`<th>${esc(nm(k))}</th>`).join('')}<th>No country given</th><th>Total</th></tr></thead><tbody>${YEARS.filter(y=>total(c,y)).map(y=>{const i=items(c,y);return`<tr><td>${y}</td>${codes.map(k=>`<td>${f(i.find(d=>d.code===k))}</td>`).join('')}<td>${f(i.find(d=>PL[d.code].un))}</td><td><b>${f({v:total(c,y)})}</b></td></tr>`}).join('')}</tbody></table></div></div>`}).join('');
 $('sources').innerHTML=Object.keys(CO).map(c=>{const m=d3.rollups(ROWS.filter(r=>r.co===c),v=>[...new Set(v.map(r=>r.y))],r=>r.src);return m.map(([u,ys])=>`<p>${CO[c]} ${ys.length>1?ys[0]+'–'+ys.at(-1):ys[0]}: <a href="${esc(u)}">${/sec\.gov/.test(u)?(u.includes('d424b4')?'IPO prospectus, SEC':'Annual report, SEC filing'):/tesla\.com/.test(u)?'Annual report, Tesla investor relations':/corporate-ir/.test(u)?'Results release, Amazon investor relations':'Annual reports as compiled by StockDividendScreener'}</a></p>`).join('')}).join('');
}
function route(){const d=location.hash==='#data';$('view-data').hidden=!d;$('view-map').hidden=d;$('mode').style.visibility=d?'hidden':'';$('nav-data').toggleAttribute('aria-current',d);$('nav-map').toggleAttribute('aria-current',!d);if(d)stop();else if(paths.length){build();draw()}scrollTo(0,0)}

/* ---------- controls ---------- */
function draw(){for(const k of ['mode','layout','metric','speed','chart'])press(k,S[k]);$('layout').hidden=S.mode!=='both';$('un').checked=S.un;$('log').checked=S.log;if($('view-map').hidden)return;drawTitle();drawTime();drawMap();drawSide();drawCharts();self.claude?.hot?.snapshot?.(()=>({...S,playing:false}))}
function stop(){clearTimeout(timer);S.playing=false}
function tick(){if(!S.playing)return;if(S.year>=2025){stop();draw();return}S.year++;draw();timer=setTimeout(tick,1100/S.speed)}
const theme=()=>{$('theme').textContent=document.documentElement.dataset.theme==='dark'?'Light':'Dark';$('theme').setAttribute('aria-label',$('theme').textContent+' mode')};
function start(saved){
 if(saved?.mode)Object.assign(S,saved,{playing:false});
 seg('mode','mode',build);seg('layout','layout',build);seg('metric','metric');seg('speed','speed');seg('chart','chart');
 $('side').onclick=e=>{const b=e.target.closest('.row');if(b){const g=b.dataset.g;toggle(g);$('side').querySelector(`[data-g="${g}"]`)?.focus()}};
 $('year').oninput=e=>{stop();S.year=+e.target.value;draw()};$('yrs').onclick=e=>{const b=e.target.closest('button');if(b){stop();S.year=+b.dataset.y;draw()}};
 $('play').onclick=()=>{if(S.playing){stop();draw();return}S.playing=true;if(S.year>=2025)S.year=1999;tick()};
 $('un').onchange=e=>{S.un=e.target.checked;draw()};$('log').onchange=e=>{S.log=e.target.checked;draw()};
 $('zin').onclick=()=>panes[0].svg.transition().duration(250).call(zoom.scaleBy,1.7);$('zout').onclick=()=>panes[0].svg.transition().duration(250).call(zoom.scaleBy,1/1.7);
 $('reset').onclick=()=>{S.sel=[];S.chart='bars';fly([VB[0]+VB[2]/2,VB[1]+VB[3]/2],1);draw()};
 $('focus').onchange=e=>{const v=e.target.value;if(v==='world')fly([VB[0]+VB[2]/2,VB[1]+VB[3]/2],1);if(v==='na')go(-135,15,-60,60);if(v==='eu')go(-22,34,40,68);if(v==='as')go(72,8,152,52);e.target.value=''};
 $('find').onchange=e=>{const q=e.target.value.trim().toLowerCase(),i=paths.findIndex(p=>NAME[p.id].toLowerCase()===q);if(i<0)return;const b=panes[0].land.nodes()[i].getBBox();fly([b.x+b.width/2,b.y+b.height/2],Math.min(9,.45*Math.min(VB[2]/b.width,VB[3]/b.height)));panes.forEach(p=>{const n=d3.select(p.land.nodes()[i]);n.attr('stroke','var(--ink)').style('stroke-width',1.2/3);setTimeout(()=>n.attr('stroke',null).style('stroke-width',null),2600)})};
 $('theme').onclick=()=>{const v=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=v;try{localStorage.setItem('salesmap-theme',v)}catch(e){}theme()};theme();
 $('copy').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(csv);b.textContent='Copied'}catch{b.textContent='Copy was blocked by the browser'}setTimeout(()=>b.textContent='Copy the data as CSV',2200)};
 addEventListener('hashchange',route);let W=innerWidth;addEventListener('resize',()=>{if(innerWidth!==W){W=innerWidth;panes.forEach(p=>place(p,p.t));draw()}});
 drawData();route();
}
(async()=>{try{
 const[a,b]=await Promise.all(['data/sales.csv','map/world.svg'].map(u=>fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.text()})));csv=a;
 for(const r of d3.csvParse(a)){const o={co:r.company,y:+r.year,code:r.code,place:r.place,v:+r.sales_musd,calc:r.calculated==='yes',src:r.source};ROWS.push(o);(D[o.co][o.y]??={total:+r.company_total_musd,items:[]}).items.push(o)}
 for(const e of new DOMParser().parseFromString(b,'image/svg+xml').querySelectorAll('path')){paths.push({id:e.id,d:e.getAttribute('d')});NAME[e.id]=e.getAttribute('data-name')}
 $('names').append(...Object.values(NAME).sort().map(n=>{const o=document.createElement('option');o.value=n;return o}));
 const h=self.claude?.hot;h?.ready?h.ready(start):start(h?.data);
}catch(e){console.error(e);$('load')?($('load').textContent='The map or its data could not be loaded. Reload the page; if you opened the file directly, use a web server or GitHub Pages.'):0}})();
}
