export type NpcId='mara'|'ilyes'|'nora'|'abel'|'sana';
export type Mood='calm'|'curious'|'wary'|'warm'|'irritated';
export interface NpcPersonality { id:NpcId; name:string; role:string; schedule:{start:number;end:number;activity:string;place:string}[]; traits:{patience:number;generosity:number;trust:number;ambition:number;sociability:number;honesty:number}; likes:string[]; dislikes:string[]; values:string; }
export interface NpcBond { trust:number; respect:number; affinity:number; timesMet:number; lastChoice:string; memory:string[]; }
export const npcPersonalities:Record<NpcId,NpcPersonality>={
 mara:{id:'mara',name:'Mara',role:'botaniste',schedule:[{start:6,end:12,activity:'soigne les cultures',place:'Serre 7'},{start:12,end:18,activity:'cherche des graines et des remèdes',place:'jardin communautaire'},{start:18,end:6,activity:'se repose',place:'Serre 7'}],traits:{patience:9,generosity:8,trust:6,ambition:5,sociability:6,honesty:9},likes:['entraide','nature','franchise'],dislikes:['gaspillage','menace'],values:'protéger le vivant',},
 ilyes:{id:'ilyes',name:'Ilyes',role:'récupérateur',schedule:[{start:6,end:11,activity:'fouille les décombres',place:'Zone Verte'},{start:11,end:14,activity:'revend ses trouvailles',place:'marché'},{start:14,end:20,activity:'répare son matériel',place:'atelier'},{start:20,end:6,activity:'se repose',place:'abri d’Ilyes'}],traits:{patience:4,generosity:5,trust:3,ambition:8,sociability:7,honesty:6},likes:['débrouille','échange','humour'],dislikes:['promesses_vides','autorité'],values:'ne dépendre de personne',},
 nora:{id:'nora',name:'Nora',role:'marchande',schedule:[{start:7,end:12,activity:'tient son étal',place:'marché'},{start:12,end:14,activity:'compte les stocks',place:'réserve'},{start:14,end:20,activity:'tient son étal',place:'marché'},{start:20,end:7,activity:'ferme boutique et se repose',place:'arrière-boutique'}],traits:{patience:6,generosity:4,trust:5,ambition:7,sociability:8,honesty:8},likes:['commerce_juste','fiabilité','infos'],dislikes:['retards','dettes'],values:'faire tourner le quartier',},
 abel:{id:'abel',name:'Abel',role:'meunier',schedule:[{start:5,end:12,activity:'fait tourner le moulin',place:'moulin de Basse-Rive'},{start:12,end:16,activity:'surveille la cuisson du pain',place:'boulangerie'},{start:16,end:5,activity:'récupère et se repose',place:'maison du meunier'}],traits:{patience:8,generosity:6,trust:7,ambition:4,sociability:5,honesty:9},likes:['travail','régularité','pain'],dislikes:['vol','gaspillage'],values:'nourrir les villages',},
 sana:{id:'sana',name:'Sana',role:'tavernière',schedule:[{start:7,end:10,activity:'prépare la salle et les repas',place:'Taverne du Pont'},{start:10,end:23,activity:'sert les habitants et les voyageurs',place:'Taverne du Pont'},{start:23,end:7,activity:'se repose',place:'logement au-dessus de la taverne'}],traits:{patience:7,generosity:7,trust:5,ambition:5,sociability:10,honesty:7},likes:['histoires','convivialité','musique'],dislikes:['bagarre','faim'],values:'garder la taverne ouverte à tous',},
};
export const defaultBonds=():Record<NpcId,NpcBond>=>Object.fromEntries((Object.keys(npcPersonalities) as NpcId[]).map(id=>[id,{trust:0,respect:0,affinity:0,timesMet:0,lastChoice:'',memory:[]}])) as unknown as Record<NpcId,NpcBond>;
export function npcActivityAt(personality:NpcPersonality,hour:number):{activity:string;place:string}{
  const h=((hour%24)+24)%24; const slot=personality.schedule.find(item=>item.start<item.end?h>=item.start&&h<item.end:h>=item.start||h<item.end);
  return slot?{activity:slot.activity,place:slot.place}:{activity:'occupe ses affaires',place:'dans le quartier'};
}
export function moodFor(personality:NpcPersonality,bond:NpcBond):Mood {
  const score=bond.trust*.45+bond.respect*.35+bond.affinity*.2+personality.traits.sociability*.3-personality.traits.trust*.15;
  if(score>=7)return 'warm'; if(score>=3)return 'curious'; if(score<=-5)return 'irritated'; if(score<0)return 'wary'; return 'calm';
}
export function meetNpc(bonds:Record<NpcId,NpcBond>,id:NpcId,hour=12):{bonds:Record<NpcId,NpcBond>;mood:Mood;line:string;personality:NpcPersonality;activity:{activity:string;place:string}} {
  const personality=npcPersonalities[id]; const next={...bonds,[id]:{...bonds[id],timesMet:bonds[id].timesMet+1}};
  const bond=next[id]; const mood=moodFor(personality,bond); const activity=npcActivityAt(personality,hour);
  const lines:Record<Mood,string>={
    warm:`${personality.name} te reconnaît et se détend. « Ça me fait plaisir de te revoir. Tu sais qu'on peut compter l'un sur l'autre. »`,
    curious:`${personality.name} t'observe avec intérêt. « On commence à se connaître. Qu'est-ce que tu viens chercher aujourd'hui ? »`,
    wary:`${personality.name} garde ses distances. « Je n'ai pas oublié notre dernière discussion. Qu'est-ce que tu veux ? »`,
    irritated:`${personality.name} croise les bras. « Tu as déjà eu ta chance. Il va falloir faire mieux que des paroles. »`,
    calm:`${personality.name} te salue. « Salut. La journée est longue, tu as besoin de quelque chose ? »`,
  };
  return {bonds:next,mood,line:`${lines[mood]} En ce moment, ${activity.activity} (${activity.place}).`,personality,activity};
}

const choiceTags:Record<NpcId,Record<'help'|'honest'|'trade'|'rude'|'promise',string>>={
  mara:{help:'entraide',honest:'franchise',trade:'gaspillage',rude:'menace',promise:'nature'},
  ilyes:{help:'débrouille',honest:'franchise',trade:'échange',rude:'autorité',promise:'promesses_vides'},
  nora:{help:'fiabilité',honest:'infos',trade:'commerce_juste',rude:'retards',promise:'dettes'},
  abel:{help:'travail',honest:'régularité',trade:'pain',rude:'vol',promise:'gaspillage'},
  sana:{help:'convivialité',honest:'histoires',trade:'musique',rude:'bagarre',promise:'convivialité'},
};
export function npcReaction(id:NpcId,choice:'help'|'honest'|'trade'|'rude'|'promise'):string{
  const p=npcPersonalities[id],tag=choiceTags[id][choice];
  if(p.likes.includes(tag))return `${p.name} apprécie : cela rejoint ce qui compte pour cette personne (${p.values}).`;
  if(p.dislikes.includes(tag))return `${p.name} se ferme : tu touches à quelque chose qu'elle n'aime pas (${tag.replaceAll('_',' ')}).`;
  return `${p.name} écoute, mais attend de voir si tes actes suivront tes paroles.`;
}

export function chooseNpcResponse(bonds:Record<NpcId,NpcBond>,id:NpcId,choice:'help'|'honest'|'trade'|'rude'|'promise'):Record<NpcId,NpcBond>{
  const p=npcPersonalities[id],old=bonds[id]; let trust=0,respect=0,affinity=0;
  const tag=choiceTags[id][choice];
  if(p.likes.includes(tag))affinity+=2; if(p.dislikes.includes(tag))affinity-=2;
  if(choice==='help'){trust=1+p.traits.generosity/5;respect=1;affinity+=1;}
  if(choice==='honest'){trust=1+p.traits.honesty/4;respect=2;affinity+=1;}
  if(choice==='trade'){trust=p.traits.honesty>=7?1:0;respect=1+p.traits.ambition/5;affinity+=1;}
  if(choice==='rude'){trust=-2-p.traits.patience/5;respect=-2;affinity=-2;}
  if(choice==='promise'){trust=p.traits.trust/5;respect=1;}
  const memory=[...old.memory,choice].slice(-8);
  return {...bonds,[id]:{...old,trust:Math.max(-20,Math.min(20,old.trust+trust)),respect:Math.max(-20,Math.min(20,old.respect+respect)),affinity:Math.max(-20,Math.min(20,old.affinity+affinity)),lastChoice:choice,memory}};
}

export function isNpcBonds(value:unknown):value is Record<NpcId,NpcBond>{
  if(!value||typeof value!=='object')return false;const source=value as Record<string,unknown>;
  return (Object.keys(npcPersonalities) as NpcId[]).every(id=>{const b=source[id] as NpcBond|undefined;return !!b&&Number.isFinite(b.trust)&&Number.isFinite(b.respect)&&Number.isFinite(b.affinity)&&Number.isInteger(b.timesMet)&&Array.isArray(b.memory);});
}
