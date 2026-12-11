export interface DialogueChoice { label: string; next?: string; effect?: 'accept_greenhouse' | 'thank_botanist' | 'decline' | 'help_scavenger' | 'decline_scavenger' | 'thank_scavenger' | 'district_trade' | 'start_district_quest'; }
export interface DialogueNode { speaker: string; text: string; choices: DialogueChoice[]; }
export const botanistDialogue: Record<string, DialogueNode> = {
  start: { speaker: 'Mara · Botaniste', text: "Par toutes les pousses… Tu m'entends ? Je t'ai trouvé au milieu des bacs. Tu n'es pas une plante ordinaire, n'est-ce pas ?", choices: [{ label: 'Je crois que je viens de me réveiller.', next: 'curious' }, { label: "Je cherche juste à sortir d'ici.", next: 'help' }] },
  curious: { speaker: 'Mara · Botaniste', text: "Alors on va éviter de te brusquer. La serre est condamnée, mais le système d'irrigation fonctionne encore. Tu pourrais m'aider à retrouver la vanne principale ?", choices: [{ label: 'D’accord. Je vais regarder.', effect: 'accept_greenhouse' }, { label: 'Pas maintenant.', effect: 'decline' }] },
  help: { speaker: 'Mara · Botaniste', text: "La porte nord est coincée. Si tu m'aides à remettre la pompe en route, je pourrai l'ouvrir. Et… je ne te retiendrai pas.", choices: [{ label: 'Marché conclu.', effect: 'accept_greenhouse' }, { label: 'Je vais me débrouiller.', effect: 'decline' }] },
  accepted: { speaker: 'Mara · Botaniste', text: 'La vanne est près des cuves bleues. Prends ton temps. Et méfie-toi du plancher, il est fragilisé.', choices: [{ label: 'Compris.', effect: 'thank_botanist' }] },
  declined: { speaker: 'Mara · Botaniste', text: "Je comprends. Tu viens à peine d'ouvrir les yeux. La serre ne va pas s'envoler.", choices: [{ label: 'À plus tard.' }] },
};
export const scavengerDialogue: Record<string, DialogueNode> = {
  ilyes_start: { speaker: 'Ilyes · Récupérateur', text: "Hé, doucement. Je ne sais pas ce que tu es, mais tu as l'air de tenir debout. Moi, je cherche de quoi réparer mon sac. Tu as trouvé quelque chose d'utile ?", choices: [{ label: 'Je peux te donner un coup de main.', effect: 'help_scavenger' }, { label: 'Je préfère garder mes trouvailles.', effect: 'decline_scavenger' }] },
  ilyes_helped: { speaker: 'Ilyes · Récupérateur', text: "Pas mal. Dans ce coin, un service rendu vaut plus qu'une poignée de billets. Si tu as besoin d'un tuyau sur le quartier, demande-moi.", choices: [{ label: 'Je retiens. À bientôt.', effect: 'thank_scavenger' }] },
  ilyes_declined: { speaker: 'Ilyes · Récupérateur', text: "Je comprends. On ne se connaît pas. Garde juste les yeux ouverts : tout ce qui brille dans cette serre n'est pas forcément récupérable.", choices: [{ label: 'Merci pour le conseil.' }] },
};
export const districtDialogue: Record<string, DialogueNode> = {
  district_vendor: { speaker: 'Nora · Marchande', text: 'Le relais au nord-est est mort depuis des semaines. Sans lui, les gens du quartier ne peuvent plus se coordonner. Si tu sais bricoler, j’ai peut-être du travail pour toi.', choices: [{ label: 'Je vais essayer de remettre le relais en marche.', effect: 'start_district_quest' }, { label: 'Payer 3 jetons pour un renseignement.', effect: 'district_trade' }, { label: 'Je repasserai.', }] },
  district_poor: { speaker: 'Nora · Marchande', text: 'Reviens quand tu auras quelques jetons. Ici, tout le monde compte ses pièces.', choices: [{ label: 'Compris.' }] },
};
