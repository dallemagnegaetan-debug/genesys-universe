import {FACES,LABELS,pool,tally,spend,options} from "./dice.mjs";

const NAMES={vig:"Vigueur",agi:"Agilité",int:"Intellect",rus:"Ruse",vol:"Volonté",pre:"Présence"};
const SKILLS=[["Athlétisme","vig"],["Résilience","vig"],["Bagarre","vig"],["Mêlée","vig"],["Coordination","agi"],["Discrétion","agi"],["Tir léger","agi"],["Tir lourd","agi"],["Pilotage","agi"],["Arcanes","int"],["Médecine","int"],["Mécanique","int"],["Informatique","int"],["Connaissances","int"],["Perception","rus"],["Survie","rus"],["Tromperie","rus"],["Magouilles","rus"],["Discipline","vol"],["Vigilance","vol"],["Coercition","vol"],["Divin","vol"],["Primal","rus"],["Charme","pre"],["Commandement","pre"],["Négociation","pre"],["Sang-froid","pre"]];
const SYMBOLS={advantage:"Avantage",threat:"Menace",triumph:"Triomphe",despair:"Désastre"};
const escapeHTML=(v)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const bounded=(v,min=0,max=99)=>Math.max(min,Math.min(max,Math.trunc(Number(v)||0)));
const fieldNumber=(f,value=0,max=999)=>new f.NumberField({initial:value,integer:true,min:0,max,required:true,nullable:false});
const fieldString=(f,value="")=>new f.StringField({initial:value,required:true,nullable:false});
const clones=(x)=>foundry.utils.deepClone(x);

Hooks.once("init",()=>{
  const f=foundry.data.fields;
  class Character extends foundry.abstract.TypeDataModel {
    static defineSchema(){
      return {
        origine:fieldString(f),carriere:fieldString(f),specialisation:fieldString(f),
        bio:fieldString(f),xp:fieldNumber(f),
        caracteristiques:new f.SchemaField(Object.fromEntries(Object.keys(NAMES).map(k=>[k,new f.NumberField({initial:2,integer:true,min:1,max:10})]))),
        competences:new f.ArrayField(new f.SchemaField({nom:fieldString(f),car:fieldString(f,"agi"),rang:fieldNumber(f,0,5),carriere:new f.BooleanField({initial:false})}),{initial:SKILLS.map(([nom,car])=>({nom,car,rang:0,carriere:false}))}),
        blessures:new f.SchemaField({value:fieldNumber(f),max:fieldNumber(f,12)}),
        stress:new f.SchemaField({value:fieldNumber(f),max:fieldNumber(f,12)}),
        encaissement:fieldNumber(f,2),defenseM:fieldNumber(f,0,4),defenseD:fieldNumber(f,0,4)
      };
    }
  }
  class Gear extends foundry.abstract.TypeDataModel {
    static defineSchema(){return {
      description:fieldString(f),competence:fieldString(f,"Tir lourd"),
      degats:fieldNumber(f,6),critique:fieldNumber(f,3,10),portee:fieldString(f,"Moyenne"),
      typeDegats:fieldString(f,"fixe"),palier:fieldNumber(f,1,5),activation:fieldString(f,"Passif"),
      coutStress:fieldNumber(f,2),difficulte:fieldNumber(f,2,5),options:fieldString(f)
    };}
  }
  Object.assign(CONFIG.Actor.dataModels,{personnage:Character,rival:Character,nemesis:Character});
  Object.assign(CONFIG.Item.dataModels,{arme:Gear,talent:Gear,pouvoir:Gear,equipement:Gear});
  const H=foundry.applications.api.HandlebarsApplicationMixin;
  const {ActorSheetV2,ItemSheetV2}=foundry.applications.sheets;
  class GUActorSheet extends H(ActorSheetV2){
    static DEFAULT_OPTIONS={
      classes:["gu","gu-sheet"],position:{width:850,height:760},window:{resizable:true},
      form:{submitOnChange:true,closeOnSubmit:false,handler:async function(e,form,data){
        const flat=data.object,updates={};
        for(const [key,value] of Object.entries(flat))if(!key.startsWith("skill."))updates[key]=value;
        const skills=clones(this.document.system.competences);
        for(const [key,value] of Object.entries(flat)){
          const m=key.match(/^skill\.(\d+)\.(nom|car|rang|carriere)$/);
          if(!m||!skills[Number(m[1])])continue;
          skills[Number(m[1])][m[2]]=m[2]==="rang"?bounded(value,0,5):m[2]==="carriere"?Boolean(value):value;
        }
        updates["system.competences"]=skills;
        await this.document.update(updates);
      }}
    };
    static PARTS={main:{template:"systems/genesys-universe/templates/actor.hbs"}};
    async _prepareContext(){
      const a=this.document,s=a.system;
      const groups=[["combat","Combat","arme"],["talents","Talents","talent"],["powers","Pouvoirs","pouvoir"],["inventory","Inventaire","equipement"]].map(([id,label,type])=>({id,label,type,items:a.items.contents.filter(it=>it.type===type).map(it=>({id:it.id,name:it.name,type:it.type,roll:["arme","pouvoir"].includes(it.type),summary:it.type==="arme"?"Dégâts "+it.system.degats+" · Critique "+it.system.critique+" · "+it.system.portee:it.system.description||it.system.activation}))}));
      return {actor:a,s,editable:this.isEditable,groups,tabs:[{id:"skills",label:"Compétences"},...groups,{id:"bio",label:"Historique"}],
        chars:Object.entries(NAMES).map(([key,label])=>({key,label,value:s.caracteristiques[key]})),
        skills:s.competences.map((sk,i)=>({...sk,i,dice:[...Array(Math.min(s.caracteristiques[sk.car]??2,sk.rang)).fill("proficiency"),...Array(Math.abs((s.caracteristiques[sk.car]??2)-sk.rang)).fill("ability")],choices:Object.entries(NAMES).map(([key,label])=>({key,label,selected:key===sk.car}))})),
        items:a.items.contents.map(it=>({id:it.id,name:it.name,type:it.type,s:it.system,roll:["arme","pouvoir"].includes(it.type)}))
      };
    }
    _onRender(...args){
      super._onRender(...args);
      const showTab=(id)=>{this._guTab=id;this.element.querySelectorAll("[data-panel]").forEach(p=>p.hidden=p.dataset.panel!==id);this.element.querySelectorAll("[data-tab]").forEach(b=>{b.classList.toggle("active",b.dataset.tab===id);b.setAttribute("aria-selected",String(b.dataset.tab===id));});};
      this.element.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.tab)));
      showTab(this._guTab||"skills");
      this.element.querySelectorAll("[data-gu]").forEach(el=>el.addEventListener("click",async ev=>{
        ev.preventDefault();
        const a=this.document,{gu,index,id,type}=el.dataset;
        if(gu==="roll")return rollDialog(a,a.system.competences[Number(index)]);
        if(gu==="itemroll")return rollDialog(a,null,a.items.get(id));
        if(!this.isEditable)return;
        if(gu==="portrait"){const Picker=foundry.applications.apps.FilePicker.implementation;return new Picker({type:"image",current:a.img,callback:path=>a.update({img:path})}).browse();}
        if(gu==="addskill")return a.update({"system.competences":[...clones(a.system.competences),{nom:"Nouvelle compétence",car:"agi",rang:0,carriere:false}]});
        if(gu==="delskill")return a.update({"system.competences":a.system.competences.filter((_,i)=>i!==Number(index))});
        if(gu==="additem")return a.createEmbeddedDocuments("Item",[{name:"Nouveau "+type,type}]);
        if(gu==="edititem")return a.items.get(id)?.sheet.render(true);
        if(gu==="delitem"){
          const yes=await foundry.applications.api.DialogV2.confirm({window:{title:"Supprimer ?"},content:"Supprimer cet objet ?"});
          if(yes)return a.items.get(id)?.delete();
        }
      }));
    }
  }
  class GUItemSheet extends H(ItemSheetV2){
    static DEFAULT_OPTIONS={classes:["gu","gu-item"],position:{width:560,height:620},form:{submitOnChange:true,closeOnSubmit:false,handler:async function(e,f,data){await this.document.update(data.object);}}};
    static PARTS={main:{template:"systems/genesys-universe/templates/item.hbs"}};
    async _prepareContext(){return {item:this.document,s:this.document.system};}
  }
  foundry.documents.collections.Actors.registerSheet("genesys-universe",GUActorSheet,{makeDefault:true});
  foundry.documents.collections.Items.registerSheet("genesys-universe",GUItemSheet,{makeDefault:true});
});

async function rollDialog(actor,skill,item){
  if(!actor.isOwner&&!game.user.isGM)return;
  const w=item?.system;
  skill=skill??actor.system.competences.find(x=>x.nom===w?.competence)??{nom:w?.competence||"Test",car:"agi",rang:0};
  const combat=item?.type==="arme", magic=item?.type==="pouvoir";
  const target=[...game.user.targets][0]?.actor;
  const ranged=combat&&w.portee!=="Engagée";
  const dist={"Engagée":2,"Courte":1,"Moyenne":2,"Longue":3,"Extrême":4};
  const difficulty=magic?w.difficulte:combat?(dist[w.portee]??2):2;
  const fields=[["d","Difficulté",difficulty],["u","Amélioration des dés difficiles",0],["p","Amélioration des dés positifs",0],["b","Dés bonus",0],["m","Dés malus",combat&&target?(ranged?target.system.defenseD:target.system.defenseM):0]];
  const rows=fields.map(([id,label,value])=>'<label>'+label+'<input name="'+id+'" type="number" min="0" max="10" value="'+value+'"></label>').join("");
  const ctxt=combat?"combat":"general";
  const opposite=combat?"general":"combat";
  const markup='<div class="gu-dialog"><p>'+escapeHTML(actor.name)+" : "+escapeHTML(skill.nom)+"</p>"+rows+'<label>Contexte<select name="context"><option value="'+ctxt+'">'+(combat?"Combat":"Général")+'</option><option value="'+opposite+'">'+(combat?"Général":"Combat")+"</option></select></label></div>";
  const values=await foundry.applications.api.DialogV2.wait({window:{title:skill.nom},content:markup,buttons:[{action:"roll",label:"Lancer",default:true,callback:(ev,btn)=>Object.fromEntries(new FormData(btn.form))},{action:"cancel",label:"Annuler",callback:()=>null}],rejectClose:false});
  if(!values||typeof values!=="object")return;
  const p=pool(actor.system.caracteristiques[skill.car]??2,skill.rang,bounded(values.d,0,10),bounded(values.u,0,10),bounded(values.b,0,10),bounded(values.m,0,10),bounded(values.p,0,10));
  const faces=[];
  for(const [kind,count] of Object.entries(p))for(let i=0;i<count;i++){
    const r=await new Roll("1d"+FACES[kind].length).evaluate();
    faces.push({kind,face:FACES[kind][r.total-1]});
  }
  const result=tally(faces.map(x=>x.face));
  if(magic)await actor.update({"system.stress.value":actor.system.stress.value+w.coutStress});
  const ctx={combat:values.context==="combat",ranged,target:!!target,success:result.success,critical:combat?w.critique:0};
  const opts=options(ctx);
  for(const it of actor.items){
    if(!it.system.options)continue;
    try{
      for(const o of JSON.parse(it.system.options)){
        if((o.skill&&o.skill!==skill.nom)||(o.success&&result.success<=0)||!Object.hasOwn(SYMBOLS,o.kind)||!Number.isInteger(o.cost)||o.cost<1)continue;
        opts.push({id:"custom-"+it.id+"-"+opts.length,label:String(o.label),kind:o.kind,cost:o.cost});
      }
    }catch{ui.notifications.warn("Options JSON invalides : "+it.name);}
  }
  const damage=combat&&result.success>0?w.degats+(w.typeDegats==="vigueur"?actor.system.caracteristiques.vig:0)+result.success:null;
  const state={actor:actor.uuid,target:target?.uuid??null,skill:skill.nom,item:item?.name??"",faces,result,remaining:{...result},opts,log:[],damage,applied:false};
  await ChatMessage.create({speaker:ChatMessage.getSpeaker({actor}),content:renderCard(state),flags:{"genesys-universe":{state}}});
}
function renderCard(s){
  const dice=s.faces.map(f=>'<span class="die '+f.kind+'" title="'+escapeHTML(LABELS[f.kind])+'">'+escapeHTML(f.face||"–")+"</span>").join("");
  const symbols=Object.keys(SYMBOLS).map(k=>"<span>"+SYMBOLS[k]+" : <b>"+s.remaining[k]+"</b></span>").join("");
  const items=Object.keys(SYMBOLS).filter(k=>s.remaining[k]>0).map(k=>"<h4>"+SYMBOLS[k]+"s</h4>"+s.opts.filter(o=>o.kind===k&&o.cost<=s.remaining[k]).map(o=>'<button data-gu-spend="'+escapeHTML(o.id)+'">'+o.cost+" · "+escapeHTML(o.label)+"</button>").join("")).join("");
  const damage=s.damage===null?"":'<p>Dégâts bruts : <b>'+s.damage+"</b> "+(s.target?'<button data-gu-damage '+(s.applied?"disabled":"")+">"+(s.applied?"Appliqués":"Appliquer à la cible")+"</button>":"")+"</p>";
  const log=s.log.map(v=>"<div>✓ "+escapeHTML(v)+"</div>").join("");
  return '<div class="gu-chat"><h3>'+escapeHTML(s.item||s.skill)+'</h3><div class="gu-dice">'+dice+"</div><h4>"+(s.result.success>0?"Réussite":"Échec")+"</h4><div class='gu-symbols'>"+symbols+"</div>"+damage+'<div class="gu-options">'+items+"</div>"+log+"<small>Effets narratifs soumis à validation du MJ.</small></div>";
}
const locks=new Set();
Hooks.on("renderChatMessageHTML",(message,html)=>{
  const root=html instanceof HTMLElement?html:html[0];
  if(!root||!message.getFlag("genesys-universe","state"))return;
  root.querySelectorAll("[data-gu-spend],[data-gu-damage]").forEach(b=>b.addEventListener("click",async()=>{
    if(locks.has(message.id))return;locks.add(message.id);
    try{
      const s=clones(message.getFlag("genesys-universe","state"));
      const actor=await fromUuid(s.actor);
      if(!actor||!message.isOwner||(!actor.isOwner&&!game.user.isGM))return ui.notifications.warn("Action réservée au propriétaire du jet ou au MJ.");
      if(b.hasAttribute("data-gu-damage")){
        if(s.applied||s.damage===null)return;
        const target=await fromUuid(s.target);
        if(!target?.isOwner)return ui.notifications.warn("Le MJ doit appliquer les dégâts.");
        const amount=Math.max(0,s.damage-target.system.encaissement);
        await target.update({"system.blessures.value":target.system.blessures.value+amount});
        s.applied=true;s.log.push(amount+" blessures à "+target.name);
      }else{
        const o=s.opts.find(x=>x.id===b.dataset.guSpend);
        if(!o)return;
        if(["threat","despair"].includes(o.kind)&&!game.user.isGM)return ui.notifications.warn("Le MJ dépense les symboles négatifs.");
        const next=spend(s.remaining,o.kind,o.cost);if(!next)return;
        if(o.auto){
          if(o.auto<0&&actor.system.stress.value===0)return ui.notifications.warn("Aucun Stress à récupérer.");
          await actor.update({"system.stress.value":Math.max(0,actor.system.stress.value+o.auto)});
        }
        s.remaining=next;
        s.log.push(o.cost+" "+SYMBOLS[o.kind]+" : "+o.label+(o.auto?"":" (effet manuel)"));
      }
      await message.update({content:renderCard(s),"flags.genesys-universe.state":s});
    }finally{locks.delete(message.id);}
  }));
});
