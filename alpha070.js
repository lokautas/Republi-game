/* REPUBLIC: Rise of Nations — Alpha 0.70 / The Machinery of State
   Versioned, save-safe extension to the Alpha 0.50 strategic engine.
   Player chooses strategic priorities; ministers and generals execute them autonomously.
   Dependencies: alpha050.js, republic030 core. All commands are routed through data-act.
*/
(() => {
'use strict';
const sdk=window.REPUBLIC050_SDK;
if(!sdk)throw new Error('Alpha 0.70 requires the 0.50 simulation engine.');
const $=id=>document.getElementById(id);
const {ESC,N,R,log,notify,row,meter,bt,money,flag}=sdk;
const initialPopulation=sdk.getDefs()[2].population;
const rate=v=>Number(v).toFixed(1)+'%';
const number=v=>Number(v).toFixed(2);
const coin=v=>(v>=0?'+':'−')+'$'+Math.abs(v).toFixed(1)+'B';
const control=sdk.controlled;
const sectors={
 agriculture:{name:'Agriculture',icon:'❧',workforce:20,prod:22},
 industry:{name:'Manufacturing',icon:'⚙',workforce:29,prod:35},
 energy:{name:'Energy',icon:'⚡',workforce:10,prod:15},
 services:{name:'Services',icon:'◇',workforce:31,prod:37},
 technology:{name:'Technology',icon:'⌘',workforce:10,prod:18}
};
const ministers={finance:'Finance',defense:'Defense',interior:'Interior',foreign:'Foreign Affairs'};
const ministryPolicies={
 finance:[['Balanced books','Reduce borrowing and prioritize stable prices.'],['Growth first','Stimulate investment; higher inflation risk.'],['Austerity','Cut costs and debt; public support may fall.']],
 defense:[['Border defense','Maintain readiness and defensive infrastructure.'],['Modernization','Train troops and develop military technology.'],['Political restraint','Protect the civilian chain of command.']],
 interior:[['Public services','Support welfare, hospitals and social cohesion.'],['Public order','Deploy resources to security and counter-corruption.'],['Civic freedoms','Strengthen confidence and political rights.']],
 foreign:[['Trade partnerships','Pursue mutually beneficial commercial agreements.'],['Regional cooperation','Improve foreign relations and diplomatic trust.'],['Strategic neutrality','Contain tensions and avoid foreign entanglements.']]
};
const generals=[
 {id:'hale',name:'General Viktor Hale',competence:82,loyalty:72,ambition:78,style:'Decisive',experience:56,portrait:'VH'},
 {id:'merin',name:'General Sofia Merin',competence:75,loyalty:91,ambition:29,style:'Cautious',experience:48,portrait:'SM'},
 {id:'kord',name:'General Elias Kord',competence:89,loyalty:54,ambition:69,style:'Methodical',experience:66,portrait:'EK'},
 {id:'valen',name:'General Iris Valen',competence:67,loyalty:83,ambition:35,style:'Adaptive',experience:33,portrait:'IV'}
];
const orders={
 hold:{title:'Hold the border',description:'Protect friendly territory, fortify positions and avoid costly assaults.',attack:.14,defense:.62,cost:0},
 limited:{title:'Limited offensive',description:'Capture favorable border positions while conserving reserves.',attack:.94,defense:.94,cost:1},
 advance:{title:'Full offensive',description:'Pursue enemy territory aggressively at significant supply cost.',attack:1.24,defense:1.12,cost:3},
 capital:{title:'Capture the capital',description:'Prioritize the enemy capital and nearby transport corridors.',attack:1.12,defense:1.11,cost:2},
 withdraw:{title:'Strategic withdrawal',description:'Preserve the army and accept limited territorial concessions.',attack:0,defense:1.27,cost:0}
};
const laws={
 constitution:{label:'Constitution',options:['Parliamentary republic','Presidential republic','Constitutional monarchy'],effect:'Changing constitutional structure reshapes legitimacy and stability.'},
 press:{label:'Press protections',options:['Independent press','Regulated media','State information office'],effect:'Media policy influences liberties, order, and international reputation.'},
 labor:{label:'Labor relations',options:['Collective bargaining','Balanced labor law','Employer flexibility'],effect:'Labor rules alter workforce relations and investment confidence.'},
 welfare:{label:'Social safety net',options:['Basic protection','Expanded benefits','Universal support'],effect:'Social protections support households while increasing recurring expenditures.'},
 service:{label:'Military service',options:['Volunteer force','Selective service','National conscription'],effect:'Conscription improves reserves at an economic and social cost.'},
 elections:{label:'Electoral system',options:['Proportional representation','Mixed-member voting','Majoritarian voting'],effect:'Electoral rules influence party competition and coalition negotiations.'}
};
const defaultBudget={healthcare:15,education:14,infrastructure:16,welfare:15,defense:17,security:10};
const budgetNames={healthcare:'Healthcare',education:'Education',infrastructure:'Infrastructure',welfare:'Social welfare',defense:'Defense',security:'Internal security'};
const keys=Object.keys(defaultBudget);
function state(){return sdk.getGame().world070}
function game(){return sdk.getGame()}
function world(){return sdk.getWorld()}
function nation(){return sdk.getDefs()[2]}
function gov(){return sdk.canGovern()}
function general(id){return state().generals.find(q=>q.id===id)||state().generals[0]}
function capacity(){let w=world(),s=state();return N(45+w.industry.civilian*2.7+s.economy.sectors.industry*0.08+s.workforce.education*.14,25,100)}
function totalBudget(){const s=state();return keys.reduce((n,k)=>n+s.fiscal.budget[k],0)}
function init070(){let g=game(),w=world();
 if(!g.world070){
  g.world070={version:1,startedAt:g.hours,weekCount:0,
   generals:generals.map((q,i)=>({...q,hired:i<2,prestige:i?26:49,victories:0,defeats:0})),
   command:{commander:'merin',doctrine:'Balanced',mobilization:'Professional',fronts:{},training:'Standard',lastOrders:[]},
   ministry:{finance:'Balanced books',defense:'Border defense',interior:'Public services',foreign:'Trade partnerships',lastAction:{}},
   fiscal:{budget:{...defaultBudget},corporateTax:20,vat:12,bankRate:4.5,bankRisk:22,creditOutstanding:22,creditConfidence:68,lastBalance:0,trend:[],autoTax:false},
   economy:{sectors:{agriculture:24,industry:41,energy:20,services:48,technology:15},privateConfidence:64,exports:30,lastGrowth:0,productivity:61},
   workforce:{population:initialPopulation,workingAge:63.2,education:64,health:72,employment:100-g.unemployment,migration:0,urban:65,birthRate:.95,healthcareCoverage:67},
   legislation:{constitution:'Parliamentary republic',press:'Independent press',labor:'Balanced labor law',welfare:'Basic protection',service:'Volunteer force',elections:'Proportional representation',lastVote:null,history:[]},
   oppositionPressure:24,incidents:[],delegationResults:[],characters:{},lastReport:null,pendingEvent:null,incidentsResolved:0};
  log('NEW STATE ADMINISTRATION: The national budget, automated ministries, political reforms and strategic high command are operational.','critical');
 }
 const s=state();
 s.version=1;
 s.generals=Array.isArray(s.generals)?s.generals:generals.map(q=>({...q,hired:true,prestige:30,victories:0,defeats:0}));
 s.command=s.command||{commander:'merin',doctrine:'Balanced',mobilization:'Professional',fronts:{},training:'Standard',lastOrders:[]};
 s.command.fronts=s.command.fronts||{};s.command.lastOrders=Array.isArray(s.command.lastOrders)?s.command.lastOrders:[];
 s.ministry=s.ministry||{finance:'Balanced books',defense:'Border defense',interior:'Public services',foreign:'Trade partnerships',lastAction:{}};
 s.ministry.lastAction=s.ministry.lastAction||{};
 s.fiscal=s.fiscal||{};
 s.fiscal.budget={...defaultBudget,...(s.fiscal.budget||{})};
 s.fiscal.trend=Array.isArray(s.fiscal.trend)?s.fiscal.trend:[];
 s.fiscal.corporateTax=N(s.fiscal.corporateTax??20,5,45);
 s.fiscal.vat=N(s.fiscal.vat??12,0,30);
 s.fiscal.bankRate=N(s.fiscal.bankRate??4.5,0.5,20);
 s.fiscal.bankRisk=N(s.fiscal.bankRisk??22);
 s.fiscal.creditOutstanding=Math.max(0,+s.fiscal.creditOutstanding||0);
 s.fiscal.creditConfidence=N(s.fiscal.creditConfidence??68);
 s.economy=s.economy||{};
 s.economy.sectors={...Object.fromEntries(Object.keys(sectors).map(k=>[k,sectors[k].prod])),...(s.economy.sectors||{})};
 s.economy.privateConfidence=N(s.economy.privateConfidence??64);
 s.economy.productivity=N(s.economy.productivity??61);
 s.workforce=s.workforce||{};
 s.workforce.population=N(s.workforce.population??initialPopulation,0.5,1000);
 s.workforce.education=N(s.workforce.education??64);
 s.workforce.health=N(s.workforce.health??72);
 s.workforce.employment=N(s.workforce.employment??(100-g.unemployment));
 s.legislation=s.legislation||{};
 for(const [k,v] of Object.entries(laws))if(!v.options.includes(s.legislation[k]))s.legislation[k]=v.options[0];
 s.legislation.history=Array.isArray(s.legislation.history)?s.legislation.history:[];
 s.characters=s.characters||{};
 s.incidents=Array.isArray(s.incidents)?s.incidents:[];
 s.delegationResults=Array.isArray(s.delegationResults)?s.delegationResults:[];
 s.incidentsResolved=s.incidentsResolved||0;
 s.oppositionPressure=N(s.oppositionPressure??24);
 for(const [role,id] of Object.entries(g.cabinet||{})){
  if(!s.characters[role]||s.characters[role].personId!==id)s.characters[role]={personId:id,loyalty:N(sdk.getCabinet()[id]?.loyalty??65),ambition:35+Math.round(R()*45),prestige:34,experience:22};
 }
 g.version=70;
 if(s.pendingEvent)registerEvent(s.pendingEvent);
 // The player can survive losing political control. No administrative action is issued by an opposition faction.
 for(const war of sdk.activeWars(2)){const enemy=war.a===2?war.b:war.a;
  if(!s.command.fronts[enemy])s.command.fronts[enemy]={order:'hold',general:s.command.commander,objective:null,losses:0,successes:0,lastSummary:'Awaiting orders'};
 }
}
function minSkill(role){const candidate=sdk.getCabinet()[game().cabinet?.[role]];const character=state().characters?.[role];return N((candidate?.competence??67)*.78+(character?.loyalty??55)*.22,15,99)}
function roleName(role){return sdk.getCabinet()[game().cabinet?.[role]]?.name||'Acting secretary'}
function activeFront(enemy){let s=state();if(!s.command.fronts[enemy])s.command.fronts[enemy]={order:'hold',general:s.command.commander,objective:null,successes:0,losses:0,lastSummary:'Awaiting orders'};return s.command.fronts[enemy]}
function forceCoefficient(enemy){const g=game(),s=state(),f=activeFront(enemy),commander=general(f.general);let readiness=(world().divisions.reduce((sum,d)=>sum+d.readiness,0)/Math.max(1,world().divisions.length))/100;
 let supply=N((g.resources.fuel+g.resources.equipment)/130,.4,1.4);
 const skill=(commander.competence*.7+commander.experience*.3)/100;
 const doctrine=s.command.doctrine==='Defensive'?.92:s.command.doctrine==='Mobile'?1.06:1;
 return N((.63+skill*.46+readiness*.15)*supply*doctrine,.35,1.60)
}
function chooseTarget(att,def,fronts){if(att!==2)return null;const f=activeFront(def),defCountry=sdk.getDefs()[def];let goal;
 if(f.order==='capital')goal=sdk.province(defCountry.capitalProvince);
 else if(f.objective)goal=sdk.province(f.objective);
 if(goal){return fronts.slice().sort((a,b)=>Math.hypot(a.x-goal.x,a.y-goal.y)-Math.hypot(b.x-goal.x,b.y-goal.y))[0]}
 return fronts.slice().sort((a,b)=>(b.resource==='industry'?30:0)+(b.cityId?15:0)+b.development*.4-((a.resource==='industry'?30:0)+(a.cityId?15:0)+a.development*.4))[0]
}
function blockAttack(att,def){if(att!==2)return false;const f=activeFront(def);if(!gov())return true;const o=f.order;return o==='hold'||o==='withdraw'
}
function battleChance(att,def,p,chance){if(att!==2&&def!==2)return chance;const enemy=att===2?def:att,f=activeFront(enemy),o=orders[f.order]||orders.hold;
 if(att===2){
  const effort=forceCoefficient(enemy)*(o.attack||0);
  const supply=game().resources.equipment>8&&game().resources.fuel>9?1:.75;
  return chance*effort*supply;
 }
 const mod=o.defense*(.96+general(f.general).competence/450);
 return chance*mod
}
function capture(att,def,p){if(att!==2&&def!==2)return;const enemy=att===2?def:att,f=activeFront(enemy),s=state(),g=game();if(att===2){
  f.successes++;f.lastSummary='Captured '+(p.cityId?sdk.getCities().find(c=>c.id===p.cityId)?.name||'urban district':'border province');
  const ds=world().divisions.filter(d=>sdk.province(d.province)?.neighbors?.includes(p.id));
  if(ds.length){const d=ds.sort((a,b)=>b.readiness-a.readiness)[0];d.province=p.id;d.experience=N((d.experience||0)+4,0,100);d.readiness=N(d.readiness-4);}
  const cmd=general(f.general);cmd.experience=N(cmd.experience+2,0,100);cmd.prestige=N(cmd.prestige+3,0,100);cmd.victories++;
  g.militaryLoyalty=N(g.militaryLoyalty+(cmd.loyalty-65)/70);
 }else{
  f.losses++;f.lastSummary='Lost '+(p.cityId?sdk.getCities().find(c=>c.id===p.cityId)?.name||'urban district':'border province');
  g.approval=N(g.approval-1.3);g.stability=N(g.stability-1.1);const cmd=general(f.general);cmd.prestige=N(cmd.prestige-2);cmd.defeats++;
 }
 s.command.lastOrders.unshift({day:Math.floor(g.hours/24),enemy,summary:f.lastSummary});s.command.lastOrders=s.command.lastOrders.slice(0,12)
}
function findFriendlyPath(from,to){const visited=new Map([[from,null]]),queue=[from],prov=sdk.getProvinces(),byId=new Map(prov.map(p=>[p.id,p]));
 for(let idx=0;idx<queue.length;idx++){const id=queue[idx];if(id===to)break;const p=byId.get(id);if(!p)continue;
  for(const n of p.neighbors)if(!visited.has(n)&&control(byId.get(n))===2){visited.set(n,id);queue.push(n)}
 }
 if(!visited.has(to))return null;const route=[];for(let step=to;step!==null;step=visited.get(step))route.push(step);return route.reverse();
}
function moveArmies(){const w=world(),s=state(),g=game();if(!gov()||!sdk.activeWars(2).length)return;
 let moved=0;const provinces=sdk.getProvinces(),controlled=provinces.filter(p=>control(p)===2),available=w.divisions.filter(d=>d.readiness>=38);
 for(const war of sdk.activeWars(2)){
  const enemy=war.a===2?war.b:war.a,f=activeFront(enemy);const frontier=controlled.filter(p=>p.neighbors.some(n=>{const q=sdk.province(n);return q&&control(q)===enemy}));
  if(!frontier.length||!available.length)continue;
  for(const d of available){if(moved>=3||g.resources.fuel<1.6)break;const here=sdk.province(d.province);if(!here)continue;
   if(frontier.some(p=>p.id===here.id))continue;
   const nearest=frontier.slice().sort((a,b)=>Math.hypot(a.x-here.x,a.y-here.y)-Math.hypot(b.x-here.x,b.y-here.y))[0];const path=findFriendlyPath(d.province,nearest.id);
   if(path&&path.length>1){d.province=path[1];d.readiness=N(d.readiness-1.5);g.resources.fuel=Math.max(0,g.resources.fuel-1.6);moved++;}
  }
  if(moved>0){f.lastSummary=`General staff relocated ${moved} division${moved>1?'s':''} toward the ${sdk.getDefs()[enemy].name} front.`;if(s.weekCount%4===0)log(f.lastSummary,'military')}
 }
}
function militaryWeek(){const s=state(),g=game(),w=world(),cmd=general(s.command.commander),mobilization=s.command.mobilization;
 let upkeep=mobilization==='National mobilization'?2.9:mobilization==='Reserve call-up'?1.1:0;
 if(gov()){g.treasury=Math.max(0,g.treasury-upkeep);if(mobilization==='National mobilization')g.resources.manpower=N(g.resources.manpower+5,0,450);if(mobilization==='Reserve call-up')g.resources.manpower=N(g.resources.manpower+2,0,450)}
 const defense=s.fiscal.budget.defense;
 for(const d of w.divisions){const training=defense>=17&&g.resources.equipment>6?1:0;d.readiness=N(d.readiness+training*(s.command.training==='Intensive'?2:1)-.7);
  if(s.command.training==='Intensive'&&g.resources.equipment>1){g.resources.equipment-=.15;d.experience=N((d.experience||0)+.7,0,100)}}
 if(s.command.training==='Intensive'&&g.treasury>1)g.treasury-=.7;
 if(cmd.ambition>72){const danger=(cmd.ambition-70)*(100-cmd.loyalty)/2500;g.militaryLoyalty=N(g.militaryLoyalty-danger);if(g.militaryLoyalty<35&&s.weekCount%6===0&&R()<.30){triggerEvent('general',`${cmd.name} has demanded extraordinary influence over the cabinet. Senior officers fear a challenge to civilian authority.`)}}
 else g.militaryLoyalty=N(g.militaryLoyalty+.07);
 if(gov())moveArmies();
}
function budgetBalance(){const s=state(),g=game();const cost=(totalBudget()-87)*.24;const taxes=(s.fiscal.corporateTax-20)*.34+(s.fiscal.vat-12)*.27;
 const interest=g.debt*s.fiscal.bankRate/100/52;
 return taxes-cost-interest
}
function economyWeek(){const g=game(),s=state(),f=s.fiscal,e=s.economy,workers=s.workforce,b=f.budget;
 // A marginal fiscal model layers budget choices onto the original economy engine;
 // positive treasury is not guaranteed and overspending has compound effects.
 let balance=budgetBalance();g.treasury+=balance;if(g.treasury<0){g.debt+=Math.abs(g.treasury);g.treasury=0;f.bankRisk=N(f.bankRisk+3);g.approval=N(g.approval-1.2);log('Bond issuance finances an unplanned budget deficit.','economy')}
 f.lastBalance=balance;
 f.trend.push({week:s.weekCount,treasury:+g.treasury.toFixed(2),debt:+g.debt.toFixed(2),balance:+balance.toFixed(2),inflation:+g.inflation.toFixed(2),unemployment:+g.unemployment.toFixed(2)});
 f.trend=f.trend.slice(-28);
 const taxBurden=(f.corporateTax-20)*.1+(f.vat-12)*.08;
 const infrastructure=(b.infrastructure-16)*.025;
 const education=(b.education-14)*.04;
 const health=(b.healthcare-15)*.055;
 const welfare=(b.welfare-15)*.045;
 const interestEffect=(4.5-f.bankRate)*.05;
 e.privateConfidence=N(e.privateConfidence+infrastructure+education-interestEffect*.15-taxBurden*.25+(R()-.53)*.8-(g.inflation>9?.3:0));
 e.productivity=N(e.productivity+education*.2+infrastructure*.15+(s.workforce.education-60)*.007);
 workers.education=N(workers.education+education*.22-(b.education<9?.08:0));
 workers.health=N(workers.health+health*.24-(b.healthcare<8?.1:0));
 workers.healthcareCoverage=N((workers.healthcareCoverage??67)+health*.38);
 g.inflation=N(g.inflation+(4.5-f.bankRate)*.031+(f.bankRate<2?.04:0)+((totalBudget()-87)*.004)-(e.privateConfidence-50)*.001,0,28);
 g.unemployment=N(g.unemployment+(f.bankRate-4.5)*.032+taxBurden*.038-infrastructure*.38-(e.privateConfidence-50)*.004,1,39);
 workers.employment=N(100-g.unemployment,0,100);
 g.approval=N(g.approval+welfare*.13+health*.08-(f.vat-12)*.022);
 g.gdp=Math.max(50,g.gdp*(1+((e.productivity-60)+(e.privateConfidence-60))*.00002-(g.inflation>16?.0004:0)));
 f.bankRisk=N(f.bankRisk+(g.debt>g.gdp*1.1?.23:-.06)+(g.inflation>9?.15:0)+(f.bankRate>10?.14:0));
 f.creditConfidence=N(100-f.bankRisk-(g.unemployment-6)*.9);
 e.sectors.agriculture=N(e.sectors.agriculture+(g.resources.food>30?.35:-.2)+(R()-.5)*.3,1,200);
 e.sectors.industry=N(e.sectors.industry+(wIndustry('civilian')*.014)+(e.privateConfidence-60)*.003-.09+(R()-.5)*.45,1,200);
 e.sectors.energy=N(e.sectors.energy+wIndustry('refinery')*.021-.05+(R()-.5)*.2,1,200);
 e.sectors.services=N(e.sectors.services+(workers.employment-90)*.013+.03+(R()-.5)*.35,1,200);
 e.sectors.technology=N(e.sectors.technology+.09+workers.education*.0015+(R()-.5)*.2,1,200);
 const populationChange=(.04+(workers.health-65)*.001-(g.unemployment>18?.02:0))/52;
 const influx=(welfare*0.3+(workers.employment-90)*.05-(g.unrest-30)*.016+sdk.activeWars(2).length*-.5)/52;
 workers.migration=N((workers.migration||0)*.8+influx*5,-3,3);
 workers.population=N(workers.population+(populationChange+influx)*.01,.5,1000);
 if(f.bankRisk>86&&s.weekCount%9===0&&!g.crisis)triggerEvent('bank','Regional lenders report a liquidity crunch and deposit withdrawals. The finance ministry requests an emergency decision.');
}
function wIndustry(type){return world().industry[type]||0}
function delegateMinistries(){const s=state(),g=game();if(!gov())return;
 const reports=[];
 for(const [role,policy] of Object.entries(s.ministry)){
  if(!ministryPolicies[role]||!policy)continue;
  const skill=minSkill(role),quality=(skill-65)/100,good=skill>64;
  const c=s.characters[role];if(c){c.prestige=N(c.prestige+(good?.38:.12));c.loyalty=N(c.loyalty+(g.approval>45?.09:-.25)-(c.ambition>70?.1:0));}
  if(role==='finance'){
   if(policy==='Balanced books'&&g.debt>30&&g.treasury>40){let amt=Math.min(2+quality*2,g.debt,g.treasury-25);if(amt>0){g.debt-=amt;g.treasury-=amt;reports.push(`Finance repaid $${amt.toFixed(1)}B in bonds`)} }
   if(policy==='Growth first'){g.gdp+=.25+quality;g.inflation=N(g.inflation+.09);reports.push('Finance stimulated private investment')}
   if(policy==='Austerity'){g.treasury+=1.2+quality;g.approval=N(g.approval-.35);reports.push('Finance restrained public spending')}
  }else if(role==='defense'){
   if(policy==='Border defense'){world().divisions.forEach(d=>d.readiness=N(d.readiness+.35+quality));reports.push('Defense maintained military readiness')}
   if(policy==='Modernization'){const fee=1.5;if(g.treasury>=fee){g.treasury-=fee;world().divisions.forEach(d=>d.experience=N((d.experience||0)+.7+quality));reports.push('Defense completed field training')}}
   if(policy==='Political restraint'){g.militaryLoyalty=N(g.militaryLoyalty+.4+quality);reports.push('Defense reinforced civilian command')}
  }else if(role==='interior'){
   if(policy==='Public services'){g.approval=N(g.approval+.22+quality);g.unrest=N(g.unrest-.34);reports.push('Interior improved public services')}
   if(policy==='Public order'){g.corruption=N(g.corruption-.3-quality);g.unrest=N(g.unrest-.25);reports.push('Interior investigated procurement fraud')}
   if(policy==='Civic freedoms'){g.legitimacy=N(g.legitimacy+.27+quality);reports.push('Interior strengthened civic confidence')}
  }else if(role==='foreign'){
   if(policy==='Trade partnerships'){g.treasury+=.35+quality;reports.push('Foreign Affairs concluded trade consultations')}
   if(policy==='Regional cooperation'){let nearest=world().nations.map((_,i)=>({i,rel:sdk.relation(2,i)})).filter(x=>x.i!==2).sort((a,b)=>b.rel-a.rel)[0];if(nearest)g.relations[nearest.i]=N(g.relations[nearest.i]+.35+quality);reports.push('Diplomats advanced bilateral cooperation')}
   if(policy==='Strategic neutrality'){world().worldTension=N(world().worldTension-.12);reports.push('Diplomats pursued de-escalation')}
  }
 }
 s.delegationResults=reports.slice(-4);
 if(s.weekCount%4===0&&reports.length)log('MINISTERIAL REPORT: '+reports.slice(0,2).join('; ')+'.','domestic');
}
function politicsWeek(){const g=game(),s=state(),press=s.legislation.press,labor=s.legislation.labor,welfare=s.legislation.welfare;
 const liberty=press==='Independent press'?0.28:press==='State information office'?-0.42:-.04;
 g.legitimacy=N(g.legitimacy+liberty*.3);
 if(press==='State information office'){g.unrest=N(g.unrest+.25);g.security=N(g.security+.2)}
 if(labor==='Collective bargaining'){g.unrest=N(g.unrest-.15);s.economy.privateConfidence=N(s.economy.privateConfidence-.07)}
 if(labor==='Employer flexibility'){g.unemployment=N(g.unemployment-.015);g.unrest=N(g.unrest+.14)}
 if(welfare==='Universal support'){g.approval=N(g.approval+.16);g.treasury-=.6}
 else if(welfare==='Expanded benefits'){g.approval=N(g.approval+.06);g.treasury-=.25}
 if(s.legislation.service==='National conscription'){g.resources.manpower=N(g.resources.manpower+3,0,450);g.approval=N(g.approval-.15)}
 if(!gov()){s.oppositionPressure=N(s.oppositionPressure+1+(g.unrest>50?1:0));return}
 s.oppositionPressure=N(s.oppositionPressure+(g.approval<47?.7:-.2)+(g.unrest>60?.6:0)+(s.fiscal.bankRisk>75?.4:0));
 if(s.oppositionPressure>76&&s.weekCount%8===0&&!g.crisis)triggerEvent('protest','A broad opposition coalition organizes demonstrations over economic policy and cabinet legitimacy.');
 for(const [role,c] of Object.entries(s.characters))if(c.ambition>75&&c.loyalty<38&&R()<.08){g.legitimacy=N(g.legitimacy-.7);if(s.weekCount%4===0)log(roleName(role)+' publicly distances the ministry from cabinet policy.','politics')}
}
function registerEvent(id){const s=state(),g=game();let title='',body='',opts=[];
 if(id==='bank'){title='Emergency banking conference';body='The credit market is tightening. Banks seek a government response before the deposit outflow spreads.';
  opts=[['Guarantee deposits','$12B in financial guarantees; greater credit confidence.',()=>{g.treasury=Math.max(0,g.treasury-12);s.fiscal.bankRisk=N(s.fiscal.bankRisk-24);s.fiscal.creditConfidence=N(s.fiscal.creditConfidence+20);g.approval=N(g.approval+4)}],['Raise the policy rate','Stabilizes prices and lenders but hurts jobs.',()=>{s.fiscal.bankRate=N(s.fiscal.bankRate+2,.5,20);s.fiscal.bankRisk=N(s.fiscal.bankRisk-13);g.unemployment=N(g.unemployment+.7)}],['Let insolvent lenders fail','Save public funds but cause unemployment and unrest.',()=>{g.unemployment=N(g.unemployment+1.2);g.stability=N(g.stability-6);g.unrest=N(g.unrest+9);s.fiscal.bankRisk=N(s.fiscal.bankRisk-9)}]];
 }else if(id==='general'){title='Civil–military crisis';body='The field marshal has requested extraordinary influence over national policy. The cabinet must defend the chain of command.';
  opts=[['Reaffirm civilian authority','Dismiss the commander and stabilize the military at a cost.',()=>{s.command.commander='merin';g.militaryLoyalty=N(g.militaryLoyalty+13);g.stability=N(g.stability+2);g.treasury=Math.max(0,g.treasury-4)}],['Offer a senior council role','Appease the commander, but increase political influence.',()=>{const p=general(s.command.commander);p.loyalty=N(p.loyalty+15);p.prestige=N(p.prestige+15);g.legitimacy=N(g.legitimacy-6)}],['Conduct an investigation','Possible reduction of political risk, uncertain outcome.',()=>{if(R()<.65){g.militaryLoyalty=N(g.militaryLoyalty+10);general(s.command.commander).prestige=N(general(s.command.commander).prestige-12)}else{g.stability=N(g.stability-5);g.militaryLoyalty=N(g.militaryLoyalty-8)}}]];
 }else if(id==='protest'){title='Mass demonstrations';body='Opposition groups demand policy change and an early vote. Security officials warn against escalation.';
  opts=[['Open public negotiations','$5B, reduces unrest and restores parliamentary legitimacy.',()=>{g.treasury=Math.max(0,g.treasury-5);g.unrest=N(g.unrest-12);s.oppositionPressure=N(s.oppositionPressure-15);g.legitimacy=N(g.legitimacy+5)}],['Announce a reform package','Public support improves, but spending requirements rise.',()=>{s.fiscal.budget.welfare=N(s.fiscal.budget.welfare+3,4,34);g.approval=N(g.approval+5);s.oppositionPressure=N(s.oppositionPressure-10)}],['Deploy security units','Demonstrations subside but civil liberties and legitimacy suffer.',()=>{g.unrest=N(g.unrest-8);g.security=N(g.security+5);g.legitimacy=N(g.legitimacy-10);s.oppositionPressure=N(s.oppositionPressure+8)}]];
 }else return;
 sdk.registerCrisis('state070',{title,body,choices:opts});
}
function triggerEvent(id,description){const s=state(),g=game();if(g.crisis||s.pendingEvent)return false;registerEvent(id);s.pendingEvent=id;g.crisis='state070';sdk.setSpeed(0);log('URGENT CABINET SESSION: '+description,'critical');return true}
function confirmEventChoice(){state().pendingEvent=null;state().incidentsResolved++}
function week(){const g=game(),s=state();init070();s.weekCount++;economyWeek();politicsWeek();militaryWeek();delegateMinistries();
 if(s.weekCount%4===0){const r=s.fiscal.trend.slice(-4);const net=r.reduce((n,a)=>n+a.balance,0);s.lastReport={week:s.weekCount,net,employment:s.workforce.employment,security:g.security,publicSupport:g.approval};
  log('STATE REPORT: fiscal adjustment '+coin(net)+' over four weeks; unemployment '+rate(g.unemployment)+'; population '+number(s.workforce.population)+'M.','economy')}
 for(const d of world().divisions)d.readiness=N(d.readiness,0,100);
 g.treasury=Math.max(0,Math.round(g.treasury*100)/100);g.debt=Math.max(0,Math.round(g.debt*100)/100);
}
// DOM/HTML building: the map remains dominant; this is a compact contextual inspector.
function choiceButtons(items,prefix,selected,disabled=false){return `<div class="state-choices">${items.map(([name,desc],i)=>`<button data-act="${prefix}:${i}" class="state-choice ${selected===name?'active':''}" ${disabled?'disabled':''}><b>${ESC(name)}</b><small>${ESC(desc)}</small></button>`).join('')}</div>`}
function panelTabs(items){return `<div class="state-subnav">${items.map(([label,action])=>bt(label,action)).join('')}</div>`}
function highlight(value,caption){return `<div class="state-score"><strong>${ESC(value)}</strong><small>${ESC(caption)}</small></div>`}
function info(text){return `<p class="state-explain">${ESC(text)}</p>`}
function avatar(name,initials){const letters=initials||name.split(' ').map(k=>k[0]).slice(-2).join('');return `<span class="state-avatar" aria-label="${ESC(name)}">${ESC(letters)}</span>`}
function captainCard(o){return `<div class="state-officer ${state().command.commander===o.id?'appointed':''}">
  ${avatar(o.name,o.portrait)}<div><strong>${ESC(o.name)}</strong><div class="small">${ESC(o.style)} · Experience ${Math.round(o.experience)}%</div><div class="state-metrics"><span>Competence <b>${o.competence}</b></span><span>Loyalty <b>${o.loyalty}</b></span><span>Ambition <b>${o.ambition}</b></span></div></div>
  <div class="state-officer-button">${o.hired?bt(state().command.commander===o.id?'Commanding':'Appoint','state:general:'+o.id,!gov()||state().command.commander===o.id):bt('Recruit · $9B','state:hire:'+o.id,!gov()||game().treasury<9)}</div></div>`}
function militaryPanel(){const w=world(),s=state(),g=game(),wars=sdk.activeWars(2),commander=general(s.command.commander);let out=`<div class="eyebrow">DEFENSE MINISTRY · GENERAL STAFF</div><h2>National defense command</h2>${info('Set military objectives and appoint commanders. Generals handle troop movements, engagements and routine logistics automatically.')}`;
 out+=`<div class="state-keygrid">${highlight(String(w.divisions.length),'Active formations')}${highlight(Math.round(sdk.power(2)).toString(),'Combat index')}${highlight(rate(g.militaryLoyalty),'Army loyalty')}${highlight(Math.round(g.resources.equipment).toString(),'Equipment reserves')}</div>`;
 out+=`<div class="state-banner"><span>${avatar(commander.name,commander.portrait)}</span><div><div class="eyebrow">COMMANDER-IN-CHIEF</div><b>${ESC(commander.name)}</b><small>${ESC(commander.style)} · Political ambition ${commander.ambition}%</small></div></div>`;
 out+=`<h3>Strategic doctrine</h3>${choiceButtons([['Balanced','Flexibility between offense and defense.'],['Defensive','Fortifications and holding territory.'],['Mobile','Quick breakthroughs and logistical intensity.']],'state:doctrine',s.command.doctrine,!gov())}`;
 out+=`<h3>Mobilization and readiness</h3>${choiceButtons([['Professional','Small, well-equipped standing force.'],['Reserve call-up','Recruit reserves for $1.1B per week.'],['National mobilization','Accelerate recruitment for $2.9B per week.']],'state:mobilize',s.command.mobilization,!gov())}`;
 out+=`<h3>Active theaters</h3>`;
 if(!wars.length)out+=`<div class="state-empty">No active international war. The General Staff maintains border defenses. In peacetime, you can reform doctrine, prepare supplies, and select commanders.</div>`;
 for(const war of wars){const enemy=war.a===2?war.b:war.a,f=activeFront(enemy),opp=sdk.getDefs()[enemy];const taken=sdk.getProvinces().filter(p=>p.country===enemy&&control(p)===2).length;
  out+=`<section class="state-theater"><div class="state-theater-heading"><b>⚔ ${ESC(opp.name)}</b><span>${taken} provinces occupied</span></div>${row('Commander',ESC(general(f.general).name))}${row('Current order',ESC(orders[f.order]?.title||'Hold the border'))}${row('Frontline assessment',ESC(f.lastSummary))}<div class="state-orders">`;
  for(const [key,val] of Object.entries(orders))out+=bt(val.title,'state:order:'+enemy+':'+key,!gov(),`class="${f.order===key?'active':''}" title="${ESC(val.description)}"`);
  out+=`</div><div class="small">General assignment</div><div class="state-orders">${s.generals.filter(o=>o.hired).map(o=>bt(o.name.split(' ').slice(-1)[0],'state:frontgeneral:'+enemy+':'+o.id,!gov(),`class="${o.id===f.general?'active':''}"`)).join('')}</div>
  ${bt('Peace negotiations · $8B','war050:peace:'+enemy,g.treasury<8||!gov())}</section>`;
 }
 out+=`<h3>Senior officer corps</h3>${s.generals.map(captainCard).join('')}`;
 out+=`<div class="state-compact-actions">${bt('Standard training','state:train:Standard',!gov(),`class="${s.command.training==='Standard'?'active':''}"`)}${bt('Intensive training','state:train:Intensive',!gov(),`class="${s.command.training==='Intensive'?'active':''}"`)}${bt('Open detailed unit designer','state:view:units')}</div>`;
 if(s.command.viewUnits){out+=`<div class="state-advanced"><div class="eyebrow">OPTIONAL ADVANCED COMMAND</div>${info('Individual unit design and tactical movement are optional. The General Staff executes strategic orders without them.')}${sdk.getWorld().divisions.map(d=>row('Division '+d.id,Math.round(d.readiness)+'% readiness · '+Math.round(d.strength)+' power')).join('')}${bt('Open division designer','state:view:designer')}</div>`}
 if(s.command.viewDesigner)out+=`<div class="state-advanced"><div class="eyebrow">OPTIONAL DETAILED OPERATIONS</div>${sdk.legacyMilitaryPanel()}${bt('Close detailed operations','state:view:designer')}</div>`;
 return out
}
function economyPanel(){const s=state(),f=s.fiscal,g=game(),w=world();let out=`<div class="eyebrow">MINISTRY OF FINANCE · STRATEGIC BUDGET</div><h2>State finances</h2>${info('Set broad fiscal priorities. The finance minister implements routine decisions; taxation, borrowing and spending influence growth, employment and political stability.')}`;
 out+=`<div class="state-keygrid">${highlight(money(g.treasury),'Treasury')}${highlight(money(g.debt),'Government debt')}${highlight(rate(g.inflation),'Inflation')}${highlight(rate(g.unemployment),'Unemployment')}</div>`;
 out+=`<div class="state-ledger">${row('Weekly fiscal adjustment',`<span class="${f.lastBalance>=0?'green':'red'}">${coin(f.lastBalance||0)}</span>`)}${row('Debt financing rate',rate(f.bankRate))}${row('Banking risk',rate(f.bankRisk))}${row('Private confidence',rate(s.economy.privateConfidence))}</div>`;
 out+=`<h3>Government spending priorities</h3><div class="state-budget">`;
 for(const key of keys){const value=f.budget[key];out+=`<div class="state-budgetrow"><div><b>${ESC(budgetNames[key])}</b><small>${value<12?'Reduced funding':value>21?'Major government priority':'Standard allocation'}</small></div><div class="state-stepper">${bt('−','state:budget:'+key+':-2',value<=4||!gov())}<strong>${Math.round(value)}%</strong>${bt('+','state:budget:'+key+':2',value>=34||!gov())}</div></div>`}
 out+=`</div><div class="state-budget-total">Total allocation index <strong>${Math.round(totalBudget())}</strong><small>Higher allocations increase recurring spending and influence services.</small></div>`;
 out+=`<h3>Taxation and monetary policy</h3><div class="state-budget">`;
 for(const [k,name,min,max,step,v] of [['corporateTax','Corporate income tax',5,45,2,f.corporateTax],['vat','Consumption tax',0,30,1,f.vat],['bankRate','Central bank interest rate',.5,20,.5,f.bankRate]]){
 out+=`<div class="state-budgetrow"><div><b>${name}</b><small>${k==='bankRate'?'Controls inflation, credit and borrowing costs.':k==='vat'?'Raises revenue but reduces purchasing power.':'Affects investment and corporate profits.'}</small></div><div class="state-stepper">${bt('−',`state:rate:${k}:-${step}`,v<=min||!gov())}<strong>${rate(v)}</strong>${bt('+',`state:rate:${k}:${step}`,v>=max||!gov())}</div></div>`}
 out+=`</div><div class="state-compact-actions">${bt('Issue $20B government bonds','state:bond',!gov())}${bt('Repay $20B national debt','state:repay',!gov()||g.treasury<20||g.debt<20)}${bt('View trade & production','tab:Trade')}</div>`;
 out+=`<h3>Private sector</h3><div class="state-sectorgrid">${Object.entries(sectors).map(([k,v])=>`<div class="state-sector"><span>${v.icon}</span><div><b>${ESC(v.name)}</b><small>${Math.round(s.economy.sectors[k])} output index</small><div class="state-meter"><i style="width:${N(s.economy.sectors[k]/1.3)}%"></i></div></div></div>`).join('')}</div>`;
 out+=`<h3>Recent fiscal history</h3>${trendChart(f.trend)}<div class="small">Fiscal adjustments supplement the existing national treasury model. The projected balance is a policy impact, not the entire fiscal statement.</div>`;
 return out
}
function trendChart(trend){if(!trend.length)return '<p class="small">New budget reports appear after the first simulated week.</p>';
 const pts=trend.slice(-20),max=Math.max(...pts.map(x=>x.treasury),100),min=Math.min(...pts.map(x=>x.treasury),0),range=Math.max(max-min,1);
 const path=pts.map((o,i)=>`${i?'L':'M'}${(20+i*340/Math.max(1,pts.length-1)).toFixed(1)},${(94-(o.treasury-min)/range*76).toFixed(1)}`).join(' ');
 return `<svg class="state-trend" viewBox="0 0 380 112" role="img" aria-label="Treasury trend over the last ${pts.length} weeks"><path d="M20 17H364M20 56H364M20 95H364" stroke="#67736d" stroke-width=".65" opacity=".55"/><path d="${path}" fill="none" stroke="#d7bf85" stroke-width="2.3"/><text x="20" y="109" font-size="10" fill="#9baea5">Past ${pts.length} weeks</text><text x="365" y="109" text-anchor="end" font-size="10" fill="#9baea5">Current treasury ${money(pts.at(-1).treasury)}</text></svg>`;
}
function societyPanel(){const s=state(),g=game(),p=s.workforce,l=s.legislation;let out=`<div class="eyebrow">MINISTRY OF SOCIAL DEVELOPMENT</div><h2>People and society</h2>${info('Population, public services, education, employment and migration evolve as fiscal and political decisions change conditions for citizens.')}`;
 out+=`<div class="state-keygrid">${highlight(number(p.population)+'M','Population')}${highlight(rate(p.employment),'Employment')}${highlight(Math.round(p.health)+'%','Health index')}${highlight(Math.round(p.education)+'%','Education')}</div>`;
 out+=`<div class="state-ledger">${row('Annualized migration direction',rate((p.migration||0)))}${row('Healthcare coverage',rate(p.healthcareCoverage||65))}${row('Urban population',rate(p.urban||65))}${row('Working-age population',rate(p.workingAge||63))}${row('Public approval',rate(g.approval))}</div>`;
 out+='<h3>National legislation</h3>';
 for(const [key,law] of Object.entries(laws)){
  out+=`<div class="state-law"><strong>${ESC(law.label)}</strong><small>${ESC(law.effect)}</small><div class="state-law-options">${law.options.map((o,i)=>bt(o,'state:law:'+key+':'+i,!gov()||l[key]===o,`class="${l[key]===o?'active':''}"`)).join('')}</div></div>`;
 }
 if(l.lastVote){const v=l.lastVote;out+=`<div class="state-vote ${v.passed?'passed':'rejected'}">Latest parliamentary vote: ${ESC(v.bill)} — <strong>${v.passed?'PASSED':'REJECTED'}</strong> (${v.yes} / 200 votes)</div>`}
 out+=`<div class="state-compact-actions">${bt('Open national budget','tab:Economy')}${bt('Open cabinet','tab:Government')}${bt('Review parties','tab:Politics')}</div>`;
 return out
}
function governmentPanel(){const s=state(),g=game();let out=`<div class="eyebrow">EXECUTIVE OFFICE · CABINET ADMINISTRATION</div><h2>Government & delegation</h2>${info('Appoint ministers through the existing cabinet office and set their priorities. Ministers implement routine policy automatically, with outcomes shaped by competence and loyalty.')}`;
 out+=`<div class="state-keygrid">${highlight(rate(g.legitimacy),'Legitimacy')}${highlight(rate(g.stability),'Stability')}${highlight(rate(g.militaryLoyalty),'Military loyalty')}${highlight(rate(g.corruption),'Corruption')}</div>`;
 for(const [role,title] of Object.entries(ministers)){
  const candidate=sdk.getCabinet()[g.cabinet?.[role]],traits=s.characters[role],options=ministryPolicies[role],current=s.ministry[role];
  out+=`<section class="state-ministry"><div class="state-minister-top">${avatar(candidate?.name||title)}<div><b>${ESC(candidate?.name||'Vacant')}</b><small>Minister of ${ESC(title)} · Competence ${minSkill(role)}%</small></div>${bt('Reshuffle','minister:'+role,!gov())}</div>`;
  out+=`<div class="state-metrics"><span>Loyalty <b>${Math.round(traits?.loyalty??50)}%</b></span><span>Ambition <b>${Math.round(traits?.ambition??50)}%</b></span><span>Prestige <b>${Math.round(traits?.prestige??30)}%</b></span></div>`;
  out+=`<div class="eyebrow">DELEGATED STRATEGY</div>${choiceButtons(options,'state:ministry:'+role,current,!gov())}</section>`;
 }
 out+=`<h3>Recent ministerial activity</h3><div class="state-dossier">${s.delegationResults.length?s.delegationResults.map(x=>`<p>✓ ${ESC(x)}</p>`).join(''):'Ministerial reports appear each simulated week.'}</div>`;
 return out
}
function politicalPanel(){const s=state(),g=game();let out=`<div class="eyebrow">PARLIAMENT · THE PUBLIC MANDATE</div><h2>Political power</h2>${info('Factions remain autonomous. Political institutions, cabinet loyalty and public pressure interact with the underlying election, coup and civil-war systems.')}`;
 out+=`<div class="state-keygrid">${highlight(rate(g.approval),'Government approval')}${highlight(rate(g.legitimacy),'Legitimacy')}${highlight(rate(s.oppositionPressure),'Opposition pressure')}${highlight(String(g.coalition?.reduce((a,i)=>a+(g.parties[i]?.seats||0),0)||0)+'/200','Coalition seats')}</div>`;
 out+=`<div class="state-ledger">${row('Current constitution',ESC(s.legislation.constitution))}${row('Electoral system',ESC(s.legislation.elections))}${row('Press protections',ESC(s.legislation.press))}${row('Labor policy',ESC(s.legislation.labor))}</div>`;
 out+=`<h3>Parliamentary groups</h3>`;
 for(const [i,p] of g.parties.entries())out+=`<div class="state-party"><i style="background:${ESC(p.color)}"></i><span>${ESC(p.name)}</span><b>${p.seats} seats</b></div>`;
 out+=`<div class="state-compact-actions">${bt('Government & ministers','tab:Government')}${bt('Propose legislation','tab:Society')}${bt('Political factions','state:view:factions')}</div>`;
 if(s.viewFactions)out+=`<div class="state-dossier">${g.factions?.map((q,i)=>`<div>${row(g.parties[i]?.name||'Party',`Loyalty ${Math.round(q.loyalty)}% · Influence ${Math.round(q.influence)}%`)}</div>`).join('')||'No faction records'}</div>`;
 if(!gov())out+=`<div class="state-warn">Your faction is in opposition. You can organize politically, but executive orders and legislation are unavailable until you regain power.</div>`;
 return out
}
function overviewPanel(){const s=state(),g=game(),w=world(),wars=sdk.activeWars(2);let out=`<div class="eyebrow">STATE STRATEGIC BRIEFING</div><h2>${flag(2)} ${ESC(nation().name)}</h2>`;
 out+=`<div class="state-keygrid">${highlight(money(g.treasury),'Treasury')}${highlight(rate(g.stability),'Stability')}${highlight(number(s.workforce.population)+'M','Population')}${highlight(String(wars.length),'Active wars')}</div>`;
 const status=g.unrest>60?'Domestic unrest requires attention':wars.length?'Military emergency — strategic orders in effect':s.fiscal.bankRisk>75?'Credit-market instability':'Government institutions operating';
 out+=`<div class="state-banner"><div class="state-roundel">✦</div><div><div class="eyebrow">NATIONAL SITUATION</div><b>${ESC(status)}</b><small>${gov()?'Your cabinet governs through delegated ministries.':'Your political faction is currently in opposition.'}</small></div></div>`;
 out+=`<h3>Priority reports</h3><div class="state-dossier">`;
 out+=`${row('Economic conditions',rate(g.inflation)+' inflation · '+rate(g.unemployment)+' unemployment')}`;
 out+=`${row('Banking sector',rate(s.fiscal.bankRisk)+' financial risk')}`;
 out+=`${row('Military command',ESC(general(s.command.commander).name))}`;
 out+=`${row('Cabinet legitimacy',rate(g.legitimacy))}`;
 out+=`${row('Social services',rate(s.workforce.health)+' health · '+rate(s.workforce.education)+' education')}`;
 out+=`</div><div class="state-compact-actions">${bt('National budget','tab:Economy')}${bt('Military objectives','tab:Military')}${bt('Government','tab:Government')}${bt('Population & laws','tab:Society')}</div>`;
 return out
}
function panelFor(tab){if(tab==='Military')return militaryPanel();if(tab==='Economy')return economyPanel();if(tab==='Society')return societyPanel();if(tab==='Government')return governmentPanel();if(tab==='Politics')return politicalPanel();if(tab==='Overview'&&sdk.getSelected()===2)return overviewPanel();return null}
function topStats(){const g=game(),s=state(),w=world();return `<div class="stat"><small>TREASURY</small><b>${money(g.treasury)}</b></div><div class="stat"><small>POPULATION</small><b>${number(s.workforce.population)}M</b></div><div class="stat"><small>GDP</small><b>${money(g.gdp)}</b></div><div class="stat"><small>STABILITY</small><b>${Math.round(g.stability)}%</b></div><div class="stat"><small>UNEMPLOYMENT</small><b>${rate(g.unemployment)}</b></div><div class="stat"><small>WORLD TENSION</small><b>${Math.round(w.worldTension)}%</b></div>`}
function mapOverlay(){let s=state(),w=world(),svg='';if(!s||!(w.mode==='Military'||sdk.activeWars(2).length))return '';
 let map=new Map(sdk.getProvinces().map(p=>[p.id,p]));for(const war of sdk.activeWars(2)){
  const enemy=war.a===2?war.b:war.a,f=activeFront(enemy),op=orders[f.order];const front=sdk.getProvinces().filter(p=>control(p)===2&&p.neighbors.some(id=>control(map.get(id))===enemy));
  if(!front.length)continue;const cx=front.reduce((a,p)=>a+p.x,0)/front.length,cy=front.reduce((a,p)=>a+p.y,0)/front.length;
  const target=f.order==='capital'?map.get(sdk.getDefs()[enemy].capitalProvince):f.objective?map.get(f.objective):sdk.getProvinces().filter(p=>p.country===enemy).sort((a,b)=>Math.hypot(a.x-cx,a.y-cy)-Math.hypot(b.x-cx,b.y-cy))[0];
  if(!target)continue;
  const tone=f.order==='hold'?'#9cbcb1':f.order==='withdraw'?'#d7c095':'#e9ad83';
  svg+=`<g pointer-events="none"><path d="M${cx} ${cy}Q${(cx+target.x)/2} ${Math.min(cy,target.y)-34} ${target.x} ${target.y}" fill="none" stroke="${tone}" stroke-width="3.4" stroke-dasharray="${f.order==='hold'?'4 9':'10 5'}" opacity=".87"/><circle cx="${target.x}" cy="${target.y}" r="19" stroke="${tone}" stroke-width="2" fill="none" stroke-dasharray="4 5"/><text x="${cx+8}" y="${cy-17}" font-size="12" font-weight="800" fill="#fbe3c2" stroke="#1c2827" stroke-width="3.5" paint-order="stroke">${ESC(op?.title||'Strategic directive')}</text></g>`;
 }
 return svg
}
function hud(){const s=state(),g=game(),e=$('statebrief');if(!s||!e)return;
 if(sdk.getSelected()!==2)return;
 const warning=g.militaryLoyalty<36?' · ⚠ Military dissatisfaction':s.fiscal.bankRisk>72?' · ⚠ Bank instability':'';
 let x=e.querySelector('.state-extra');if(!x){x=document.createElement('div');x.className='brief-value state-extra';e.appendChild(x)}
 x.textContent='Population '+number(s.workforce.population)+'M · Unemployment '+rate(g.unemployment)+warning;
}
function afterRender(){const s=state();if(!s)return;document.body.dataset.alpha='070';const nav=$('nav');if(nav){nav.setAttribute('aria-label','Government departments');}
 if(s.pendingEvent&&game().crisis==='state070')registerEvent(s.pendingEvent);
}
function announce(text,kind='domestic'){log(text,kind);sdk.render()}
function commandAction(kind,cmd,a,b){const s=state(),g=game(),w=world();if(!gov())return notify('Executive decisions are unavailable while your faction is in opposition.');
 if(kind==='general'){const officer=general(cmd);if(!officer.hired)return;const incumbent=general(s.command.commander);if(incumbent.id===officer.id)return;
  s.command.commander=officer.id;g.militaryLoyalty=N(g.militaryLoyalty+(officer.loyalty-incumbent.loyalty)*.06);officer.prestige=N(officer.prestige+6);announce(officer.name+' appointed commander of the armed forces.','military');return;
 }
 if(kind==='hire'){const person=general(cmd);if(person.hired||g.treasury<9)return notify('Officer recruitment requires $9B.');g.treasury-=9;person.hired=true;announce(person.name+' joins the senior officer corps.','military');return}
 if(kind==='doctrine'){const name=['Balanced','Defensive','Mobile'][Number(cmd)];if(!name)return;s.command.doctrine=name;announce('Military doctrine adopted: '+name+'.','military');return}
 if(kind==='mobilize'){const name=['Professional','Reserve call-up','National mobilization'][Number(cmd)];if(!name)return;s.command.mobilization=name;announce('Military mobilization directive: '+name+'.','military');return}
 if(kind==='train'){if(!['Standard','Intensive'].includes(cmd))return;s.command.training=cmd;announce('The General Staff adopts '+cmd.toLowerCase()+' field training.','military');return}
 if(kind==='order'){const enemy=Number(cmd);if(!sdk.activeWars(2).some(z=>z.a===enemy||z.b===enemy)||!orders[a])return;const f=activeFront(enemy);f.order=a;f.lastSummary='Order received; field operations will adjust at the next weekly review.';announce('Strategic order to '+sdk.getDefs()[enemy].name+' front: '+orders[a].title+'.','military');return}
 if(kind==='frontgeneral'){const enemy=Number(cmd),person=general(a);if(!person.hired||!sdk.activeWars(2).some(z=>z.a===enemy||z.b===enemy))return;activeFront(enemy).general=person.id;announce(person.name+' takes command of the '+sdk.getDefs()[enemy].name+' front.','military');return}
 if(kind==='ministry'){if(!ministryPolicies[cmd]||!ministryPolicies[cmd][Number(a)])return;const policy=ministryPolicies[cmd][Number(a)][0];s.ministry[cmd]=policy;announce('Minister of '+ministers[cmd]+' instructed to prioritize '+policy.toLowerCase()+'.','domestic');return}
 if(kind==='budget'){const delta=Number(a);if(!Object.hasOwn(defaultBudget,cmd)||![-2,2].includes(delta))return;s.fiscal.budget[cmd]=N(s.fiscal.budget[cmd]+delta,4,34);announce('Public spending priority revised: '+budgetNames[cmd]+' to '+s.fiscal.budget[cmd]+'%.','economy');return}
 if(kind==='rate'){const delta=Number(a);let caps={corporateTax:[5,45],vat:[0,30],bankRate:[.5,20]};if(!Object.hasOwn(caps,cmd)||!Number.isFinite(delta)||Math.abs(delta)>2)return;s.fiscal[cmd]=Math.round(N(s.fiscal[cmd]+delta,...caps[cmd])*10)/10;announce('Fiscal directive: '+cmd+' adjusted to '+rate(s.fiscal[cmd])+'.','economy');return}
 if(kind==='law'){const law=laws[cmd],index=Number(a);if(!law||!Number.isInteger(index)||!law.options[index]||law.options[index]===s.legislation[cmd])return;
  let majority=(g.coalition||[]).reduce((sum,i)=>sum+(g.parties[i]?.seats||0),0),pressure=s.oppositionPressure,yes=Math.round(N(majority+((g.approval-50)*.33)-(pressure-25)*.21+(R()-.5)*20,20,190));let passed=yes>100;
  s.legislation.lastVote={bill:law.label+': '+law.options[index],yes,passed,at:g.hours};s.legislation.history.unshift(s.legislation.lastVote);s.legislation.history=s.legislation.history.slice(0,20);
  if(passed){s.legislation[cmd]=law.options[index];g.legitimacy=N(g.legitimacy+2);g.stability=N(g.stability+1);if(cmd==='constitution'){g.regime=law.options[index];g.countries[2].system=g.regime;g.stability=N(g.stability-2)}if(cmd==='press')g.legitimacy=N(g.legitimacy+(index===0?4:-3));if(cmd==='welfare')g.approval=N(g.approval+(index>0?2:0));}
  else{g.legitimacy=N(g.legitimacy-1.5);s.oppositionPressure=N(s.oppositionPressure+2)}
  announce((passed?'PARLIAMENT ADOPTS: ':'PARLIAMENT REJECTS: ')+law.label+' — '+law.options[index]+' ('+yes+' of 200 votes).','politics');return;
 }
 if(kind==='bond'){g.treasury+=20;g.debt+=24;s.fiscal.bankRisk=N(s.fiscal.bankRisk+3);announce('The treasury issues $24B in debt, raising $20B in liquidity.','economy');return}
 if(kind==='repay'){if(g.debt<20||g.treasury<20)return notify('Not enough debt or treasury reserves to repay $20B.');g.debt-=20;g.treasury-=20;s.fiscal.bankRisk=N(s.fiscal.bankRisk-3);announce('$20B of government debt repaid.','economy');return}
}
function handleAction(a){if(a==='save'){try{const g=game();g.version=70;localStorage.setItem('republic070',JSON.stringify(g));notify('Alpha 0.70 campaign saved on this browser.')}catch(err){notify('Campaign save unavailable in this browser.')}return true}
 if(a==='load'){try{const text=localStorage.getItem('republic070')||localStorage.getItem('republic050')||localStorage.getItem('republic030')||localStorage.getItem('republic020');if(!text){notify('No saved game on this device.');return true}const loaded=JSON.parse(text);if(![20,30,50,70].includes(loaded.version)){notify('Unsupported campaign format.');return true}sdk.replaceGame(loaded);notify('Campaign loaded and upgraded to Alpha 0.70.')}catch(err){console.error(err);notify('Could not load campaign.')}return true}
 if(a==='restart'){if(!window.confirm('Start a new campaign? Existing unsaved progress will be lost.'))return true;sdk.newGame();notify('New Alpha 0.70 campaign begun.');return true}
 if(a==='state:view:units'){state().command.viewUnits=!state().command.viewUnits;sdk.render();return true}
 if(a==='state:view:designer'){state().command.viewDesigner=!state().command.viewDesigner;sdk.render();return true}
 if(a==='state:view:factions'){state().viewFactions=!state().viewFactions;sdk.render();return true}
 if(a.startsWith('state:')){const [,kind,cmd,parm,extra]=a.split(':');commandAction(kind,cmd,parm,extra);return true}
 return false;
}
function chooseCrisis070(){// Watch for a resolved Alpha 0.70 modal; core crisis handler manages dismissal.
 const s=state();if(s.pendingEvent&&game().crisis!=='state070')confirmEventChoice();
}
function test(){let s=state(),g=game();return {version:g.version,week:s.weekCount,treasury:g.treasury,unemployment:g.unemployment,generals:s.generals.length,commander:general(s.command.commander).name,ministries:Object.keys(s.ministry).filter(x=>x!=='lastAction'),laws:s.legislation,fronts:Object.keys(s.command.fronts),population:s.workforce.population,bankRisk:s.fiscal.bankRisk}}
const plugin={ensure:init070,week,chooseTarget,blockAttack,battleChance,capture,panelFor,topStats,mapOverlay,hud,afterRender,handleAction,test,getState:state,forceCoefficient};
window.REPUBLIC070=plugin;
init070();sdk.render();
// Crisis actions are delegated to the legacy modal and choice engine; clear the pending flag after resolution.
document.addEventListener('click',ev=>{const t=ev.target.closest('[data-act^="crisis:"]');if(t&&state().pendingEvent){setTimeout(chooseCrisis070,0)}});
})();
