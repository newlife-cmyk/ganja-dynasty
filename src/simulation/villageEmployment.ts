import type { Material, Profession, Resident, VillageKey, VillageWorld } from './villages';
import { buildResidentJourney, getResidentWorkPoint, RESIDENT_WORK_POINTS } from './residentTravel';

export type WorkSkill = 'agriculture' | 'botanique' | 'transformation' | 'meunerie' | 'boulangerie' | 'textile' | 'construction' | 'artisanat' | 'commerce' | 'logistique';

export const BASSE_RIVE_COURIER_POST_ID = 'br-coursier' as const;

export interface RecruitmentPost {
  id: string;
  village: VillageKey;
  title: string;
  profession: Profession;
  workplace: string;
  skill: WorkSkill;
  capacity: number;
  weeklyWage: number;
  description: string;
  learning: string;
}

export const RECRUITMENT_POSTS: readonly RecruitmentPost[] = [
  { id: 'vm-cultivateur', village: 'val_morne', title: 'Aide-cultivateur', profession: 'cultivateur', workplace: 'Champs des Tiges', skill: 'agriculture', capacity: 3, weeklyWage: 4, description: 'Entretien des cultures, récolte et rotation des parcelles.', learning: 'Cycle de culture, sols, semences et gestion de l’eau.' },
  { id: 'vm-carrier', village: 'val_morne', title: 'Cantonnier·ère', profession: 'carrier', workplace: 'Route des Villages', skill: 'construction', capacity: 2, weeklyWage: 5, description: 'Entretient les chemins et contribue aux approvisionnements en pierre.', learning: 'Accès routier, maintenance, distance et coût logistique.' },
  { id: 'vm-teilleur', village: 'val_morne', title: 'Teilleur·euse', profession: 'teilleur', workplace: 'Teilleuse des Tiges', skill: 'transformation', capacity: 2, weeklyWage: 5, description: 'Sépare les fibres, la chènevotte et les poussières.', learning: 'Teillage, coproduits et bilan de matière.' },
  { id: 'vm-herboriste', village: 'val_morne', title: 'Herboriste', profession: 'herboriste', workplace: 'Jardin des Simples', skill: 'botanique', capacity: 2, weeklyWage: 4, description: 'Prépare savon et baume à partir des intrants disponibles.', learning: 'Botanique, formulation, hygiène et étiquetage.' },
  { id: 'br-tavernier', village: 'basse_rive', title: 'Aide-tavernier·ère', profession: 'tavernier', workplace: 'Taverne du Pont', skill: 'commerce', capacity: 2, weeklyWage: 4, description: 'Prépare le service et contribue à l’approvisionnement en repas.', learning: 'Service, demande locale, hygiène et gestion des réserves.' },
  { id: 'br-papetier', village: 'basse_rive', title: 'Papetier·ère', profession: 'papetier', workplace: 'Papeterie des Berges', skill: 'transformation', capacity: 2, weeklyWage: 5, description: 'Valorise chènevotte et poussières en papier.', learning: 'Pulpage, eau, fibres et gestion des résidus.' },
  { id: 'br-meunier', village: 'basse_rive', title: 'Meunier·ère', profession: 'meunier', workplace: 'Moulin des Fibres', skill: 'meunerie', capacity: 2, weeklyWage: 4, description: 'Transforme les céréales en farine.', learning: 'Mouture, rendement et réserves alimentaires.' },
  { id: 'br-boulanger', village: 'basse_rive', title: 'Boulanger·ère', profession: 'boulanger', workplace: 'Four des Berges', skill: 'boulangerie', capacity: 2, weeklyWage: 4, description: 'Produit du pain selon les réserves de farine.', learning: 'Recette, cuisson, conservation et sécurité alimentaire.' },
  { id: 'br-fileuse', village: 'basse_rive', title: 'Fileur·euse', profession: 'fileuse', workplace: 'Atelier du Fil', skill: 'textile', capacity: 2, weeklyWage: 4, description: 'Transforme la fibre en fil.', learning: 'Préparation des fibres, filage et qualité.' },
  { id: 'br-tisserand', village: 'basse_rive', title: 'Tisserand·e', profession: 'tisserand', workplace: 'Métier à Tisser', skill: 'textile', capacity: 2, weeklyWage: 5, description: 'Tisse le fil en toile.', learning: 'Chaîne, trame, métrage et pertes de production.' },
  { id: 'br-cordier', village: 'basse_rive', title: 'Cordier·ère', profession: 'cordier', workplace: 'Corderie', skill: 'transformation', capacity: 2, weeklyWage: 4, description: 'Torsade les fibres en cordage.', learning: 'Résistance, torsion et usages des cordes.' },
  { id: 'br-tailleur', village: 'basse_rive', title: 'Tailleur·euse', profession: 'tailleur', workplace: 'Atelier des Habits', skill: 'textile', capacity: 2, weeklyWage: 5, description: 'Confectionne des vêtements à partir de toile et de fil.', learning: 'Patronage, chutes textiles et réparation.' },
  { id: BASSE_RIVE_COURIER_POST_ID, village: 'basse_rive', title: 'Coursier·ère', profession: 'coursier', workplace: 'Marché du Chanvre', skill: 'logistique', capacity: 2, weeklyWage: 5, description: 'Achemine les marchandises entre les stocks et les lieux de travail.', learning: 'Organisation des tournées, réservations logistiques et livraison physique.' },
  { id: 'ht-macon', village: 'hautes_tiges', title: 'Maçon·ne chanvrelime', profession: 'macon', workplace: 'Chantier Chanvrelime', skill: 'construction', capacity: 2, weeklyWage: 5, description: 'Fabrique des blocs et isolants à partir des matières disponibles.', learning: 'Chaux, chènevotte, humidité et matériaux biosourcés.' },
  { id: 'ht-artisan', village: 'hautes_tiges', title: 'Artisan·e des panneaux', profession: 'artisan', workplace: 'Atelier des Panneaux', skill: 'artisanat', capacity: 2, weeklyWage: 5, description: 'Fabrique panneaux et éléments d’atelier.', learning: 'Conception, assemblage, qualité et réemploi.' },
  { id: 'ht-cultivateur', village: 'hautes_tiges', title: 'Cultivateur·rice des terrasses', profession: 'cultivateur', workplace: 'Terrasses de Chanvre', skill: 'agriculture', capacity: 2, weeklyWage: 4, description: 'Entretient les terrasses agricoles et leurs réserves.', learning: 'Agriculture en pente, eau et fertilité.' },
  { id: 'ht-marchand', village: 'hautes_tiges', title: 'Commis marchand', profession: 'marchand', workplace: 'Comptoir des Hauts', skill: 'commerce', capacity: 2, weeklyWage: 4, description: 'Surveille les besoins du marché et les réapprovisionnements.', learning: 'Prix, demande, stocks et commerce responsable.' },
];


interface WorkforceDemandProfile {
  outputs: readonly { good: Material; target: number }[];
  inputs?: readonly Material[];
}

const WORKFORCE_DEMAND: Readonly<Record<string, WorkforceDemandProfile>> = Object.freeze({
  'vm-cultivateur': { outputs: [{ good: 'tige_chanvre', target: 28 }, { good: 'ble', target: 18 }], inputs: ['chanvre_graine', 'compost', 'eau'] },
  'vm-carrier': { outputs: [{ good: 'pierre_calcaire', target: 12 }, { good: 'chaux', target: 8 }] },
  'vm-teilleur': { outputs: [{ good: 'fibre', target: 16 }, { good: 'chenevotte', target: 14 }, { good: 'poussiere_chanvre', target: 10 }], inputs: ['tige_chanvre'] },
  'vm-herboriste': { outputs: [{ good: 'savon', target: 8 }, { good: 'baume', target: 5 }], inputs: ['huile_chanvre', 'eau'] },
  'br-tavernier': { outputs: [{ good: 'pain', target: 16 }, { good: 'ration', target: 14 }] },
  'br-papetier': { outputs: [{ good: 'papier', target: 10 }], inputs: ['chenevotte', 'poussiere_chanvre', 'eau'] },
  'br-meunier': { outputs: [{ good: 'farine', target: 18 }], inputs: ['ble'] },
  'br-boulanger': { outputs: [{ good: 'pain', target: 24 }], inputs: ['farine', 'eau'] },
  'br-fileuse': { outputs: [{ good: 'fil', target: 18 }], inputs: ['fibre'] },
  'br-tisserand': { outputs: [{ good: 'toile', target: 12 }], inputs: ['fil'] },
  'br-cordier': { outputs: [{ good: 'corde', target: 10 }], inputs: ['fibre'] },
  'br-tailleur': { outputs: [{ good: 'vetement', target: 8 }], inputs: ['toile', 'fil'] },
  'ht-macon': { outputs: [{ good: 'bloc_chanvre', target: 12 }, { good: 'isolant_chanvre', target: 10 }], inputs: ['chenevotte', 'chaux', 'eau'] },
  'ht-artisan': { outputs: [{ good: 'panneau', target: 8 }, { good: 'manche_outil', target: 6 }, { good: 'element_charpente', target: 5 }], inputs: ['tige_chanvre', 'corde'] },
  'ht-cultivateur': { outputs: [{ good: 'tige_chanvre', target: 18 }, { good: 'ble', target: 14 }], inputs: ['chanvre_graine', 'compost', 'eau'] },
  'ht-marchand': { outputs: [{ good: 'vetement', target: 5 }, { good: 'savon', target: 5 }, { good: 'papier', target: 5 }] },
});

const WORKSITE_ROUTE_CACHE = new Map<string, boolean>();

function canCandidateReachPost(candidate: Resident, post: RecruitmentPost): boolean {
  const key = `${candidate.id}|${candidate.home}|${candidate.village}|${post.workplace}`;
  const cached = WORKSITE_ROUTE_CACHE.get(key);
  if (cached !== undefined) return cached;
  const prospectiveResident = { id: candidate.id, home: candidate.home, village: candidate.village, workplace: post.workplace };
  const workPoint = getResidentWorkPoint(prospectiveResident, [0, 0]);
  const reachable = Boolean(buildResidentJourney(prospectiveResident, workPoint));
  WORKSITE_ROUTE_CACHE.set(key, reachable);
  if (WORKSITE_ROUTE_CACHE.size > 256) WORKSITE_ROUTE_CACHE.delete(WORKSITE_ROUTE_CACHE.keys().next().value as string);
  return reachable;
}

export interface RecruitmentRecommendation {
  post: RecruitmentPost;
  assigned: number;
  remaining: number;
  score: number;
  skillFit: number;
  reason: string;
}

function candidateSkillFit(candidate: Resident, skill: WorkSkill): number {
  const traits = candidate.traits;
  const score = skill === 'agriculture' ? traits.patience * 0.8 + traits.honesty * 0.2
    : skill === 'botanique' ? traits.honesty * 0.7 + traits.patience * 0.3
      : skill === 'commerce' ? traits.sociability * 0.65 + traits.honesty * 0.35
        : skill === 'construction' ? traits.ambition * 0.65 + traits.patience * 0.35
          : skill === 'artisanat' ? traits.ambition * 0.6 + traits.honesty * 0.4
            : skill === 'boulangerie' ? traits.patience * 0.55 + traits.generosity * 0.45
              : skill === 'logistique' ? traits.sociability * 0.45 + traits.honesty * 0.35 + traits.patience * 0.20
                : traits.patience * 0.55 + traits.ambition * 0.45;
  return Math.max(0, Math.min(10, score));
}

function evaluateWorkforceDemand(world: VillageWorld, post: RecruitmentPost): { urgency: number; readiness: number; reason: string } {
  const settlement = world.settlements[post.village];
  const profile = WORKFORCE_DEMAND[post.id];
  if (!profile) return { urgency: 0, readiness: 0, reason: 'Pas encore de profil de demande configuré.' };
  const shortages = profile.outputs.map(({ good, target }) => ({
    good,
    deficit: Math.max(0, target - (settlement.stock[good] ?? 0)),
    ratio: Math.max(0, Math.min(1, (target - (settlement.stock[good] ?? 0)) / target)),
  })).sort((a, b) => b.ratio - a.ratio || a.good.localeCompare(b.good));
  const urgency = shortages.reduce((sum, item) => sum + item.ratio * 24, 0) / Math.max(1, shortages.length);
  const inputs = profile.inputs ?? [];
  const readyInputs = inputs.filter(good => (settlement.stock[good] ?? 0) > 0).length;
  const readiness = inputs.length ? readyInputs / inputs.length : 0.7;
  const mostNeeded = shortages[0];
  const reason = mostNeeded && mostNeeded.deficit > 0
    ? `Réserve basse : ${mostNeeded.good.replaceAll('_', ' ')} (${Math.max(0, Math.round((settlement.stock[mostNeeded.good] ?? 0)))} / ${mostNeeded.good ? profile.outputs.find(item => item.good === mostNeeded.good)?.target ?? 0 : 0}).`
    : 'Réserves proches des objectifs : renfort préventif.';
  return { urgency, readiness, reason };
}

/**
 * Ranks all operational, under-staffed work sites for the current candidate.
 * Selection is deterministic: demand first, then candidate fit, then post id.
 */
export function getRecruitmentRecommendation(world: VillageWorld, village: VillageKey): RecruitmentRecommendation | null {
  const candidate = world.residents.find(resident => resident.village === village && resident.residentType === 'itinerant');
  if (!candidate) return null;
  const candidates = getRecruitmentPosts(world, village)
    .filter(entry => entry.remaining > 0 && Boolean(RESIDENT_WORK_POINTS[entry.post.workplace]))
    .map(entry => {
      const demand = evaluateWorkforceDemand(world, entry.post);
      const skillFit = candidateSkillFit(candidate, entry.post.skill);
      const score = demand.urgency * 2.8 + demand.readiness * 6 + skillFit * 1.4
        + Math.min(entry.remaining, 2) * 1.5 - entry.post.weeklyWage * 0.2 - entry.assigned * 1.2;
      return { ...entry, score, skillFit, reason: demand.reason };
    })
    .sort((a, b) => b.score - a.score || b.skillFit - a.skillFit || a.post.id.localeCompare(b.post.id));
  // Walk the deterministic ranking until the best post has a complete home→work route.
  // The result is cached by resident/home/worksite so this isn't repeated on every UI render.
  const best = candidates.find(entry => canCandidateReachPost(candidate, entry.post));
  return best ? { post: best.post, assigned: best.assigned, remaining: best.remaining, score: Math.round(best.score * 100) / 100, skillFit: Math.round(best.skillFit * 10) / 10, reason: best.reason } : null;
}

export function hireItinerantAutomatically(input: VillageWorld, village: VillageKey, day: number): { world: VillageWorld; success: boolean; message: string; post?: RecruitmentPost; residentId?: string } {
  const recommendation = getRecruitmentRecommendation(input, village);
  if (!recommendation) return { world: input, success: false, message: 'Aucun poste opérationnel et libre ne correspond aux besoins du village.' };
  const result = hireItinerantForPost(input, village, recommendation.post.id, day);
  return { ...result, ...(result.success ? { post: recommendation.post } : {}) };
}

export const OFFICE_BUILD_COSTS = [0, 35, 55, 80] as const;
export const OFFICE_BED_BONUS = [0, 3, 1, 1] as const;
export const HIRING_SIGNING_BONUS = 3;
const ITINERANT_NAMES = ['Ariane', 'Basile', 'Coline', 'Dario', 'Éloi', 'Farah', 'Gabin', 'Héloïse', 'Imran', 'Joane', 'Kamel', 'Lison', 'Malo', 'Nour', 'Olympe', 'Pablo'];
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, Math.floor(value)));

export function getRecruitmentPosts(world: VillageWorld, village: VillageKey): { post: RecruitmentPost; assigned: number; remaining: number }[] {
  const office = world.employmentOffices?.[village];
  if (!office || office.level < 1) return [];
  return RECRUITMENT_POSTS.filter(post => post.village === village).map(post => {
    const assigned = world.residents.filter(resident => resident.village === village
      && resident.residentType !== 'itinerant'
      && (resident.employmentPostId === post.id
        || (resident.profession === post.profession && resident.workplace === post.workplace))).length;
    const capacity = post.capacity + Math.max(0, office.level - 1);
    return { post, assigned, remaining: Math.max(0, capacity - assigned) };
  });
}

export function buildRecruitmentOffice(input: VillageWorld, village: VillageKey, day = 1): { world: VillageWorld; success: boolean; message: string } {
  const world = JSON.parse(JSON.stringify(input)) as VillageWorld;
  const office = world.employmentOffices[village];
  if (!office) return { world, success: false, message: 'Village inconnu : chantier annulé.' };
  if (office.level >= 3) return { world, success: false, message: 'La Maison des Métiers est déjà au niveau maximal.' };
  const nextLevel = office.level + 1;
  const cost = OFFICE_BUILD_COSTS[nextLevel];
  const settlement = world.settlements[village];
  if (settlement.treasury < cost) return { world, success: false, message: `Caisse insuffisante : ${cost} jetons sont nécessaires.` };
  settlement.treasury = Math.round((settlement.treasury - cost) * 100) / 100;
  settlement.housing += OFFICE_BED_BONUS[nextLevel];
  office.level = nextLevel;
  const text = nextLevel === 1
    ? `${settlement.name} inaugure sa Maison des Métiers : le recrutement local est ouvert et ${OFFICE_BED_BONUS[nextLevel]} couchages sont aménagés.`
    : `${settlement.name} agrandit sa Maison des Métiers au niveau ${nextLevel} : nouveaux postes et un couchage supplémentaire.`;
  world.events.unshift({ id: world.nextEventId++, day, hour: 8, text, kind: 'build' });
  world.events = world.events.slice(0, 36);
  return { world, success: true, message: text };
}

export function hireItinerantForPost(input: VillageWorld, village: VillageKey, postId: string, day: number): { world: VillageWorld; success: boolean; message: string; residentId?: string } {
  const world = JSON.parse(JSON.stringify(input)) as VillageWorld;
  const settlement = world.settlements[village];
  const office = world.employmentOffices[village];
  const post = RECRUITMENT_POSTS.find(candidate => candidate.id === postId && candidate.village === village);
  if (!office || office.level < 1 || !post) return { world, success: false, message: 'Il faut une Maison des Métiers et un poste valide.' };
  if (!RESIDENT_WORK_POINTS[post.workplace]) return { world, success: false, message: `Le lieu de travail « ${post.workplace} » n’a pas encore de point d’accès navigable.` };
  if (settlement.housing <= settlement.population) return { world, success: false, message: 'Pas de lit libre : agrandis le logement avant de recruter.' };
  if (settlement.treasury < HIRING_SIGNING_BONUS) return { world, success: false, message: 'La caisse ne peut pas régler la prime d’installation.' };
  const candidate = world.residents.find(resident => resident.village === village && resident.residentType === 'itinerant');
  if (!candidate) return { world, success: false, message: 'Aucun voyageur disponible. Une nouvelle candidature arrivera avec la prochaine caravane.' };
  if (!canCandidateReachPost(candidate, post)) return { world, success: false, message: `Recrutement refusé : aucun trajet piéton sûr entre ${candidate.home} et ${post.workplace}.` };
  const available = getRecruitmentPosts(world, village).find(entry => entry.post.id === postId);
  if (!available || available.remaining <= 0) return { world, success: false, message: 'Ce poste est déjà pourvu. Choisis une autre spécialité.' };

  const talent = post.skill === 'agriculture' ? candidate.traits.patience
    : post.skill === 'botanique' ? candidate.traits.honesty
      : post.skill === 'commerce' || post.skill === 'logistique' ? candidate.traits.sociability
        : post.skill === 'construction' || post.skill === 'artisanat' ? candidate.traits.ambition
          : candidate.traits.patience + candidate.traits.ambition;
  const initialLevel = clamp(1 + Math.floor(talent / (post.skill === 'textile' || post.skill === 'transformation' ? 8 : 4)), 1, 4);
  const originalName = candidate.name;
  candidate.profession = post.profession;
  candidate.lifeStage = 'actif';
  candidate.residentType = 'permanent';
  candidate.workplace = post.workplace;
  // Keep the candidate's existing mapped dwelling until the hall has a real, connected door/nav link.
  candidate.employmentPostId = post.id;
  candidate.professionLevel = initialLevel;
  candidate.professionXp = 0;
  candidate.workPriority = 2;
  candidate.workforceState = 'commuting';
  candidate.workforceReason = `Contrat signé : rejoint automatiquement ${post.workplace} depuis ${candidate.home}.`;
  candidate.wallet = Math.round((candidate.wallet + HIRING_SIGNING_BONUS) * 100) / 100;
  candidate.lastEvent = `a rejoint ${settlement.name} comme ${post.title.toLowerCase()}`;
  candidate.activity = `découvre son nouveau poste à ${post.workplace}`;
  settlement.treasury = Math.round((settlement.treasury - HIRING_SIGNING_BONUS) * 100) / 100;
  settlement.population += 1;
  office.nextCandidateDay = Math.max(day + 7, office.nextCandidateDay ?? 0);
  const message = `${originalName} rejoint ${settlement.name} comme ${post.title} (niveau ${initialLevel}). La population passe à ${settlement.population}.`;
  world.events.unshift({ id: world.nextEventId++, day, hour: 8, text: message, kind: 'social' });
  world.events = world.events.slice(0, 36);
  return { world, success: true, message, residentId: candidate.id };
}

export function setResidentWorkPriority(input: VillageWorld, residentId: string, priority: number): { world: VillageWorld; success: boolean; message: string } {
  const world = JSON.parse(JSON.stringify(input)) as VillageWorld;
  const resident = world.residents.find(candidate => candidate.id === residentId);
  if (!resident || resident.residentType === 'itinerant' || resident.profession === 'habitant') {
    return { world, success: false, message: 'Cet habitant ne possède pas de poste de production.' };
  }
  const normalized = clamp(priority, 0, 3);
  resident.workPriority = normalized as 0|1|2|3;
  const labels = ['en pause', 'priorité haute', 'priorité normale', 'priorité basse'];
  resident.lastEvent = `consigne modifiée : ${labels[normalized]}`;
  return { world, success: true, message: `${resident.name} : ${labels[normalized]}.` };
}

export function advanceRecruitmentArrivals(world: VillageWorld, day: number, hour: number): void {
  if (hour !== 7) return;
  const arrivals: Resident[] = [];
  for (const village of ['val_morne', 'basse_rive', 'hautes_tiges'] as const) {
    const office = world.employmentOffices[village];
    if (!office || office.level < 1 || day < (office.nextCandidateDay ?? 0)) continue;
    if (world.residents.some(resident => resident.village === village && resident.residentType === 'itinerant')) continue;
    const nameIndex = Math.abs((day * 13 + village.length * 7) % ITINERANT_NAMES.length);
    const name = ITINERANT_NAMES[nameIndex];
    const id = `voyageur-${village}-${day}`;
    if (world.residents.some(resident => resident.id === id)) continue;
    const seed = day + village.length * 3;
    const traits = {
      patience: 3 + (seed * 7) % 8,
      generosity: 3 + (seed * 5) % 8,
      ambition: 3 + (seed * 3) % 8,
      sociability: 3 + (seed * 11) % 8,
      honesty: 3 + (seed * 13) % 8,
    };
    const workPlace = village === 'val_morne' ? 'Parvis de l’Abri - Val-Morne'
      : village === 'basse_rive' ? 'Soupe populaire - Basse-Rive'
        : 'Place du Belvédère - Hautes-Tiges';
    arrivals.push({
      id, name, village, profession: 'mendiant', lifeStage: 'actif', workplace: workPlace,
      home: village === 'val_morne' ? 'Abri du Voyageur' : village === 'basse_rive' ? 'Maison du Moulin' : 'Maison du Belvédère',
      residentType: 'itinerant', workforceState: 'unassigned', workforceReason: 'Voyageur sans contrat : en attente d’une proposition de travail.', traits,
      needs: { hunger: 30, rest: 24, social: 35, health: 100, clothing: 100 },
      activity: 'arrive avec la caravane et cherche du travail', mood: 'content', relationships: {},
      playerBond: { trust: 0, respect: 0, affinity: 0, meetings: 0, memory: [] }, meals: 0, workHours: 0,
      lastEvent: 'vient d’arriver et cherche une place dans le village', wallet: 0, unpaidWages: 0,
      clothingCycle: 2, secondHandGarmentsReceived: 0, professionLevel: 1, professionXp: 0, workPriority: 2,
    });
    office.nextCandidateDay = day + 7;
    world.events.unshift({ id: world.nextEventId++, day, hour, text: `${name} arrive à ${world.settlements[village].name} avec la caravane. La Maison des Métiers peut lui proposer un poste.`, kind: 'social' });
  }
  if (arrivals.length) {
    world.residents.push(...arrivals);
    world.events = world.events.slice(0, 36);
  }
}

export function awardProfessionExperience(resident: Resident, amount = 10): boolean {
  if (resident.residentType === 'itinerant' || resident.profession === 'habitant' || resident.profession === 'mendiant') return false;
  resident.professionLevel = clamp(resident.professionLevel ?? 1, 1, 10);
  resident.professionXp = Math.max(0, Math.floor(resident.professionXp ?? 0)) + amount;
  let leveledUp = false;
  while (resident.professionLevel < 10 && resident.professionXp >= resident.professionLevel * 100) {
    resident.professionXp -= resident.professionLevel * 100;
    resident.professionLevel += 1;
    leveledUp = true;
  }
  return leveledUp;
}
