/* REPUBLIC: Rise of Nations — Alpha 0.50 / A World in Conflict
   Enhances the 0.30 domestic simulation with a map-first strategic interface,
   20 autonomous states, a province map, international wars, trade and research. */
(() => {
'use strict';
const core = {render, renderMap, panel, action, hourly, ensure030, choose, portrait, newsHtml, topStats, renderLight, setTab, changeZoom};
const ESC=s=>String(s).replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
const N=(v,a=0,b=100)=>Math.max(a,Math.min(b,Number.isFinite(+v)?+v:a));
const nfmt=(v,dec=0)=>Number(v||0).toFixed(dec);
const hash=(x,y,k=0)=>{let v=Math.sin(x*127.1+y*311.7+k*74.7)*43758.5453;return v-Math.floor(v)};
const extra=[
 ['ostaria','Ostaria','Republic of Ostaria','Ostren','Milan Straz','Parliamentary republic','Free Democratic Party',9.4,148,25,58,50,'#947653',395,312],
 ['belmira','Belmira','Confederation of Belmira','Belmar','Katarina Veld','Federal republic','Social Coalition',13.7,218,38,53,55,'#8e8274',430,504],
 ['sudenia','Sudenia','Sudenian Commonwealth','Suden','Filip Kovar','Constitutional monarchy','Unity Council',17.2,335,48,62,64,'#647967',592,545],
 ['vetria','Vetria','Vetria Federal Union','Vetra','Amalia Hurst','Federal republic','Federal Progress',22.1,482,62,65,57,'#717c90',935,166],
 ['karelia','Karlen','Karlen Directorate','Karlen','Otto Kessel','Authoritarian republic','Civic Directorate',15.8,269,64,43,33,'#77777a',1081,300],
 ['morvania','Morvania','People’s Republic of Morvania','Morvansk','Leona Varga','People’s republic','Workers’ Congress',30.7,370,78,49,28,'#86565e',989,505],
 ['zorovia','Zorovia','Zorovian Federation','Zorograd','Nikolai Serov','Presidential republic','National Revival',11.9,170,54,46,22,'#815f55',1081,611],
 ['illyria','Illyria','United Cantons of Illyria','Illen','Luca Baric','Federal republic','Civic League',7.9,184,19,71,81,'#6d7190',173,596],
 ['dalmora','Dalmora','Dalmoran Republic','Dalmir','Nadia Kost','Parliamentary republic','Green Union',10.8,232,26,71,68,'#72908d',724,631],
 ['asterin','Asterin','Grand Duchy of Asterin','Astern','Duke Ludvik II','Constitutional monarchy','Ducal Assembly',5.9,156,22,72,73,'#756d8a',464,153],
 ['luthenia','Luthenia','Luthenian Federation','Luthen','Gregor Heller','Federal republic','Christian Alliance',19.8,438,53,64,76,'#79936d',623,178],
 ['dravik','Dravik','Dravik Workers’ State','Dravna','Petar Milic','One-party state','People’s Front',13.2,205,61,44,32,'#8c6b58',248,357],
 ['caldria','Caldria','Republic of Caldria','Calden','Elisa Dore','Presidential republic','Liberal Forum',20.5,454,57,59,61,'#597b80',875,509],
 ['rovenia','Rovenia','Kingdom of Rovenia','Roven','Queen Elspeth','Constitutional monarchy','Royal Parliament',8.5,248,34,68,72,'#6d866f',855,608],
 ['sorenth','Sorenth','Sorenth Free Cities','Soren','Emil Sorensen','Merchant republic','Trade Assembly',6.6,198,16,75,84,'#8b8b70',130,299]
];
extra.forEach(e=>defs.push({id:e[0],name:e[1],fullname:e[2],capital:e[3],leader:e[4],system:e[5],party:e[6],population:e[7],gdp:e[8],army:e[9],approval:e[10],rel:e[11],fill:e[12],x:e[13],y:e[14],colors:[e[12],'#e6e1d0',e[12]],shape:''}));
// Five original nations retain their identity and core gameplay stats, but are positioned on a larger continent.
const seeds=[ [250,157],[755,168],[615,347],[256,541],[833,374],...extra.map(e=>[e[13],e[14]]) ];
const W=1200,H=720,COLS=27,ROWS=16,DX=W/COLS,DY=H/ROWS;
function land(x,y){const top=62+20*Math.sin(x/110)+13*Math.cos(x/73),bottom=665-32*Math.sin(x/104)-14*Math.cos(x/70),left=74+28*Math.sin(y/87)+13*Math.cos(y/39),right=1141-32*Math.cos(y/96)-12*Math.sin(y/28);if(y<top||y>bottom||x<left||x>right)return false;if(x<202&&y>312&&y<475&&x<200-(y-312)*.29)return false;if(x>830&&x<1010&&y>625+(x-830)*-.14)return false;if(x>1107&&y>470)return false;if(x>910&&x<1070&&y<105+Math.cos(x/45)*18)return false;return true}
const coord=(x,y)=>[x+((hash(x,y,1)-.5)*DX*.36),y+((hash(x,y,2)-.5)*DY*.34)];
const vertices=Array.from({length:ROWS+1},(_,r)=>Array.from({length:COLS+1},(_,c)=>coord(c*DX,r*DY)));
const hori=Array.from({length:ROWS+1},(_,r)=>Array.from({length:COLS},(_,c)=>coord((c+.5)*DX,r*DY)));
const vert=Array.from({length:ROWS},(_,r)=>Array.from({length:COLS+1},(_,c)=>coord(c*DX,(r+.5)*DY)));
const cellGrid=new Map(),provinces=[];
const xy=p=>`${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
function buildProvinces(){for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const x=(c+.5)*DX,y=(r+.5)*DY;if(!land(x,y))continue;
 const noise=(hash(c,r,4)-.5)*140;const order=seeds.map((s,i)=>({i,score:Math.hypot((s[0]-x)*1,(s[1]-y)*1.13)+(hash(c,r,i+21)-.5)*20+noise*.04})).sort((a,b)=>a.score-b.score);
 const corners=[vertices[r][c],hori[r][c],vertices[r][c+1],vert[r][c+1],vertices[r+1][c+1],hori[r+1][c],vertices[r+1][c],vert[r][c]];
 const terrain=window.REPUBLIC_ATLAS080?.terrainAt(x,y)||'plains';
 const resource=terrain==='mountain'?'steel':hash(c,r,19)>.80?'fuel':hash(c,r,22)>.62?'food':'industry';
 const id=`p${r}_${c}`;const p={id,c,r,x,y,corners,path:`M${corners.map(xy).join('L')}Z`,country:order[0].i,terrain,resource,development:Math.floor(25+hash(c,r,25)*50),population:.3+hash(c,r,26)*.65};provinces.push(p);cellGrid.set(`${r},${c}`,p);
 }
 for(const p of provinces){p.neighbors=[[p.r-1,p.c],[p.r+1,p.c],[p.r,p.c-1],[p.r,p.c+1]].map(([r,c])=>cellGrid.get(`${r},${c}`)).filter(Boolean).map(q=>q.id)}
 // Country labels use the center of the actual province cluster, not a fictional capital position.
 for(let i=0;i<defs.length;i++){let cs=provinces.filter(p=>p.country===i);if(!cs.length){let nearest=provinces.slice().sort((a,b)=>Math.hypot(a.x-seeds[i][0],a.y-seeds[i][1])-Math.hypot(b.x-seeds[i][0],b.y-seeds[i][1]))[0];nearest.country=i;cs=[nearest]}let x=cs.reduce((s,p)=>s+p.x,0)/cs.length,y=cs.reduce((s,p)=>s+p.y,0)/cs.length;defs[i].x=x;defs[i].y=y;defs[i].provinceCount=cs.length}
}
buildProvinces();
const provinceById=new Map(provinces.map(p=>[p.id,p]));
// Reposition existing cities onto their new countries; add a capital and secondary industrial city for each new state.
function allocateCity(city,country,targetX,targetY){const existing=cities.filter(c=>c!==city&&c.province).map(c=>c.province);const candidates=provinces.filter(p=>p.country===country).sort((a,b)=>{let aa=Math.hypot(a.x-targetX,a.y-targetY)+(existing.includes(a.id)?360:0),bb=Math.hypot(b.x-targetX,b.y-targetY)+(existing.includes(b.id)?360:0);return aa-bb});let p=candidates[0];if(!p)return;city.country=country;city.province=p.id;city.x=p.x;city.y=p.y;p.cityId=city.id}
const originalTargets={aurel:[605,341],velin:[665,375],ostburg:[560,345],merena:[611,418],nordhaven:[235,146],vesper:[775,157],valdora:[270,551],karsov:[941,382],drevna:[950,438]};
for(const c of cities){let xy=originalTargets[c.id]||seeds[c.country];allocateCity(c,c.country,xy[0],xy[1]);}
for(let i=5;i<defs.length;i++){const d=defs[i],s=seeds[i];let c={id:d.id+'-capital',name:d.capital,country:i,x:s[0],y:s[1],pop:1.2+hash(i,10)*2.1,industry:45+Math.round(hash(i,20)*30),infrastructure:50+Math.round(hash(i,30)*35),type:'Capital',resource:'Commerce'};cities.push(c);allocateCity(c,i,s[0],s[1]);let q={id:d.id+'-port',name:d.name+' Industrial District',country:i,x:s[0]+37,y:s[1]+24,pop:.6+hash(i,11)*1.1,industry:38+Math.round(hash(i,22)*38),infrastructure:40+Math.round(hash(i,33)*34),type:'Industrial city',resource:'Industry'};cities.push(q);allocateCity(q,i,s[0]+75,s[1]+58)}
for(let i=0;i<defs.length;i++){let c=cities.find(c=>c.country===i&&c.name===defs[i].capital);defs[i].capitalProvince=c?.province||provinces.find(p=>p.country===i)?.id}
diplomats.push(...['Emma Riedel','Leopold Marten','Nikolai Vale','Svetlana Dore','Julia Ardent','Marcus Rovik','Anya Feld','Victor Solen'].map((name,i)=>({name,skill:60+(i*7)%28,expertise:defs[i+8]?.name||'Continental affairs'})));
const neighbors=(a,b)=>provinces.some(p=>p.country===a&&p.neighbors.some(id=>provinceById.get(id)?.country===b));
const objectives=['Industrial expansion','Regional security','Political consolidation','Military modernization','Trade development','Territorial revision','Neutrality'];
const technologies=[
 {id:'industrial1',name:'Precision Manufacturing',branch:'Industry',days:40,cost:22,desc:'Industrial output +12%; manufacturing capacity increases.'},
 {id:'industry2',name:'Automated Foundries',branch:'Industry',days:63,cost:38,requires:'industrial1',desc:'Steel and equipment production +18%.'},
 {id:'logistics1',name:'Railway Logistics',branch:'Military',days:45,cost:26,desc:'Supply efficiency and division mobility +15%.'},
 {id:'armor1',name:'Armored Doctrine',branch:'Military',days:60,cost:35,requires:'logistics1',desc:'Armored division combat power +20%.'},
 {id:'air1',name:'Air Superiority',branch:'Military',days:62,cost:34,desc:'Improves military combat performance.'},
 {id:'civil1',name:'National Education Program',branch:'Society',days:36,cost:21,desc:'Improves stability and research efficiency.'},
 {id:'civil2',name:'Public Health Network',branch:'Society',days:50,cost:29,requires:'civil1',desc:'Improves approval and labor productivity.'},
 {id:'energy1',name:'Advanced Energy Grid',branch:'Industry',days:54,cost:31,desc:'Fuel supply efficiency +17%.'},
 {id:'signals1',name:'Secure Communications',branch:'Intelligence',days:46,cost:25,desc:'Counterintelligence capability +10.'},
 {id:'satellite1',name:'Signals Interception',branch:'Intelligence',days:68,cost:43,requires:'signals1',desc:'Foreign intelligence coverage improves.'}
];
const templates={infantry:{name:'Infantry Division',equipment:25,manpower:11,fuel:2,strength:14,speed:5},armor:{name:'Armored Division',equipment:55,manpower:8,fuel:16,strength:31,speed:8,requires:'armor1'},artillery:{name:'Artillery Brigade',equipment:38,manpower:7,fuel:5,strength:20,speed:4},motorized:{name:'Motorized Division',equipment:37,manpower:10,fuel:10,strength:23,speed:7}};
function init050(){
 if(!Array.isArray(g.countries))g.countries=[];
 for(let i=0;i<defs.length;i++){const d=defs[i];if(!g.countries[i])g.countries[i]={leader:d.leader,party:d.party,gdp:d.gdp,army:d.army,approval:d.approval,system:d.system};}
 for(const field of ['relations','intel','embassies','ambassadors','networks','trade','alliance']){
  const defaults={relations:50,intel:0,embassies:false,ambassadors:-1,networks:false,trade:false,alliance:false};
  if(!Array.isArray(g[field]))g[field]=[];while(g[field].length<defs.length)g[field].push(field==='relations'?defs[g[field].length].rel:defaults[field]);
 }
 if(!g.world050){
  const relations=defs.map((a,i)=>defs.map((b,j)=>i===j?100:i===2?g.relations[j]:j===2?g.relations[i]:Math.floor(42+hash(i,j,40)*30+(neighbors(i,j)?-8:0))));
  const nations=defs.map((d,i)=>({ideology:['Conservative','Social democratic','Liberal','National conservative','Authoritarian','Green','Centrist'][i%7],agenda:[4,9,10,11,16].includes(i)?'Territorial revision':objectives[(i*3+2)%objectives.length],stability:Math.round(N(d.approval+12,24,90)),factories:Math.round(3+d.gdp/90),armsFactories:2+Math.floor(d.army/26),technology:1+Math.floor(i%4===0),fuel:35+Math.round(hash(i,1)*90),food:45+Math.round(hash(i,2)*95),steel:35+Math.round(hash(i,3)*85),treasury:Math.round(15+d.gdp*.16),manpower:Math.round(45+d.population*5),warExhaustion:0,lastElection:0}));
  for(const [a,b] of [[4,17],[8,9],[10,11],[5,16]]){relations[a][b]=relations[b][a]=18+Math.round(hash(a,b,77)*10)}
  g.world050={version:1,mode:'Political',focus:null,drawer:true,nations,relations,wars:[],occupation:{},sanctions:[],tradeDeals:[],market:{food:1.8,fuel:3.4,steel:2.6,equipment:4.7},marketTrend:{food:0,fuel:0,steel:0,equipment:0},techKnown:[],research:null,divisions:[],nextDivision:1,industry:{civilian:7,military:4,refinery:2,steelworks:3},production:'equipment',worldTension:21,aiEvents:0,lastSummaryDay:0};
  const first=cities.find(c=>c.id==='aurel')?.province;
  if(first)g.world050.divisions.push({id:g.world050.nextDivision++,template:'infantry',province:first,strength:14,readiness:76,experience:12});
  const second=cities.find(c=>c.id==='ostburg')?.province;
  if(second)g.world050.divisions.push({id:g.world050.nextDivision++,template:'infantry',province:second,strength:14,readiness:72,experience:8});
  g.news.unshift({hour:g.hours,text:'THE LIVING CONTINENT: 20 autonomous countries now pursue their own political and military agendas.',kind:'world'});
 }
 let w=g.world050;w.nations=w.nations||[];
 for(let i=w.nations.length;i<defs.length;i++)w.nations.push({ideology:'Centrist',agenda:'Trade development',stability:61,factories:5,armsFactories:3,technology:1,fuel:60,food:70,steel:60,treasury:30,manpower:100,warExhaustion:0,lastElection:0});
 if(!w.relations||w.relations.length<defs.length){w.relations=defs.map((d,i)=>defs.map((d2,j)=>i===j?100:i===2?g.relations[j]:j===2?g.relations[i]:53));}
 if(!w.industry)w.industry={civilian:7,military:4,refinery:2,steelworks:3};
 if(!w.design)w.design={infantry:6,armor:0,artillery:1,motorized:1};
 if(w.drawer===undefined)w.drawer=true;
 if(!Array.isArray(w.divisions))w.divisions=[];
 if(!w.marketTrend)w.marketTrend={food:0,fuel:0,steel:0,equipment:0};
 if(!w.mode)w.mode='Political';
 if(!Array.isArray(w.techKnown))w.techKnown=[];
 if(!Array.isArray(w.tradeDeals))w.tradeDeals=[];
 if(!Array.isArray(w.sanctions))w.sanctions=[];
 if(!Array.isArray(w.wars))w.wars=[];
 if(!w.occupation)w.occupation={};
 g.version=window.REPUBLIC070?70:50;
}
const world=()=>g.world050;
const controlled=p=>world().occupation[p.id]===undefined?p.country:world().occupation[p.id];
const relation=(i,j)=>i===2?g.relations[j]:j===2?g.relations[i]:world().relations[i]?.[j]??50;
function shiftRelations(i,j,amount){if(i===2){g.relations[j]=N(g.relations[j]+amount);world().relations[i][j]=world().relations[j][i]=g.relations[j]}else if(j===2){g.relations[i]=N(g.relations[i]+amount);world().relations[i][j]=world().relations[j][i]=g.relations[i]}else{world().relations[i][j]=N(relation(i,j)+amount);world().relations[j][i]=N(relation(j,i)+amount)}}
const conflict=(a,b)=>world().wars.find(w=>(w.a===a&&w.b===b)||(w.a===b&&w.b===a));
const activeWars=i=>world().wars.filter(w=>w.a===i||w.b===i);
const pair=(a,b)=>[Math.min(a,b),Math.max(a,b)].join(':');
function startInternationalWar(a,b,reason='border dispute'){
 if(a===b||conflict(a,b)||a<0||b<0)return false;
 let w=world(),frontier=provinces.some(p=>controlled(p)===a&&p.neighbors.some(n=>controlled(provinceById.get(n))===b));
 if(!frontier){log(defs[a].name+' condemns '+defs[b].name+' but lacks a common front for military action.','diplomacy');return false}
 w.wars.push({a,b,start:g.hours,attacks:0,casualties:0,reason,exhaustionA:0,exhaustionB:0});w.worldTension=N(w.worldTension+11);shiftRelations(a,b,-28);
 log('WAR DECLARED: '+defs[a].name+' launches operations against '+defs[b].name+' over a '+reason+'.','critical');
 if(a===2||b===2){speed=0;log('THE NATION IS AT WAR: Frontline supply, industry and territorial defense now determine survival.','critical');if(b===2){g.crisis='invasion050';log('EMERGENCY: Enemy divisions cross the Aure­lian frontier. The general staff requests instructions.','critical')}}
 return true;
}
function endInternationalWar(w,settlement='ceasefire'){
 const worldState=world(),a=w.a,b=w.b;
 worldState.wars=worldState.wars.filter(o=>o!==w);
 let count=0;
 for(const [id,owner] of Object.entries(worldState.occupation)){
  const p=provinceById.get(id);if(p&&(p.country===a||p.country===b)&&(owner===a||owner===b)){delete worldState.occupation[id];count++}
 }
 const peacePenalty=settlement==='armistice'?3:7;
 worldState.worldTension=N(worldState.worldTension-peacePenalty);
 worldState.nations[a].warExhaustion=N(worldState.nations[a].warExhaustion-15);
 worldState.nations[b].warExhaustion=N(worldState.nations[b].warExhaustion-15);
 log('PEACE CONFERENCE: '+defs[a].name+' and '+defs[b].name+' agree to a '+settlement+'. '+count+' occupied provinces revert to pre-war control.','critical');
 if(a===2||b===2)speed=0;
}
function power(i){if(i===2){let ds=world().divisions.reduce((sum,d)=>sum+d.strength*(.5+d.readiness/200),0);let t=world().techKnown.includes('armor1')?1.2:1;return Math.max(20,g.army*.65+ds*.48)*t*(g.resources.fuel>10?.98:.72)}
 const c=g.countries[i],s=world().nations[i];return Math.max(8,c.army*.8+s.armsFactories*2+s.technology*7)*(s.fuel>8?1:.73)*(1-s.warExhaustion/230)}
function combatWeek(w){const ws=world();w.attacks++;let a=w.a,b=w.b;
 const attack=(att,def)=>{
  const fronts=provinces.filter(p=>controlled(p)===def&&p.neighbors.some(id=>controlled(provinceById.get(id))===att));
  if(!fronts.length)return false;
  if(window.REPUBLIC070?.blockAttack(att,def))return false;const p=window.REPUBLIC070?.chooseTarget(att,def,fronts)||fronts[Math.floor(R()*fronts.length)];const terrainMod=p.terrain==='mountain'?.65:p.terrain==='hills'?.81:1;
  let strength=power(att)*terrainMod/(power(def)+power(att)*terrainMod),chance=N(strength*.9+.03,.07,.87);if(window.REPUBLIC070)chance=N(window.REPUBLIC070.battleChance(att,def,p,chance),.025,.95);
  if(att===2){chance*=g.resources.equipment>8?1:.6;chance*=ws.techKnown.includes('logistics1')?1.12:1}
  if(R()<chance){ws.occupation[p.id]=att;window.REPUBLIC070?.capture(att,def,p);const city=cities.find(c=>c.province===p.id);log(defs[att].name+' captures '+(city?city.name:'the '+p.terrain+' province near '+defs[def].name)+'.','military');ws.worldTension=N(ws.worldTension+.5);return true}
  if(R()<.17)log(defs[att].name+' attacks '+defs[def].name+' positions but meets heavy resistance.','military');return false
 };
 let initiative=power(a)/(power(a)+power(b));if(R()<initiative)attack(a,b);else attack(b,a);
 if(R()<.30)attack(R()<initiative?a:b,R()<initiative?b:a);
 const wear=4+R()*3;w.exhaustionA+=wear;w.exhaustionB+=wear;
 ws.nations[a].warExhaustion=N(ws.nations[a].warExhaustion+wear*.65);ws.nations[b].warExhaustion=N(ws.nations[b].warExhaustion+wear*.65);
 ws.nations[a].treasury=Math.max(0,ws.nations[a].treasury-1.6);ws.nations[b].treasury=Math.max(0,ws.nations[b].treasury-1.6);
 if(a===2||b===2){g.treasury=Math.max(0,g.treasury-4);g.resources.fuel=Math.max(0,g.resources.fuel-5);g.resources.equipment=Math.max(0,g.resources.equipment-4);g.stability=N(g.stability-.3)}
 let aLost=provinces.filter(p=>p.country===a&&controlled(p)===b).length,bLost=provinces.filter(p=>p.country===b&&controlled(p)===a).length;
 const aTotal=defs[a].provinceCount,bTotal=defs[b].provinceCount;
 if(aLost>=aTotal*.60||bLost>=bTotal*.60){const winner=aLost>=aTotal*.60?b:a;log('DECISIVE VICTORY: '+defs[winner].name+' forces a negotiated surrender in '+defs[winner===a?b:a].name+'.','critical');endInternationalWar(w,'surrender and demilitarization');shiftRelations(a,b,-7)}
 else if(w.attacks>11&&(w.exhaustionA+w.exhaustionB>115||R()<.10)){endInternationalWar(w,'ceasefire')}
}
function foreignPolitics(i){const c=g.countries[i],s=world().nations[i],p=defs[i];
 let drift=(R()-.55)*3;s.stability=N(s.stability+drift+(c.approval-45)*.014);
 c.approval=N(c.approval+(R()-.51)*2.5-(s.warExhaustion*.018));
 if(s.stability<27&&R()<.11){c.leader=['Nadia Kres','General Viktor Hale','Elena Ardent','Milan Roza','Tomas Veld'][Math.floor(R()*5)];c.system=R()<.55?'Military government':'Provisional council';c.party='National Emergency Coalition';c.approval=N(c.approval+12);s.stability=34+R()*18;world().worldTension=N(world().worldTension+3);log('COUP IN '+p.name.toUpperCase()+': The government collapses and '+c.leader+' takes control.','critical');return}
 if(s.stability<40&&R()<.18){c.party=['Reform Coalition','National Front','Civic Unity','Workers’ Union'][Math.floor(R()*4)];log('Opposition demonstrations spread through '+p.name+'. The cabinet faces a confidence challenge.','politics')}
 if(g.hours/24-s.lastElection>365*4&&R()<.4){s.lastElection=Math.floor(g.hours/24);if(!/one.party|Military|Authoritarian/i.test(c.system)){c.leader=['Lena Hart','Markus Solen','Isabel Ardent','Karel Novak','Alina Rey'][Math.floor(R()*5)];c.party=['Federal Reform','National Alliance','Social Democrats','Conservative Union'][Math.floor(R()*4)];s.stability=N(s.stability+5);log('ELECTIONS IN '+p.name.toUpperCase()+': '+c.party+' forms a government led by '+c.leader+'.','world')}}
}
function foreignEconomy(i){let s=world().nations[i],c=g.countries[i];let prosperity=(s.stability-50)*.00008 + (R()-.51)*.005;c.gdp=Math.max(25,c.gdp*(1+prosperity));s.treasury=Math.max(0,s.treasury+c.gdp*.007-s.factories*.08-s.armsFactories*.19-activeWars(i).length*2);s.fuel=Math.max(0,Math.min(180,s.fuel+2+(hash(i,10)-.4)*3-s.armsFactories*.35));s.food=Math.max(0,Math.min(180,s.food+3+hash(i,12)*2-defs[i].population*.11));s.steel=Math.max(0,Math.min(180,s.steel+2.3+s.factories*.1-s.armsFactories*.24));if(s.food<14){s.stability=N(s.stability-3);c.approval=N(c.approval-3)}if(s.fuel<8)c.gdp*=.996;
 if(world().sanctions.some(k=>k===pair(2,i))){c.gdp*=.996;s.treasury=Math.max(0,s.treasury-1.6)}
 if(s.treasury>15&&R()<.22){s.treasury-=9;s.factories+=1;c.gdp+=1.2;log(politicalCountry(i)+' opens new industrial capacity.','economy')}
 else if(s.treasury>20&&R()<.20){s.treasury-=12;s.armsFactories++;c.army+=2;log(politicalCountry(i)+' expands military procurement.','military')}
 else if(R()<.12){s.technology=Math.min(8,s.technology+1);log(politicalCountry(i)+' announces a technological breakthrough.','world')}
}
const politicalCountry=i=>defs[i].name;
function aiDiplomacy(i){if(i===2)return;const s=world().nations[i];if(R()<.26){let candidates=[];for(let j=0;j<defs.length;j++)if(j!==i&&neighbors(i,j)&&!conflict(i,j))candidates.push(j);if(!candidates.length)return;let j=s.agenda==='Territorial revision'?candidates.sort((a,b)=>relation(i,a)-relation(i,b))[0]:candidates[Math.floor(R()*candidates.length)];let rel=relation(i,j),bad=(s.agenda==='Territorial revision'?24:0)+(rel<32?26:0)+world().worldTension*.12;
  if(bad>27&&s.stability>43&&s.fuel>12&&R()<.15&&world().wars.length<4&&!activeWars(i).length&&!activeWars(j).length){startInternationalWar(i,j,'disputed frontier');return}
  if(rel<45){shiftRelations(i,j,R()>.4?6:-5);log(defs[i].name+' exchanges diplomatic notes with '+defs[j].name+'.','diplomacy')}
  else if(rel>65&&R()<.3){shiftRelations(i,j,2);log(defs[i].name+' and '+defs[j].name+' announce a regional cooperation summit.','diplomacy')}
 }
}
function playerProduction(){const w=world(),ind=w.industry,r=g.resources;let industryFactor=1+(w.techKnown.includes('industrial1')?.12:0)+(w.techKnown.includes('industry2')?.18:0);
 const steelGain=(ind.steelworks*.9)*industryFactor;
 r.steel=N(r.steel+steelGain,0,350);
 const fuelGain=ind.refinery*1.25*(w.techKnown.includes('energy1')?1.17:1);r.fuel=N(r.fuel+fuelGain,0,250);
 let production=ind.military*(w.production==='equipment'?1.5:w.production==='fuel'?1.25:1.2)*industryFactor;
 if(w.production==='equipment'){const possible=Math.min(production,r.steel*.4);r.steel=Math.max(0,r.steel-possible*1.45);r.equipment=N(r.equipment+possible,0,450)}
 if(w.production==='food')r.food=N(r.food+production*1.45,0,250);
 if(w.production==='fuel')r.fuel=N(r.fuel+production,0,250);
 if(w.production==='steel')r.steel=N(r.steel+production,0,350);
 for(const deal of w.tradeDeals){const fee=deal.price*deal.quantity*.3;
  if(deal.type==='import'){if(g.treasury>=fee){g.treasury-=fee;r[deal.resource]=N(r[deal.resource]+deal.quantity,0,500)}else log('Import agreement suspended due to insufficient funds.','economy')}
  else{if(r[deal.resource]>=deal.quantity){r[deal.resource]-=deal.quantity;g.treasury+=fee}else log('Export agreement cannot be fulfilled: insufficient '+deal.resource+'.','economy')}
 }
 const maintenance=w.divisions.length*1.15;
 if(r.fuel<maintenance){w.divisions.forEach(d=>d.readiness=N(d.readiness-3));g.approval=N(g.approval-.5)}else{r.fuel-=maintenance;w.divisions.forEach(d=>d.readiness=N(d.readiness+1))}
 if(r.food<12)g.unrest=N(g.unrest+2);
}
function progressResearch(){const w=world();if(!w.research)return;w.research.left-=7;
 if(w.research.left>0)return;
 const t=technologies.find(t=>t.id===w.research.id);if(!t){w.research=null;return}
 w.techKnown.push(t.id);w.research=null;
 if(t.id==='civil1')g.stability=N(g.stability+6);
 if(t.id==='civil2'){g.approval=N(g.approval+5);g.gdp+=5}
 if(t.id==='signals1')g.security=N(g.security+10);
 if(t.id==='satellite1')g.intel=g.intel.map((v,i)=>i===2?v:N(v+12));
 log('RESEARCH COMPLETED: '+t.name+' is now operational.','critical');
}
function updateMarket(){let w=world();for(let key of Object.keys(w.market)){let delta=(R()-.5)*.24;if(w.wars.length&&key==='fuel')delta+=.06;if(w.wars.length&&key==='equipment')delta+=.05;let before=w.market[key];w.market[key]=N(before*(1+delta),.6,13);w.marketTrend[key]=((w.market[key]/before)-1)*100}if(R()<.16)log('INTERNATIONAL MARKET: Commodity prices fluctuate as trade and production shift.','economy')}
function worldWeek(){if(!world())return;const w=world();for(let i=0;i<defs.length;i++){if(i===2)continue;foreignEconomy(i);foreignPolitics(i);aiDiplomacy(i)}for(const war of [...w.wars])combatWeek(war);playerProduction();progressResearch();if(g.hours%(24*28)===0)updateMarket();w.worldTension=N(w.worldTension-.05);
 window.REPUBLIC070?.week();w.aiEvents++;if(w.aiEvents%4===0)log('CONTINENTAL BRIEFING: '+w.wars.length+' interstate wars active · world tension '+Math.round(w.worldTension)+'%.','world');}
function hexMix(hex,bias){let h=hex.replace('#','');if(h.length!==6)return hex;let rgb=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));return '#'+rgb.map(v=>Math.max(0,Math.min(255,Math.round(v+bias))).toString(16).padStart(2,'0')).join('')}
const modeColors={
 plains:'#75816d',mountain:'#77746b',forest:'#4c6b5b',hills:'#77766a',
 food:'#8c9469',fuel:'#7b726a',steel:'#6f8995',industry:'#947c61'
};
function provinceColor(p){let w=world(),m=w.mode,i=p.country;
 if(m==='Terrain')return modeColors[p.terrain];
 if(m==='Resources')return modeColors[p.resource];
 if(m==='Industry'){let v=p.development;return hexMix('#586b65',(v-45)*1.3)}
 if(m==='Diplomacy'){let rel=relation(2,i);return i===2?'#b4a57c':rel>=72?'#55896c':rel>=48?'#7b816d':rel>=28?'#916f62':'#954c4b'}
 if(m==='Intelligence'){let n=g.intel[i];return i===2?'#b4a57c':n>65?'#82987f':n>25?'#5c797c':'#343f49'}
 if(m==='Military'){if(activeWars(i).length)return'#8f6761';return i===2?'#8a8b67':g.intel[i]>=35?'#697a7a':'#555e66'}
 if(m==='Stability'){let v=i===2?g.stability:w.nations[i].stability;return v>67?'#63836e':v>45?'#87836b':'#9a6762'}
 if(m==='Supply'){let v=p.development;return v>65?'#699084':v>42?'#8f8e71':'#856962'}
 return defs[i].fill
}
function centerLabel(i){const d=defs[i],w=world(),cells=provinces.filter(p=>p.country===i),wars=activeWars(i).length;
 const font=Math.max(11,Math.min(19,12+Math.sqrt(cells.length)*.8-(d.name.length>9?2:0)));
 if((view.w>1000||window.innerWidth<=720&&view.w<580)&&cells.length<8&&i!==selected)return '';
 const subtitle=w.mode==='Diplomacy'?`${Math.round(relation(i,2))} RELATIONS`:w.mode==='Intelligence'?(i===2?'HOME NETWORK':g.intel[i]<40?'CLASSIFIED':Math.round(g.intel[i])+'% COVERAGE'):w.mode==='Stability'?`${Math.round(i===2?g.stability:w.nations[i].stability)}% STABILITY`:wars?'⚔ AT WAR':'';
 return `<g pointer-events="none"><text x="${d.x.toFixed(1)}" y="${(d.y-22).toFixed(1)}" text-anchor="middle" font-size="${font}" font-family="Georgia,serif" font-weight="600" fill="#e9e6d8" letter-spacing="2" stroke="#1c2329" stroke-width="3.4" paint-order="stroke" opacity=".95">${ESC(d.name.toUpperCase())}</text>${subtitle?`<text x="${d.x.toFixed(1)}" y="${(d.y-6).toFixed(1)}" text-anchor="middle" font-size="10" font-family="system-ui" fill="${wars?'#ffd3bf':'#eee5cf'}" stroke="#202428" stroke-width="2.5" paint-order="stroke">${ESC(subtitle)}</text>`:''}</g>`
}
function borderEdges(p){let out='';const cs=p.corners;for(const [direction,path] of [
 ['right',`M${xy(cs[2])}L${xy(cs[3])}L${xy(cs[4])}`],
 ['bottom',`M${xy(cs[4])}L${xy(cs[5])}L${xy(cs[6])}`],
 ['left',`M${xy(cs[6])}L${xy(cs[7])}L${xy(cs[0])}`],
 ['top',`M${xy(cs[0])}L${xy(cs[1])}L${xy(cs[2])}`]
 ]){let next=direction==='right'?cellGrid.get(`${p.r},${p.c+1}`):direction==='bottom'?cellGrid.get(`${p.r+1},${p.c}`):direction==='left'?cellGrid.get(`${p.r},${p.c-1}`):cellGrid.get(`${p.r-1},${p.c}`);if(next?.country===p.country)continue;if(!next){out+='<path d="'+path+'" fill="none" stroke="#88a6a2" stroke-width="2" opacity=".38"/><path d="'+path+'" fill="none" stroke="#263b39" stroke-width="1.5"/>';continue}let stroke=(p.country===selected||next?.country===selected)?'#ead4a6':'#252b2b';let width=(p.country===selected||next?.country===selected)?'1.6':'.8';out+=`<path d="${path}" fill="none" stroke="${stroke}" stroke-width="${width}" opacity=".98"/>`}
 return out
}

// Deterministic cartographic layers, cached by zoom band and map mode.
const atlasCache070=new Map();
function atlas070(ps,cs,v,mode){
 const band=v.w<550?2:v.w<900?1:0,key=band;
 if(atlasCache070.has(key))return atlasCache070.get(key);
 const rnd=(n,k)=>{let x=Math.sin(n*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
 const by=new Map(ps.map(p=>[p.id,p]));
 const path=(d,stroke,width,extra='')=>'<path d="'+d+'" fill="none" stroke="'+stroke+'" stroke-width="'+width+'" '+extra+'/>';
 let out='<g pointer-events="none">';
 // Route between cities using connected land provinces, avoiding mountain passes when possible.
 function route(a,b){let start=by.get(a.province),goal=by.get(b.province);if(!start||!goal)return [];let open=[start.id],dist=new Map([[start.id,0]]),prev=new Map();while(open.length){open.sort((u,v)=>dist.get(u)-dist.get(v));let id=open.shift();if(id===goal.id){let arr=[goal];while(prev.has(id)){id=prev.get(id);arr.unshift(by.get(id))}return arr}let p=by.get(id);for(let n of p.neighbors){let q=by.get(n);if(!q)continue;let d=dist.get(id)+Math.hypot(p.x-q.x,p.y-q.y)*(q.terrain==='mountain'?2.8:q.terrain==='forest'?1.25:1);if(d<(dist.get(n)??Infinity)){dist.set(n,d);prev.set(n,id);if(!open.includes(n))open.push(n)}}}return []}
 // Rivers follow connected land cells from high ground toward the coast.
 const coast=p=>p.neighbors.length<4;
 const usedRiver=new Set();
 const sources=ps.filter(p=>p.terrain==='mountain').sort((a,b)=>a.x-b.x);
 for(let i=0;i<sources.length;i+=Math.max(1,Math.floor(sources.length/9))){
 let p=sources[i];if(usedRiver.has(p.id))continue;
 let targets=ps.filter(q=>coast(q)&&Math.hypot(q.x-p.x,q.y-p.y)>65).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
 if(!targets.length)continue;
 let pts=route({province:p.id},{province:targets[0].id});if(pts.length<4)continue;
 let d='M'+p.x+' '+p.y;
 for(let j=1;j<pts.length;j++){let a=pts[j-1],b=pts[j],dx=b.x-a.x,dy=b.y-a.y;d+=' C'+(a.x+dx*.33-dy*.18)+' '+(a.y+dy*.33+dx*.18)+' '+(a.x+dx*.66+dy*.18)+' '+(a.y+dy*.66-dx*.18)+' '+b.x+' '+b.y;usedRiver.add(b.id)}
 out+=path(d,'#233e48',3.6,'opacity=".85"');out+=path(d,'#80b3c1',1.8,'opacity=".9"');
 }
 let links=new Map();for(let i=0;i<cs.length;i++){let a=cs[i];let near=cs.map((b,j)=>({b,j,d:Math.hypot(a.x-b.x,a.y-b.y)})).filter(q=>q.j!==i).sort((a,b)=>a.d-b.d).slice(0,3);for(let q of near){let k=[i,q.j].sort((a,b)=>a-b).join(':');if(!links.has(k))links.set(k,{a,b:q.b,rail:q===near[0]||a.name===defs[a.country].capital&&q.b.name===defs[q.b.country].capital})}}
 for(let {a,b,rail} of links.values()){let pts=route(a,b);if(pts.length<2)continue;let d='M'+pts[0].x+' '+pts[0].y;for(let j=1;j<pts.length;j++){let p=pts[j-1],q=pts[j];d+=' Q'+((p.x+q.x)/2+3)+' '+((p.y+q.y)/2-3)+' '+q.x+' '+q.y}out+=path(d,'#252b28',rail?3.5:2.5,'opacity=".8"');out+=path(d,rail?'#bdb7a1':'#d0b886',rail?1.8:1.15,'opacity=".8"');if(rail)out+=path(d,'#32332f',1.8,'stroke-dasharray="1 4" opacity=".95"')}
 if(band){for(let i=0;i<ps.length;i++){let p=ps[i];if(p.terrain==='mountain'||p.development<45)continue;let q=p.neighbors.map(n=>by.get(n)).filter(Boolean).find(q=>q.country===p.country&&q.development>50&&q.id>p.id);if(q)out+=path('M'+p.x+' '+p.y+'Q'+((p.x+q.x)/2+2)+' '+((p.y+q.y)/2-2)+' '+q.x+' '+q.y,'#b7a481',.7,'opacity=".55"')}}
 for(let i=0;i<cs.length;i++){let c=cs[i],x=c.x,y=c.y;for(let j=0;j<(band?15:7);j++){let xx=x+(rnd(i,j+1)-.5)*23,yy=y+(rnd(i,j+22)-.5)*19;out+='<rect x="'+xx+'" y="'+yy+'" width="'+(2+rnd(i,j+44)*4)+'" height="'+(2+rnd(i,j+66)*3)+'" fill="#c7bca2" stroke="#42413b" stroke-width=".55" opacity=".85"/>'}let p=by.get(c.province);if(p&&p.neighbors.length<4)out+=path('M'+(x+6)+' '+(y+6)+'v9m-4-4q4 6 8 0','#b9d1d1',1.5)}
 out+='</g>';atlasCache070.set(key,out);return out;
}


let terrainRaster080=null;
function terrain080(ps){
 if(terrainRaster080)return terrainRaster080;
 const W=1200,H=720,S=2,canvas=document.createElement('canvas');
 canvas.width=W*S;canvas.height=H*S;
 const ctx=canvas.getContext('2d');if(!ctx)return '';
 const mask=document.createElement('canvas');mask.width=W;mask.height=H;
 const mc=mask.getContext('2d');mc.fillStyle='#fff';
 for(const p of ps)mc.fill(new Path2D(p.path));
 const land=mc.getImageData(0,0,W,H).data;
 const grid=4,gw=W/grid+1,gh=H/grid+1;
 const elev=new Float32Array(gw*gh),wood=new Float32Array(gw*gh);
 const hash=(x,y)=>{let n=Math.sin(x*127.1+y*311.7+31.7)*43758.5453;return n-Math.floor(n)};
 const mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
 function noise(x,y){let i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)}
 for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){
 let x=i*grid,y=j*grid,weight=0,h=0,f=0;
 for(const p of ps){let d=(p.x-x)**2+(p.y-y)**2;if(d>12000)continue;let w=Math.exp(-d/2100);weight+=w;h+=w*(p.terrain==='mountain'?1:p.terrain==='hills'?.48:.08);f+=w*(p.terrain==='forest'?1:.12)}
 let n=noise(x/54,y/54),ridge=1-Math.abs(2*noise(x/17+n*2,y/24)-1);
 elev[j*gw+i]=(h/(weight||1))*(.48+.38*ridge+.25*n)+.12*noise(x/85,y/85);
 wood[j*gw+i]=f/(weight||1);
 }
 function sample(arr,x,y){x=Math.max(0,Math.min(gw-1.001,x/grid));y=Math.max(0,Math.min(gh-1.001,y/grid));let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;return mix(mix(arr[j*gw+i],arr[j*gw+i+1],u),mix(arr[(j+1)*gw+i],arr[(j+1)*gw+i+1],u),v)}
 function height(x,y){let h=sample(elev,x,y);return h+(noise(x/7,y/7)-.5)*(.035+h*.12)+(noise(x/2.5,y/2.5)-.5)*h*.035}
 const im=ctx.createImageData(W*S,H*S),d=im.data;
 for(let j=0;j<H*S;j++)for(let i=0;i<W*S;i++){
 let x=i/S,y=j/S,k=(j*W*S+i)*4,alpha=land[(Math.floor(y)*W+Math.floor(x))*4+3];if(!alpha)continue;
 let h=height(x,y),f=sample(wood,x,y),n=noise(x/12,y/12),grain=hash(i,j)-.5;
 let forest=Math.max(0,Math.min(1,(f+n*.55-.42)*2.5))*(1-Math.min(1,h));
 let rock=Math.max(0,Math.min(1,(h-.32)*2.2)),snow=Math.max(0,Math.min(1,(h-.79)*7));
 let shade=Math.max(.56,Math.min(1.38,1+(height(x+1.5,y+1.5)-height(x-1.5,y-1.5))*5));
 let colors=[mix(133,48,forest),mix(143,80,forest),mix(94,57,forest)];
 for(let c=0;c<3;c++){let base=mix(colors[c],[143,137,119][c],rock);base=mix(base,[222,226,218][c],snow);d[k+c]=Math.max(0,Math.min(255,base*shade+grain*12+(n-.5)*12))}
 d[k+3]=alpha;
 }
 ctx.putImageData(im,0,0);terrainRaster080=canvas.toDataURL('image/png');return terrainRaster080;
}

function defaultView080(){
 if(window.innerWidth<=720){const r=$('world').getBoundingClientRect();const width=Math.max(300,Math.min(570,720*r.width/Math.max(1,r.height)));return{x:Math.max(0,(1200-width)/2),y:0,w:width,h:720}}
 return{x:0,y:0,w:1200,h:720}
}
function renderMap050(){const w=world();let svg=$('world');if(!svg||!w)return;
 let content=`<defs>
 <linearGradient id="sea050" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#27465a"/><stop offset=".52" stop-color="#203c47"/><stop offset="1" stop-color="#31464c"/></linearGradient>
 <pattern id="seawaves050" width="44" height="32" patternUnits="userSpaceOnUse"><path d="M0 16 Q11 9 22 16T44 16" fill="none" stroke="#9ab3a4" stroke-width=".65" opacity=".17"/></pattern>
 <pattern id="landscratch050" width="22" height="18" patternUnits="userSpaceOnUse"><path d="M4 13l9-8m-3 10 8-7" stroke="#17251f" stroke-width=".55" opacity=".3"/></pattern>
 <pattern id="occupied050" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="9" height="9" fill="transparent"/><path d="M0 0V9" stroke="#f8b1a0" stroke-width="4" opacity=".55"/></pattern>
 <filter id="relief050"><feTurbulence type="fractalNoise" baseFrequency="0.038" numOctaves="3" seed="5"/></filter>
 <filter id="shadow050"><feGaussianBlur stdDeviation="3"/></filter>
 </defs>
 <rect width="1200" height="720" fill="url(#sea050)"/>
 <g pointer-events="none" opacity=".2">${Array.from({length:14},(_,j)=>{let y=27+j*57;return `<path d="M0 ${y}Q300 ${y+21} 600 ${y}T1200 ${y}" fill="none" stroke="#8aadae" stroke-width=".7"/>`}).join('')}</g>
 <text x="38" y="300" transform="rotate(-90 38 300)" fill="#a1b4b1" font="italic 21px Georgia" letter-spacing="8" opacity=".44" pointer-events="none">WESTERN SEA</text>
 <text x="1174" y="320" transform="rotate(90 1174 320)" fill="#a1b4b1" font="italic 19px Georgia" letter-spacing="8" opacity=".44" pointer-events="none">EASTERN SEA</text>
 <image href="${window.REPUBLIC_ATLAS080.texture(provinces,cities,defs)}" width="1200" height="720" pointer-events="none"/><g id="provinces050">`;
 for(const p of provinces){const isFocus=w.focus===p.id;const owned=controlled(p);content+=`<path class="province" data-province="${p.id}" tabindex="0" role="button" aria-label="${ESC(defs[p.country].name)} ${ESC(p.terrain)} province" d="${p.path}" fill="${provinceColor(p)}" fill-opacity="${w.mode==='Terrain'?0:w.mode==='Political'?.13:.45}" stroke="${isFocus?'#f7d8a2':'#243330'}" stroke-width="${isFocus?2:view.w<590?.38:0}" ${isFocus?'filter="url(#shadow050)"':''}/>`;if(owned!==p.country)content+=`<path d="${p.path}" fill="url(#occupied050)" pointer-events="none"/>`;if(g.war?.rebelCities?.some(id=>cities.some(c=>c.id===id&&c.province===p.id)))content+=`<path d="${p.path}" fill="#be5d55" fill-opacity=".65" stroke="#f0aa89" stroke-width="3" pointer-events="none"/>`;}
 content+=`</g><g pointer-events="none">`;
 content+=window.REPUBLIC_CARTOGRAPHY082.layer(provinces,cities,view,defs);
 content+=window.REPUBLIC_ATLAS080.details(provinces,cities,view,defs);
 for(const p of provinces){content+=borderEdges(p)}
 content+='</g>';
 for(let i=0;i<defs.length;i++)content+=centerLabel(i);
 // City interaction remains on top of the provinces, so capitals are always discoverable.
 for(const c of cities){let capital=c.name===defs[c.country].capital,focus=w.focus===c.province;
  if(!capital&&view.w>740)continue;
  if(/industrial district/i.test(c.name)&&view.w>285)continue;
  if(!capital&&view.w>460&&c.country!==selected)continue;
  content+=`<g data-city="${c.id}" role="button" tabindex="0" style="cursor:pointer"><circle cx="${c.x}" cy="${c.y}" r="${capital?11:7}" fill="transparent"/><circle cx="${c.x}" cy="${c.y}" r="${capital?5:3.3}" fill="${g.war?.rebelCities?.includes(c.id)?'#e97f72':focus?'#fff3c9':'#f0d7a4'}" stroke="#1f2c2d" stroke-width="2"/>${capital?`<path d="M${c.x} ${c.y-12}l3 7 8 1 -6 5 2 8 -7-4 -7 4 2-8 -6-5 8-1Z" fill="#e7ca8f" stroke="#252b2c" stroke-width="1"/>`:''}<text x="${c.x+10}" y="${c.y+14}" font-size="${capital?12:10}" fill="#f2e7ca" font-weight="${capital?700:400}" paint-order="stroke" stroke="#18252b" stroke-width="3">${ESC(c.name)}</text></g>`;
 }
 // Strategic unit counters and visible fronts. Foreign strength remains concealed without espionage.
 if(w.mode==='Military'||w.wars.length){for(const d of w.divisions){const p=provinceById.get(d.province);if(!p)continue;content+=`<g pointer-events="none" transform="translate(${p.x-21} ${p.y-36})"><rect width="43" height="22" rx="2" fill="#35564a" stroke="#e9d8b7" stroke-width="1.2"/><path d="M4 4l9 13M13 4L4 17" stroke="#e8dcc5" stroke-width="1.3"/><text x="31" y="15" text-anchor="middle" font-size="12" font-weight="700" fill="#fff2cd">${Math.round(d.strength)}</text></g>`}}
 if(w.wars.length){for(const war of w.wars){const fronts=provinces.filter(p=>[war.a,war.b].includes(controlled(p))&&p.neighbors.some(id=>{let q=provinceById.get(id);return q&&[war.a,war.b].includes(controlled(q))&&controlled(q)!==controlled(p)}));for(const p of fronts.slice(0,70)){content+=`<circle cx="${p.x}" cy="${p.y}" r="12" fill="#ce7764" fill-opacity=".19" stroke="#fa9e85" stroke-width="1" stroke-dasharray="4 3" pointer-events="none"/>`}}}
 content+=`<g pointer-events="none" transform="translate(930 650)"><rect width="245" height="48" rx="3" fill="#172b30" opacity=".88"/><path d="M12 14h30" stroke="#d0b886" stroke-width="2"/><text x="49" y="18" fill="#e2d4b8" font-size="10">Road</text><path d="M112 14h30" stroke="#bdb7a1" stroke-width="3"/><path d="M112 14h30" stroke="#32332f" stroke-width="2" stroke-dasharray="1 4"/><text x="149" y="18" fill="#e2d4b8" font-size="10">Railway</text><path d="M12 34h30" stroke="#80b3c1" stroke-width="2"/><text x="49" y="38" fill="#e2d4b8" font-size="10">River</text><path d="M112 39l15-14 15 14Z" fill="#a5ad99"/><text x="149" y="38" fill="#e2d4b8" font-size="10">Highlands</text></g>`;
 content+=`<g pointer-events="none"><path d="M35 678l0-41m-6 7 6-14 6 14" stroke="#e2d4b8" stroke-width="2" fill="none"/><text x="35" y="627" text-anchor="middle" fill="#eddec4" font="14px Georgia">N</text><text x="53" y="701" fill="#aabeb8" font="10px Georgia" letter-spacing="3">CONTINENTAL THEATER</text></g>`;
 content+=window.REPUBLIC070?.mapOverlay()||'';svg.innerHTML=content;svg.setAttribute('viewBox',`${view.x} ${view.y} ${view.w} ${view.h}`);
 $('maplabel').textContent=w.mode.toUpperCase()+' MAP';$('mapdetail').textContent=`${defs[selected].name} · ${provinces.length} provinces · ${defs.length} sovereign states`;
 $('maptoolbar').innerHTML=['Political','Terrain','Resources','Industry','Diplomacy','Military','Stability','Intelligence','Supply'].map(m=>`<button data-act="map:${m}" class="${w.mode===m?'active':''}" title="${m} overlay">${m}</button>`).join('')+`<button data-act="zoom:in" title="Zoom map in">＋</button><button data-act="zoom:out" title="Zoom map out">−</button><button data-act="zoom:reset">⟳</button>`;
 drawMiniMap();drawMapHUD();
}
function drawMiniMap(){const el=$('miniworld');if(!el)return;let s=`<svg viewBox="0 0 1200 720" aria-hidden="true"><rect width="1200" height="720" fill="#263a45"/>`;
 for(const p of provinces)s+=`<path d="${p.path}" fill="${defs[p.country].fill}" stroke="#1d2c2f" stroke-width="1"/>`;
 s+=`<rect x="${view.x}" y="${view.y}" width="${view.w}" height="${view.h}" fill="none" stroke="#e4c78c" stroke-width="12"/></svg>`;el.innerHTML=s}
function drawMapHUD(){const w=world();let atWar=activeWars(2),choice=defs[selected];
 $('statebrief').innerHTML=`<div class="eyebrow">${selected===2?'YOUR COUNTRY':'SELECTED NATION'}</div><div class="brief-title">${ESC(choice.name)}${selected===2?' ★':''}</div><div class="brief-value">${selected===2?'Stability <span>'+Math.round(g.stability)+'%</span> · Approval <span>'+Math.round(g.approval)+'%</span>':'Relations <span>'+Math.round(relation(2,selected))+'</span> · '+ESC(g.countries[selected].system)}</div><div class="brief-value">${selected===2?('Treasury <span>'+money(g.treasury)+'</span> · Divisions <span>'+w.divisions.length+'</span>'):'Capital <span>'+ESC(choice.capital)+'</span>'}</div>`;
 let focus=provinceById.get(w.focus);const fe=$('province-focus');if(focus){const owner=controlled(focus),capital=cities.find(c=>c.province===focus.id);fe.classList.add('visible');fe.innerHTML=`<div class="eyebrow">${ESC(defs[focus.country].name)} · PROVINCE #${focus.id.slice(1)}</div><div class="brief-title">${ESC(capital?.name||focus.terrain.toUpperCase()+' DISTRICT')}</div><div class="brief-value">Terrain: <b>${ESC(focus.terrain)}</b> · ${ESC(focus.resource)}</div><div class="brief-value">Development ${focus.development} · Controller: ${ESC(defs[owner].name)}</div>`}else{fe.classList.remove('visible');fe.innerHTML=''}
 let chips=[];if(atWar.length)chips.push(`<div class="alert-chip danger">⚔ ${atWar.length} ACTIVE WAR${atWar.length>1?'S':''}</div>`);if(g.war)chips.push('<div class="alert-chip danger">⚠ DOMESTIC CIVIL WAR</div>');if(w.wars.length)chips.push(`<div class="alert-chip danger">⚑ ${w.wars.length} CONTINENTAL CONFLICT${w.wars.length>1?'S':''}</div>`);if(g.unrest>45)chips.push(`<div class="alert-chip">⚖ NATIONAL UNREST ${Math.round(g.unrest)}%</div>`);chips.push(`<div class="alert-chip">🌐 WORLD TENSION ${Math.round(w.worldTension)}%</div>`);$('world-alerts').innerHTML=chips.slice(0,4).join('');
 $('drawer-toggle').textContent=w.drawer?'✕':'☰';$('drawer-toggle').setAttribute('aria-label',w.drawer?'Hide detail panel':'Show detail panel');$('workspace').classList.toggle('drawer-closed',!w.drawer);window.REPUBLIC070?.hud()
}
function overview050(){const w=world(),d=defs[selected],c=g.countries[selected],home=selected===2,wartime=activeWars(selected);
 let s=`<div class="eyebrow">${home?'NATIONAL COMMAND · PLAYER':'FOREIGN AFFAIRS · COUNTRY DOSSIER'}</div><h2>${flag(selected)} ${ESC(d.name)}</h2>`;
 s+=`<div class="microline">${ESC(c.system)} · ${ESC(d.capital)} · ${d.population.toFixed(1)}M population</div>`;
 s+=`<div class="kpi-grid"><div><small>ECONOMIC OUTPUT</small><b>${money(home?g.gdp:c.gdp)}</b></div><div><small>${home?'STABILITY':'RELATIONS'}</small><b>${Math.round(home?g.stability:g.relations[selected])}%</b></div><div><small>${home?'GOVERNMENT SUPPORT':'GOVERNMENT APPROVAL'}</small><b>${Math.round(home?g.approval:c.approval)}%</b></div><div><small>${home?'DIVISIONS':'MILITARY ESTIMATE'}</small><b>${home?w.divisions.length:g.intel[selected]>=50?Math.round(c.army):'CLASSIFIED'}</b></div></div>`;
 if(wartime.length)s+=`<div class="war-status">⚔ ACTIVE WAR · ${wartime.map(v=>defs[v.a===selected?v.b:v.a].name).join(', ')}</div>`;
 if(home){s+=`<div class="dossier-panel"><div class="eyebrow">IMMEDIATE STATE PRIORITIES</div>${row('Treasury',money(g.treasury))}${row('Inflation',nfmt(g.inflation,1)+'%')}${row('Political unrest',Math.round(g.unrest)+'%')}${row('Fuel / equipment',nfmt(g.resources.fuel)+' / '+nfmt(g.resources.equipment))}${row('Active international wars',activeWars(2).length)}</div><div class="actions">${bt('General Staff','tab:Military')}${bt('Production & trade','tab:Trade')}${bt('Political factions','tab:Politics')}${bt('Research','tab:Technology')}</div>`}
 else{s+=`<div class="dossier-panel">${row('Head of government',ESC(c.leader))}${row('Ruling coalition',ESC(c.party))}${row('Capital',ESC(d.capital))}${row('Military status',g.intel[selected]>=55?`Est. ${Math.round(c.army*.88)}–${Math.round(c.army*1.12)}`:'<span class="red">CLASSIFIED</span>')}${row('Strategic objective',ESC(w.nations[selected].agenda))}${row('Status',wartime.length?'AT WAR':'At peace')}</div><div class="actions">${bt('Diplomacy','tab:Diplomacy')}${bt('Intelligence','tab:Intelligence')}${bt('Military','tab:Military')}</div>`}
 return s
}
function tradePanel(){const w=world();let s=`<div class="eyebrow">GLOBAL COMMODITY EXCHANGE</div><h2>Trade & industry</h2><p class="tabinfo">Prices move with global warfare and production. Orders affect actual reserves and treasury.</p><div class="kpi-grid"><div><small>WORLD TENSION</small><b>${Math.round(w.worldTension)}%</b></div><div><small>TRADE CONTRACTS</small><b>${w.tradeDeals.length}</b></div><div><small>CIVILIAN FACTORIES</small><b>${w.industry.civilian}</b></div><div><small>ARMS FACTORIES</small><b>${w.industry.military}</b></div></div>`;
 for(const name of ['food','fuel','steel','equipment']){let p=w.market[name],quantity=name==='equipment'?8:12,cost=p*quantity*.25;
 s+=`<div class="world-card"><strong>${name.toUpperCase()}</strong><small>World spot price: $${nfmt(p,2)}B / 4 units · 4-week trend ${w.marketTrend[name]>=0?'+':''}${nfmt(w.marketTrend[name],1)}%</small>${row('National reserves',nfmt(g.resources[name],1))}<div class="actions">${bt('Buy '+quantity+' · $'+nfmt(cost,1)+'B','market:buy:'+name,g.treasury<cost)}${bt('Sell '+quantity+' · $'+nfmt(cost*.84,1)+'B','market:sell:'+name,g.resources[name]<quantity)}</div></div>`;
 }
 s+=`<h3>Industrial allocation</h3>${row('Civilian industry',w.industry.civilian+' complexes')}${row('Military industry',w.industry.military+' plants')}${row('Fuel refineries',w.industry.refinery+' facilities')}${row('Steel mills',w.industry.steelworks+' foundries')}<div class="actions">${bt('Civilian complex · $26B','factory:civilian',g.treasury<26)}${bt('Arms factory · $30B','factory:military',g.treasury<30)}${bt('Refinery · $24B','factory:refinery',g.treasury<24)}${bt('Steelworks · $22B','factory:steelworks',g.treasury<22)}</div>`;
 s+=`<h3>Production directive</h3>${row('Current priority',w.production.toUpperCase())}<div class="actions">${['equipment','fuel','steel','food'].map(res=>bt(res.charAt(0).toUpperCase()+res.slice(1),'production:'+res,false,`class="${w.production===res?'active':''}"`)).join('')}</div>`;
 s+=`<h3>Recurring trade agreements</h3>`;
 for(const t of w.tradeDeals)s+=`<div class="world-card">${row(t.type+' '+t.resource,t.quantity+' / week')}${row('Weekly value','$'+nfmt(t.price*t.quantity*.3,1)+'B')}${bt('Cancel agreement','contract:cancel:'+t.id)}</div>`;
 s+=`<div class="actions">${bt('Import fuel weekly','contract:add:import:fuel',w.tradeDeals.length>=8)}${bt('Import food weekly','contract:add:import:food',w.tradeDeals.length>=8)}${bt('Export steel weekly','contract:add:export:steel',w.tradeDeals.length>=8)}${bt('Export equipment weekly','contract:add:export:equipment',w.tradeDeals.length>=8)}</div>`;
 return s
}
function technologyPanel(){const w=world();let s=`<div class="eyebrow">NATIONAL RESEARCH DIRECTORATE</div><h2>Technology tree</h2><p class="tabinfo">Research affects production, national policy, intelligence and combat. One project can run at a time.</p>`;
 if(w.research){const t=technologies.find(q=>q.id===w.research.id);s+=`<div class="war-status"><b>ACTIVE RESEARCH · ${ESC(t?.name||'Unknown')}</b>${row('Days remaining',Math.max(0,Math.ceil(w.research.left)))}${meter('Progress',N(100*(1-w.research.left/(t?.days||1))))}</div>`}
 for(const branch of ['Industry','Military','Society','Intelligence']){s+=`<h3>${branch}</h3>`;
 for(const tech of technologies.filter(t=>t.branch===branch)){const known=w.techKnown.includes(tech.id),ready=!tech.requires||w.techKnown.includes(tech.requires);s+=`<div class="tech-project ${known?'researched':''}"><strong>${known?'✓ ':''}${ESC(tech.name)}</strong><small>${ESC(tech.desc)}</small><div class="microline">${tech.days} days · $${tech.cost}B ${tech.requires?'· Requires '+ESC(technologies.find(t=>t.id===tech.requires)?.name):''}</div>${!known?bt('Begin research','research:'+tech.id,!ready||!!w.research||g.treasury<tech.cost||!isInPower()):'<div class="small green">RESEARCHED</div>'}</div>`;
 }}return s
}
function worldPanel(){const w=world();let s=`<div class="eyebrow">INTERNATIONAL OBSERVATORY</div><h2>Continental situation</h2><div class="kpi-grid"><div><small>SOVEREIGN STATES</small><b>${defs.length}</b></div><div><small>PROVINCES</small><b>${provinces.length}</b></div><div><small>WORLD TENSION</small><b>${Math.round(w.worldTension)}%</b></div><div><small>ACTIVE WARS</small><b>${w.wars.length}</b></div></div>`;
 if(w.wars.length){s+='<h3>Active theaters of war</h3>';for(const war of w.wars){const occupied=provinces.filter(p=>[war.a,war.b].includes(p.country)&&controlled(p)!==p.country).length;s+=`<div class="world-card"><strong>⚔ ${ESC(defs[war.a].name)} — ${ESC(defs[war.b].name)}</strong><small>${Math.round((g.hours-war.start)/24)} days · ${occupied} occupied provinces</small>${row('Force balance',Math.round(power(war.a))+' : '+Math.round(power(war.b)))}${(war.a===2||war.b===2)?bt('Open military operations','tab:Military'):''}</div>`}}
 else s+='<p class="small">No international wars currently underway. Border disputes can escalate independently of the player.</p>';
 s+='<h3>Sovereign nations</h3>';
 for(const [i,d] of defs.entries()){const c=g.countries[i],n=w.nations[i];s+=`<button class="world-card" style="display:block;width:100%;text-align:left;color:inherit" data-act="country:${i}"><strong>${flag(i)} ${ESC(d.name)}</strong><small>${ESC(c.system)} · ${d.population.toFixed(1)}M citizens</small><div class="microline">GDP ${money(i===2?g.gdp:c.gdp)} · Stability ${Math.round(i===2?g.stability:n.stability)}% · ${ESC(n.agenda)}</div></button>`}
 return s
}
function designStats(){const d=world().design||{infantry:6,armor:0,artillery:1,motorized:1};const stats={equipment:0,manpower:0,fuel:0,strength:0,speed:5};for(const [kind,count] of Object.entries(d)){const t=templates[kind];if(!t)continue;const k=kind==='infantry'?0.45:kind==='armor'?.42:.42;for(const f of ['equipment','manpower','fuel','strength'])stats[f]+=t[f]*k*count;if(count&&t.speed<stats.speed)stats.speed=t.speed}for(const f of ['equipment','manpower','fuel','strength'])stats[f]=Math.round(stats[f]);return stats}
function military050(){let w=world(),s=`<div class="eyebrow">MINISTRY OF DEFENSE · GENERAL STAFF</div><h2>Military operations</h2><div class="kpi-grid"><div><small>ACTIVE DIVISIONS</small><b>${w.divisions.length}</b></div><div><small>COMBAT POTENTIAL</small><b>${Math.round(power(2))}</b></div><div><small>EQUIPMENT</small><b>${Math.round(g.resources.equipment)}</b></div><div><small>FUEL RESERVES</small><b>${Math.round(g.resources.fuel)}</b></div></div>`;
 let wars=activeWars(2);if(wars.length)for(const war of wars){let foe=war.a===2?war.b:war.a;s+=`<div class="war-status">⚔ WAR WITH ${ESC(defs[foe].name.toUpperCase())}${row('Our combat strength',Math.round(power(2)))}${row('Occupied territory',provinces.filter(p=>p.country===foe&&controlled(p)===2).length+' provinces')}<div class="actions">${bt('Offer armistice · $8B','war050:peace:'+foe,g.treasury<8)}${bt('Strategic offensive · $14B','war050:offensive:'+foe,g.treasury<14||g.resources.equipment<10)}</div></div>`}
 s+=`<h3>Division designer</h3><div class="dossier-panel"><p class="tabinfo">Build a custom field division from infantry, armor, artillery and motorized battalions.</p>`;
 for(const kind of Object.keys(templates)){let count=w.design?.[kind]??(kind==='infantry'?4:1);s+=`<div class="row"><span>${ESC(templates[kind].name)}</span><span>${bt('−','design:'+kind+':-1',count<=0)} <strong>${count}</strong> ${bt('+','design:'+kind+':1',count>=9||Object.values(w.design||{}).reduce((a,b)=>a+b,0)>=15||(kind==='armor'&&!w.techKnown.includes('armor1')))}</span></div>`}
 const stats=designStats();s+=`${row('Power / speed',stats.strength+' / '+stats.speed)}${row('Equipment / manpower',stats.equipment+' / '+stats.manpower+'k')}${row('Fuel commitment',stats.fuel)}${bt('Train division · $18B','division:build',!isInPower()||g.treasury<18||g.resources.equipment<stats.equipment||g.resources.manpower<stats.manpower||g.resources.fuel<stats.fuel)}</div>`;
 s+='<h3>Army group deployments</h3>';
 for(const d of w.divisions){const p=provinceById.get(d.province),city=cities.find(c=>c.province===d.province);s+=`<div class="world-card"><strong>${w.selectedDivision===d.id?'◆ ':'◇ '}Division ${d.id} · ${ESC(d.title||'Field Division')}</strong><small>${ESC(city?.name||defs[p?.country||2].name+' sector')} · ${Math.round(d.readiness)}% readiness</small>${row('Combat power',Math.round(d.strength))}${bt('Select formation','division:select:'+d.id,false,`class="${w.selectedDivision===d.id?'active':''}"`)}</div>`}
 const p=provinceById.get(w.focus);if(p&&w.selectedDivision){let owner=controlled(p);s+=`<div class="dossier-panel"><h3>Province orders</h3>${row('Target',ESC(cities.find(c=>c.province===p.id)?.name||defs[p.country].name+' sector'))}${row('Controlling state',ESC(defs[owner].name))}<div class="actions">${owner===2?bt('Move formation here','division:move:'+p.id):activeWars(2).some(z=>z.a===owner||z.b===owner)?bt('Attack province · $5B','division:attack:'+p.id,g.treasury<5):'<span class="small">You cannot attack a neutral state without declaring war.</span>'}</div></div>`}
 s+=`<div class="small">Select a division, then select a province on the map to move or attack. Infantry movement requires contiguous friendly territory.</div>`;
 return s
}
function diplomacy050(){let p=core.panel(),w=world();if(selected===2)return p+`<h3>Continental diplomacy</h3><p class="small">Select a foreign country on the map to consider sanctions or a declaration of war.</p>`;
 const foe=selected,atWar=!!conflict(2,foe),rel=g.relations[foe],sanction=w.sanctions.some(pairKey=>pairKey===pair(2,foe));
 return p+`<div class="dossier-panel"><h3>Strategic measures</h3>${row('World tension',Math.round(w.worldTension)+'%')}${row('Government stance',ESC(w.nations[foe].agenda))}${row('Shared land frontier',neighbors(2,foe)?'Yes':'No')}${row('International conflict',atWar?'WAR':'At peace')}<div class="actions">${bt(sanction?'Lift sanctions':'Impose sanctions · $3B','foreign:sanction',!isInPower()||(!sanction&&g.treasury<3))}${atWar?bt('Offer armistice · $8B','war050:peace:'+foe,g.treasury<8):bt('Declare war','foreign:war',!isInPower()||rel>55||!neighbors(2,foe))}</div><div class="small">A declaration requires shared borders and relations of 55 or less. Enemy operations and national readiness are simulated independently.</div></div>`
}
function compactFeed(){return g.news.slice(0,8).map(n=>`<div class="headline"><small>${new Date(Date.UTC(2030,0,1)+n.hour*3600000).toISOString().slice(5,16).replace('T',' ')}</small>${ESC(n.text)}</div>`).join('')}
function buyFromMarket(command,res){const w=world(),units=res==='equipment'?8:12,p=w.market[res];let cost=p*units*.25;
 if(command==='buy'){if(g.treasury<cost){notify('Treasury cannot finance this purchase');return}g.treasury-=cost;g.resources[res]=N(g.resources[res]+units,0,500);log('Commodity exchange purchases '+units+' '+res+' for '+money(cost)+'.','economy')}
 else{if(g.resources[res]<units){notify('National stockpile is insufficient');return}g.resources[res]-=units;g.treasury+=cost*.84;log('Commodity exchange exports '+units+' '+res+'.','economy')}
}
function act050(a){if(window.REPUBLIC070?.handleAction(a))return;const w=world();if(!isInPower()&&/^(market:|contract:|production:|war050:)/.test(a)){notify('Executive orders require control of the government');return}
 if(a==='drawer'){w.drawer=!w.drawer;drawMapHUD();return}
 if(a.startsWith('map:')){let m=a.split(':')[1];if(['Political','Terrain','Resources','Industry','Diplomacy','Military','Stability','Intelligence','Supply'].includes(m)){w.mode=m;renderMap050()}return}
 if(a.startsWith('zoom:')){let command=a.split(':')[1],mult=command==='in'?.72:command==='out'?1.39:0;if(mult)changeZoom(mult);else{view=defaultView080();renderMap050()}return}
 if(a==='save'){try{g.version=50;localStorage.setItem('republic050',JSON.stringify(g));notify('Alpha 0.50 campaign saved in this browser')}catch(err){notify('Unable to access browser storage')}return}
 if(a==='load'){try{let raw=localStorage.getItem('republic050')||localStorage.getItem('republic030')||localStorage.getItem('republic020');if(!raw){notify('No saved campaign on this device');return}let obj=JSON.parse(raw);if(![20,30,50].includes(obj.version)){notify('Unsupported save format');return}g=obj;ensure030();speed=0;selected=2;modal=null;view=defaultView080();render();notify('Campaign loaded. '+(obj.version===50?'Alpha 0.50':'Older version upgraded to Alpha 0.50'))}catch(err){notify('Saved campaign could not be loaded');console.error(err)}return}
 if(a.startsWith('market:')){const [,cmd,res]=a.split(':');if(!['food','steel','equipment','fuel'].includes(res)||!['buy','sell'].includes(cmd))return;buyFromMarket(cmd,res);render();return}
 if(a.startsWith('factory:')){if(!isInPower()){notify('Your faction is not in government');return}let type=a.split(':')[1],price={civilian:26,military:30,refinery:24,steelworks:22}[type];if(!price)return;spend(price,()=>{w.industry[type]++;if(type==='civilian')g.gdp+=3;log('Industrial expansion: a new '+type+' facility becomes operational.','economy')});return}
 if(a.startsWith('production:')){const mode=a.split(':')[1];if(['equipment','food','steel','fuel'].includes(mode)){w.production=mode;log('National industrial directive shifts output to '+mode+'.','economy');render()}return}
 if(a.startsWith('contract:')){let [,cmd,typ,res]=a.split(':');if(cmd==='add'){if(!['import','export'].includes(typ)||!['fuel','food','steel','equipment'].includes(res)||w.tradeDeals.length>=8)return;w.tradeDeals.push({id:Math.max(0,...w.tradeDeals.map(d=>d.id))+1,type:typ,resource:res,quantity:typ==='import'?6:4,price:w.market[res]});log('A '+typ+' agreement for '+res+' is signed with continental merchants.','diplomacy')}
 else if(cmd==='cancel'){w.tradeDeals=w.tradeDeals.filter(t=>t.id!==Number(typ));log('A foreign trade agreement has been canceled.','economy')}render();return}
 if(a.startsWith('research:')){let t=technologies.find(q=>q.id===a.split(':')[1]);if(!t||w.research||w.techKnown.includes(t.id)||t.requires&&!w.techKnown.includes(t.requires)||!isInPower())return;spend(t.cost,()=>{w.research={id:t.id,left:t.days};log('National research program initiated: '+t.name+'.','world')});return}
 if(a.startsWith('design:')){const [,kind,step]=a.split(':');if(!templates[kind])return;let current=w.design[kind]||0,total=Object.values(w.design).reduce((sum,v)=>sum+v,0);if(Number(step)>0&&total>=15)return;if(kind==='armor'&&Number(step)>0&&!w.techKnown.includes('armor1')){notify('Research Armored Doctrine to design armored battalions');return}let n=N(current+Number(step),0,9);if(total-(current-n)<1)return;w.design[kind]=n;render();return}
 if(a==='division:build'){if(!isInPower())return;const stats=designStats(),r=g.resources;if(g.treasury<18||r.equipment<stats.equipment||r.manpower<stats.manpower||r.fuel<stats.fuel)return;let place=cities.find(c=>c.id==='aurel')?.province||provinces.find(p=>p.country===2).id;g.treasury-=18;r.equipment-=stats.equipment;r.manpower-=stats.manpower;r.fuel-=stats.fuel;w.divisions.push({id:w.nextDivision++,template:'custom',title:'Custom Field Division',strength:stats.strength,readiness:75,experience:0,province:place,design:{...w.design}});g.army+=Math.round(stats.strength*.55);log('A newly trained '+stats.strength+'-power field division joins the army near Aurel.','military');render();return}
 if(a.startsWith('division:select:')){let id=Number(a.split(':')[2]);if(w.divisions.some(d=>d.id===id)){w.selectedDivision=id;w.mode='Military';render()}return}
 if(a.startsWith('division:move:')){let id=a.split(':')[2],p=provinceById.get(id),d=w.divisions.find(q=>q.id===w.selectedDivision);if(!p||!d||controlled(p)!==2)return;if(d.province===p.id){notify('Division already stationed here');return}let source=provinceById.get(d.province);if(!source?.neighbors.includes(p.id)){notify('Move one province at a time through adjacent controlled territory');return}if(g.resources.fuel<2||g.treasury<1){notify('Insufficient supply for redeployment');return}g.treasury-=1;g.resources.fuel-=2;d.province=p.id;d.readiness=N(d.readiness-3);log('Division '+d.id+' redeploys to the '+p.terrain+' province near '+defs[p.country].name+'.','military');render();return}
 if(a.startsWith('division:attack:')){let id=a.split(':')[2],p=provinceById.get(id),d=w.divisions.find(q=>q.id===w.selectedDivision);if(!p||!d)return;let enemy=controlled(p);if(!activeWars(2).some(z=>z.a===enemy||z.b===enemy)){notify('No active war against this country');return}const source=provinceById.get(d.province);if(!source.neighbors.includes(p.id)){notify('Target must border the attacking division');return}if(g.treasury<5||g.resources.equipment<5||d.readiness<20){notify('Insufficient funds, equipment or unit readiness');return}
 g.treasury-=5;g.resources.equipment-=5;d.readiness=N(d.readiness-17);const defense=p.terrain==='mountain'?20:p.terrain==='hills'?12:5;let chance=N(48+d.strength*.65+g.tech*3-defense-power(enemy)*.12+(w.techKnown.includes('armor1')?10:0),10,91);
 if(R()*100<chance){w.occupation[id]=2;d.province=id;d.experience+=3;g.countries[enemy].army=Math.max(1,g.countries[enemy].army-2);log('BREAKTHROUGH: Division '+d.id+' seizes a '+p.terrain+' province from '+defs[enemy].name+'.','critical')}
 else{d.strength=Math.max(2,d.strength-2);log('Division '+d.id+' assaults '+defs[enemy].name+' positions but the attack stalls.','military')}render();return}
 if(a.startsWith('foreign:')){if(!isInPower()||selected===2)return;const foe=selected,cmd=a.split(':')[1];if(cmd==='sanction'){let k=pair(2,foe),ind=w.sanctions.indexOf(k);if(ind>=0){w.sanctions.splice(ind,1);log('Economic sanctions against '+defs[foe].name+' are lifted.','diplomacy')}else if(g.treasury>=3){g.treasury-=3;w.sanctions.push(k);shiftRelations(2,foe,-15);log('Aurelia imposes economic sanctions on '+defs[foe].name+'.','diplomacy')}render();return}
 if(cmd==='war'){if(g.relations[foe]>55){notify('Relations are too cordial for a war declaration');return}if(!neighbors(2,foe)){notify('No shared land frontier');return}startInternationalWar(2,foe,'national security ultimatum');render();return}}
 if(a.startsWith('war050:')){let [,cmd,who]=a.split(':'),foe=Number(who),war=conflict(2,foe);if(!war)return;
 if(cmd==='peace'){if(g.treasury<8)return;g.treasury-=8;let chance=N(30+world().nations[foe].warExhaustion*.7+(war.attacks>7?26:0),12,95);if(R()*100<chance){endInternationalWar(war,'negotiated armistice');shiftRelations(2,foe,8)}else log('Armistice conference with '+defs[foe].name+' ends without agreement.','diplomacy')}
 if(cmd==='offensive'){if(g.treasury<14||g.resources.equipment<10)return;g.treasury-=14;g.resources.equipment-=10;let fronts=provinces.filter(p=>controlled(p)===foe&&p.neighbors.some(id=>controlled(provinceById.get(id))===2));if(!fronts.length){notify('No reachable enemy front');return}let p=fronts[Math.floor(R()*fronts.length)],win=R()<N(power(2)/(power(2)+power(foe))+.16,.12,.87);if(win){w.occupation[p.id]=2;log('STRATEGIC OFFENSIVE: Aurelia captures a contested province of '+defs[foe].name+'.','critical')}else{g.army=Math.max(1,g.army-2);log('Strategic offensive runs into determined resistance.','military')}}render();return}
 if(a.startsWith('country:')){let i=Number(a.slice(8));if(i>=0&&i<defs.length){selected=i;tab='Overview';w.focus=defs[i].capitalProvince;render()}return}
 core.action(a)
}
// All previous political, intelligence and crisis actions remain available through the Alpha 0.30 core.
ensure030=function(){core.ensure030();init050();window.REPUBLIC070?.ensure()};
hourly=function(){let before=g.hours;core.hourly();if(g.hours!==before&&g.hours%168===0)worldWeek()};
setTab=function(t){tab=t;modal=null;const mapFor={Overview:'Political',Government:'Stability',Politics:'Stability',Economy:'Industry',Trade:'Resources',Technology:'Industry',Society:'Stability',Military:'Military',Diplomacy:'Diplomacy',Intelligence:'Intelligence',World:'Political',Events:'Political'};if(mapFor[t])world().mode=mapFor[t];render()};
action=act050;
choose=function(i){if(i<0||i>=defs.length)return;selected=i;world().focus=defs[i].capitalProvince;tab='Overview';render()};
renderMap=renderMap050;
panel=function(){const extended=window.REPUBLIC070?.panelFor(tab);if(extended!==undefined&&extended!==null)return extended;if(tab==='Overview')return overview050();if(tab==='Trade')return tradePanel();if(tab==='Technology')return technologyPanel();if(tab==='World')return worldPanel();if(tab==='Military')return military050();if(tab==='Diplomacy')return diplomacy050();return core.panel()};
newsHtml=compactFeed;
topStats=function(){if(window.REPUBLIC070)return window.REPUBLIC070.topStats();const w=world();return `<div class="stat"><small>TREASURY</small><b>${money(g.treasury)}</b></div><div class="stat"><small>POPULATION</small><b>${defs[2].population.toFixed(1)}M</b></div><div class="stat"><small>GDP</small><b>${money(g.gdp)}</b></div><div class="stat"><small>STABILITY</small><b>${Math.round(g.stability)}%</b></div><div class="stat"><small>FUEL</small><b>${Math.round(g.resources.fuel)}</b></div><div class="stat"><small>WORLD TENSION</small><b>${Math.round(w.worldTension)}%</b></div>`};
render=function(){const navs=[['Overview','⌂  COUNTRY'],['Politics','⚖  POLITICS'],['Government','♛  GOVERNMENT'],['Economy','▥  ECONOMY'],['Trade','⇌  TRADE'],['Military','⚑  MILITARY'],['Society','♧  SOCIETY'],['Technology','⚙  RESEARCH'],['Diplomacy','◎  DIPLOMACY'],['Intelligence','◉  INTELLIGENCE'],['World','◈  WORLD'],['Events','▤  NEWS / SAVE']];$('topstats').innerHTML=topStats();$('datetime').textContent=date();$('speed').innerHTML=speedBtns();$('nav').innerHTML=navs.map(([t,l])=>bt(l,'tab:'+t,false,`class="${tab===t?'active':''}"`)).join('');renderMap050();$('panel').innerHTML=panel();$('feed').innerHTML=newsHtml();showModal();window.REPUBLIC070?.afterRender()};
renderLight=function(){$('datetime').textContent=date();$('topstats').innerHTML=topStats();$('speed').innerHTML=speedBtns();$('feed').innerHTML=newsHtml();if(g.crisis){showModal();render()}else{if(g.hours%24===0)render();else drawMapHUD()}};
changeZoom=function(scale){let nw=N(view.w*scale,180,1200),box=$('world').getBoundingClientRect(),aspect=window.innerWidth<=720?box.height/Math.max(1,box.width):.6,nh=Math.min(720,nw*aspect),cx=view.x+view.w/2,cy=view.y+view.h/2;view={x:N(cx-nw/2,0,1200-nw),y:N(cy-nh/2,0,720-nh),w:nw,h:nh};$('world').setAttribute('viewBox',`${view.x} ${view.y} ${view.w} ${view.h}`);drawMiniMap()};
const basePortrait=core.portrait;portrait=function(i){if(i<5)return basePortrait(i);return `<div class="leader-initials" aria-label="Leader symbol for ${ESC(defs[i].name)}">${ESC((g.countries[i]?.leader||'NN').split(' ').slice(0,2).map(s=>s[0]).join(''))}</div>`};
crisisData.invasion050={title:'Foreign forces invade Aurelia',body:'A neighboring nation has initiated hostilities. Our troops require immediate orders; civilian stability is at risk.',choices:[['Mobilize the reserves','Expend $12B and equipment to reinforce the army.',()=>{g.treasury=Math.max(0,g.treasury-12);g.resources.equipment=Math.max(0,g.resources.equipment-14);g.army+=8;g.militaryLoyalty=N(g.militaryLoyalty+5)}],['Seek allied intervention','Diplomatic outreach improves relations but reduces available treasury.',()=>{g.treasury=Math.max(0,g.treasury-8);g.relations=g.relations.map((r,i)=>i===2?r:N(r+3));g.stability=N(g.stability+3)}],['Issue an emergency defense order','Strengthen internal security and raise stability at a political cost.',()=>{g.legitimacy=N(g.legitimacy-8);g.security=N(g.security+8);g.stability=N(g.stability+3)}]]};
// Create a playable focus for accessible keyboard navigation and native touchscreen selection.
let suppressMapClick=false;
$('world').addEventListener('click',ev=>{if(suppressMapClick){ev.preventDefault();ev.stopImmediatePropagation();suppressMapClick=false;return}let p=ev.target.closest('[data-province]');if(!p)return;const province=provinceById.get(p.dataset.province);if(!province)return;world().focus=province.id;selected=province.country;render()});
$('world').addEventListener('keydown',ev=>{if(ev.key!=='Enter'&&ev.key!==' ')return;let p=ev.target.closest('[data-province]');if(!p)return;ev.preventDefault();const province=provinceById.get(p.dataset.province);if(province){world().focus=province.id;selected=province.country;render()}});
$('world').addEventListener('wheel',ev=>{ev.preventDefault();changeZoom(ev.deltaY>0?1.14:.88)},{passive:false});
let dragging=null;
$('world').addEventListener('pointerdown',ev=>{if(ev.button!==0)return;dragging={x:ev.clientX,y:ev.clientY,start:{...view},moved:false};});
$('world').addEventListener('pointermove',ev=>{if(!dragging)return;let dx=ev.clientX-dragging.x,dy=ev.clientY-dragging.y;if(Math.abs(dx)+Math.abs(dy)<8&&!dragging.moved)return;dragging.moved=true;const rect=$('world').getBoundingClientRect();view.x=N(dragging.start.x-dx*view.w/Math.max(1,rect.width),0,1200-view.w);view.y=N(dragging.start.y-dy*view.h/Math.max(1,rect.height),0,720-view.h);$('world').setAttribute('viewBox',`${view.x} ${view.y} ${view.w} ${view.h}`);drawMiniMap()});
for(const type of ['pointerup','pointercancel','pointerleave'])$('world').addEventListener(type,()=>{if(dragging?.moved){suppressMapClick=true;setTimeout(()=>suppressMapClick=false,150)}dragging=null});
$('drawer-toggle').addEventListener('click',()=>act050('drawer'));
$('resetview').onclick=()=>{view=defaultView080();renderMap050()};
$('zoomin').onclick=()=>changeZoom(.77);$('zoomout').onclick=()=>changeZoom(1.3);
// Because menu controls are rendered via event delegation, changing panels also changes map overlays.
view=defaultView080();ensure030();world().design=world().design||{infantry:6,armor:0,artillery:1,motorized:1};
if(window.innerWidth<740)world().drawer=false;
render();
window.REPUBLIC050_SDK={
 getGame:()=>g,getWorld:()=>world(),getDefs:()=>defs,getProvinces:()=>provinces,getCities:()=>cities,getCabinet:()=>cabinetCandidates,
 getSelected:()=>selected,getTab:()=>tab,getSpeed:()=>speed,legacyMilitaryPanel:()=>military050(),
 controlled,province:id=>provinceById.get(id),activeWars,relation,power,
 ESC,N,R,log,notify,row,meter,bt,flag,money,render:()=>render(),setTab:t=>setTab(t),
 canGovern:()=>isInPower(),setSpeed:v=>{speed=v},
 replaceGame:newGame=>{g=newGame;speed=0;selected=2;modal=null;view=defaultView080();ensure030();render()},
 newGame:()=>{g=defaults();speed=0;selected=2;modal=null;view=defaultView080();ensure030();render()},
 registerCrisis:(key,entry)=>{crisisData[key]=entry}
};
window.REPUBLIC050={getGame:()=>g,getProvinces:()=>provinces,getCountries:()=>defs,step:hours=>{for(let i=0;i<Math.max(0,Math.min(24*365,hours));i++)hourly();render();},changeTab:t=>setTab(t),doAction:a=>action(a),selectProvince:id=>{const p=provinceById.get(id);if(p){world().focus=id;selected=p.country;render()}},getWorld:()=>world()};
})();
