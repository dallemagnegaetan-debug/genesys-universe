export const FACES={boost:['','','S','SA','AA','A'],setback:['','','F','F','M','M'],ability:['','S','S','SS','A','A','SA','AA'],difficulty:['','F','FF','M','M','M','MM','FM'],proficiency:['','S','S','SS','SS','A','SA','SA','SA','AA','AA','ST'],challenge:['','F','F','FF','FF','M','M','FM','FM','MM','MM','FD']};
export const LABELS={boost:'Bonus',setback:'Malus',ability:'Aptitude',difficulty:'Difficulté',proficiency:'Maîtrise',challenge:'Défi'};
export function pool(c,s,d,u=0,b=0,m=0,p=0){let a=Math.max(c,s)-Math.min(c,s), y=Math.min(c,s);for(let i=0;i<p;i++){if(a){a--;y++}else a++}let v=d,r=0;for(let i=0;i<u;i++){if(v){v--;r++}else v++}return {ability:a,proficiency:y,difficulty:v,challenge:r,boost:b,setback:m};}
export function tally(faces){let t={S:0,F:0,A:0,M:0,T:0,D:0};for(const face of faces)for(const x of face)t[x]++;return {success:t.S-t.F,advantage:Math.max(0,t.A-t.M),threat:Math.max(0,t.M-t.A),triumph:t.T,despair:t.D};}
export function spend(state,kind,cost){if(!Number.isInteger(cost)||cost<1||!['advantage','threat','triumph','despair'].includes(kind)||state[kind]<cost)return null;return {...state,[kind]:state[kind]-cost};}
export const OPTIONS=[
{id:'recover',label:'Récupérer 1 Stress',kind:'advantage',cost:1,auto:-1,combat:true},
{id:'ally',label:'Dé bonus au prochain allié',kind:'advantage',cost:1,combat:true},
{id:'notice',label:'Remarquer un détail utile',kind:'advantage',cost:1,combat:true},
{id:'maneuver',label:'Manœuvre gratuite (maximum 2 par tour)',kind:'advantage',cost:2,combat:true},
{id:'allychosen',label:'Dé bonus au prochain test d’un allié choisi',kind:'advantage',cost:2,combat:true},
{id:'targetmalus',label:'Dé malus au prochain test de la cible',kind:'advantage',cost:2,combat:true},
{id:'defense',label:'+1 défense jusqu’à la fin du prochain tour',kind:'advantage',cost:3,combat:true},
{id:'disarm',label:'Faire lâcher une arme à la cible',kind:'advantage',cost:3,combat:true,target:true},
{id:'upgrade',label:'Améliorer le prochain test d’un allié',kind:'triumph',cost:1,combat:true},
{id:'stress',label:'Subir 1 Stress',kind:'threat',cost:1,auto:1,combat:true},
{id:'cover',label:'Perdre le bénéfice d’une manœuvre',kind:'threat',cost:1,combat:true},
{id:'enemy',label:'Manœuvre gratuite pour un adversaire',kind:'threat',cost:2,combat:true},
{id:'malus',label:'Dé malus au prochain test du personnage ou d’un allié',kind:'threat',cost:2,combat:true},
{id:'prone',label:'Tomber à terre',kind:'threat',cost:3,combat:true},
{id:'ammo',label:'Arme à distance à court de munitions',kind:'despair',cost:1,combat:true,ranged:true},
{id:'harder',label:'Améliorer la difficulté du prochain test',kind:'despair',cost:1,combat:true},
...['advantage','threat','triumph','despair'].map((kind,i)=>({id:'free'+i,label:['Opportunité narrative','Complication narrative','Effet exceptionnel','Complication majeure'][i]+' (à convenir)',kind,cost:1}))];
export function options(context){let out=OPTIONS.filter(o=>(!o.combat||context.combat)&&(!o.ranged||context.ranged)&&(!o.target||context.target));for(const o of [...out])if(o.combat&&o.kind==='advantage')out.push({...o,id:o.id+'T',kind:'triumph',cost:1});else if(o.combat&&o.kind==='threat')out.push({...o,id:o.id+'D',kind:'despair',cost:1});if(context.combat&&context.success>0&&context.critical>0){out.push({id:'crit',label:'Blessure critique (si dégâts après encaissement)',kind:'advantage',cost:context.critical},{id:'critT',label:'Blessure critique (si dégâts après encaissement)',kind:'triumph',cost:1});}return out;}
