export interface QuestDefinition { id: string; title: string; description: string; objective: string; reward: string; }
export const quests: QuestDefinition[] = [
  { id: 'serre7_pompe', title: 'Le cœur de la serre', description: 'Mara cherche à remettre en route la pompe principale.', objective: 'Trouver la vanne près des cuves bleues.', reward: '+5 réputation Botanistes · +1 Débrouillardise' },
  { id: 'premiers_reperes', title: 'Prendre ses marques', description: 'Comprendre ce qui reste de la Serre 7.', objective: 'Explorer et récupérer une capsule de graines.', reward: '+1 Vivacité · quelques graines' },
  { id: 'district_relay', title: 'Le signal perdu', description: 'Nora cherche à rétablir le relais radio du quartier.', objective: 'Fabriquer un kit de réparation, puis rejoindre le relais au nord-est.', reward: '+2 réputation Réseau · +5 jetons' },
  { id: 'conquete_chanvriere', title: 'Le Bud conquérant', description: 'Tu arrives dans les terres du chanvre. Trois villages vivent de leurs cultures et de leurs ateliers. Tu peux les rallier par des pactes commerciaux, pas par la force.', objective: 'Financer et sceller un pacte avec Val-Morne, Basse-Rive et Hautes-Tiges depuis le panneau Villages.', reward: '+30 influence · alliance des trois villages · réputation Collectif' },
];
