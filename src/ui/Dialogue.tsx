import { useEffect } from 'react';
import { botanistDialogue, scavengerDialogue, districtDialogue } from '../data/dialogues';
import { useGameStore } from '../core/store';
const socialChoices=[
 {id:'help' as const,label:'Proposer spontanément ton aide'},
 {id:'honest' as const,label:'Répondre franchement'},
 {id:'trade' as const,label:'Parler d’un échange équitable'},
 {id:'promise' as const,label:'Faire une promesse'},
 {id:'rude' as const,label:'Répondre sèchement'},
];
export function Dialogue() {
 const id=useGameStore(s=>s.dialogue); const apply=useGameStore(s=>s.applyChoice); const chooseNpc=useGameStore(s=>s.chooseNpc); const activeNpc=useGameStore(s=>s.activeNpc); const activeNpcLine=useGameStore(s=>s.activeNpcLine); const activeNpcMood=useGameStore(s=>s.activeNpcMood); const bonds=useGameStore(s=>s.npcBonds);
 const node=id?(botanistDialogue[id]??scavengerDialogue[id]??districtDialogue[id]):undefined;
 const isSocial=Boolean(id?.startsWith('personality_')&&activeNpc);
 useEffect(()=>{if(!node)return;const onKey=(event:KeyboardEvent)=>{if(['1','2','3'].includes(event.key)){const choice=node.choices[Number(event.key)-1];if(choice)apply(choice.effect,choice.next);}};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);},[node,apply]);
 if(!id||(!node&&!isSocial))return null;
 const bond=activeNpc?bonds[activeNpc]:null;
 return <div className="dialogue-backdrop"><section className="dialogue-panel"><div className="dialogue-kicker">RENCONTRE · RELATION {activeNpcMood?.toUpperCase()??'EN COURS'}</div><h2>{isSocial?`${activeNpc?.toUpperCase()} · ${activeNpc==='mara'?'Botaniste':activeNpc==='ilyes'?'Récupérateur':activeNpc==='nora'?'Marchande':activeNpc==='abel'?'Meunier':'Tavernière'}`:node?.speaker}</h2><p>{isSocial?activeNpcLine:node?.text}</p>{isSocial?<><div className="relationship-strip"><span>CONFIANCE <b>{bond?.trust??0}</b></span><span>RESPECT <b>{bond?.respect??0}</b></span><span>RENCONTRES <b>{bond?.timesMet??0}</b></span></div><div className="choices">{socialChoices.map((choice,index)=><button key={choice.id} onClick={()=>chooseNpc(choice.id)}><span>{index+1}</span>{choice.label}</button>)}{activeNpc==='nora'&&<><button onClick={()=>apply('start_district_quest')}><span>6</span>Accepter la réparation du relais radio</button><button onClick={()=>apply('district_trade')}><span>7</span>Faire un échange pour 3 jetons</button></>}</div></>:<div className="choices">{node?.choices.map((choice,index)=><button key={choice.label} onClick={()=>apply(choice.effect,choice.next)}><span>{index+1}</span>{choice.label}</button>)}</div>}<small>LES PERSONNALITÉS RETIENNENT TES CHOIX · ÉCHAP POUR FERMER</small></section></div>;
}
