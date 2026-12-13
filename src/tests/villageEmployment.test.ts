import { describe, expect, it } from 'vitest';
import { getVillageEconomyMetrics, initialVillageWorld, isVillageWorld, normalizeVillageWorld } from '../simulation/villages';
import { advanceRecruitmentArrivals, awardProfessionExperience, buildRecruitmentOffice, getRecruitmentPosts, getRecruitmentRecommendation, hireItinerantAutomatically, hireItinerantForPost, setResidentWorkPriority } from '../simulation/villageEmployment';

describe('Maison des Métiers and autonomous recruitment', () => {
  it('starts locked without changing population or housing', () => {
    const world = initialVillageWorld();
    expect(world.employmentOffices.val_morne.level).toBe(0);
    expect(world.settlements.val_morne.population).toBe(12);
    expect(isVillageWorld(world)).toBe(true);
  });

  it('builds the hall, charges the village treasury and creates real beds', () => {
    const before = initialVillageWorld();
    const result = buildRecruitmentOffice(before, 'val_morne', 4);
    expect(result.success).toBe(true);
    expect(result.world.employmentOffices.val_morne.level).toBe(1);
    expect(result.world.settlements.val_morne.treasury).toBe(45);
    expect(result.world.settlements.val_morne.housing).toBe(15);
    expect(result.world.settlements.val_morne.population).toBe(12);
    expect(result.world.settlements.val_morne.stock).toEqual(before.settlements.val_morne.stock);
    expect(isVillageWorld(result.world)).toBe(true);
  });

  it('recommends an operational worksite using local stock demand and the candidate profile', () => {
    const built = buildRecruitmentOffice(initialVillageWorld(), 'val_morne', 1).world;
    const recommendation = getRecruitmentRecommendation(built, 'val_morne');
    expect(recommendation).not.toBeNull();
    expect(recommendation?.remaining).toBeGreaterThan(0);
    expect(recommendation?.post.workplace).toBeTruthy();
    expect(recommendation?.reason).toMatch(/Réserve|proches/);
    expect(recommendation?.skillFit).toBeGreaterThanOrEqual(0);
    expect(recommendation?.skillFit).toBeLessThanOrEqual(10);
  });

  it('automatically hires for the highest-ranked operational post and sends the worker to it', () => {
    const built = buildRecruitmentOffice(initialVillageWorld(), 'val_morne', 1).world;
    const recommendation = getRecruitmentRecommendation(built, 'val_morne');
    const result = hireItinerantAutomatically(built, 'val_morne', 1);
    const worker = result.world.residents.find(resident => resident.id === 'leon-mendiant');
    expect(result.success).toBe(true);
    expect(result.post?.id).toBe(recommendation?.post.id);
    expect(worker?.residentType).toBe('permanent');
    expect(worker?.employmentPostId).toBe(recommendation?.post.id);
    expect(worker?.workplace).toBe(recommendation?.post.workplace);
    expect(worker?.workforceState).toBe('commuting');
    expect(worker?.workforceReason).toContain(recommendation?.post.workplace);
    expect(isVillageWorld(result.world)).toBe(true);
  });

  it('does not make automatic hires when the hall is absent or no candidate remains', () => {
    expect(hireItinerantAutomatically(initialVillageWorld(), 'val_morne', 1).success).toBe(false);
    const built = buildRecruitmentOffice(initialVillageWorld(), 'val_morne', 1).world;
    built.residents = built.residents.filter(resident => resident.id !== 'leon-mendiant');
    expect(getRecruitmentRecommendation(built, 'val_morne')).toBeNull();
    expect(hireItinerantAutomatically(built, 'val_morne', 1).success).toBe(false);
  });

  it('lets overcrowded Hautes-Tiges unlock one real bed with the first office level', () => {
    const built = buildRecruitmentOffice(initialVillageWorld(), 'hautes_tiges', 1).world;
    expect(built.settlements.hautes_tiges.housing).toBe(12);
    expect(built.settlements.hautes_tiges.housing - built.settlements.hautes_tiges.population).toBe(1);
    const hired = hireItinerantForPost(built, 'hautes_tiges', 'ht-macon', 1);
    expect(hired.success).toBe(true);
    expect(hired.world.settlements.hautes_tiges.population).toBe(12);
    expect(hired.world.settlements.hautes_tiges.housing).toBe(12);
    expect(isVillageWorld(hired.world)).toBe(true);
  });

  it('promotes an existing itinerant into a permanent employee without duplicating a person', () => {
    const built = buildRecruitmentOffice(initialVillageWorld(), 'val_morne', 1).world;
    const result = hireItinerantForPost(built, 'val_morne', 'vm-teilleur', 1);
    const worker = result.world.residents.find(resident => resident.id === 'leon-mendiant');
    expect(result.success).toBe(true);
    expect(worker?.residentType).toBe('permanent');
    expect(worker?.profession).toBe('teilleur');
    expect(worker?.workplace).toBe('Teilleuse des Tiges');
    expect(worker?.employmentPostId).toBe('vm-teilleur');
    expect(worker?.workforceState).toBe('commuting');
    expect(result.world.settlements.val_morne.population).toBe(13);
    expect(result.world.settlements.val_morne.housing).toBe(15);
    expect(result.world.residents.filter(resident => resident.village === 'val_morne' && resident.residentType === 'itinerant')).toHaveLength(0);
    expect(result.world.settlements.val_morne.treasury).toBe(42);
    expect(getVillageEconomyMetrics(result.world, 'val_morne').weeklyPayroll).toBeGreaterThan(getVillageEconomyMetrics(built, 'val_morne').weeklyPayroll);
    expect(isVillageWorld(result.world)).toBe(true);
  });


  it('exposes current road and tavern roles instead of hard-coding one employee', () => {
    const world = buildRecruitmentOffice(initialVillageWorld(), 'val_morne', 1).world;
    const roadPost = getRecruitmentPosts(world, 'val_morne').find(entry => entry.post.id === 'vm-carrier');
    const tavernWorld = buildRecruitmentOffice(initialVillageWorld(), 'basse_rive', 1).world;
    const tavernPost = getRecruitmentPosts(tavernWorld, 'basse_rive').find(entry => entry.post.id === 'br-tavernier');
    expect(roadPost?.assigned).toBe(1);
    expect(roadPost?.remaining).toBe(1);
    expect(tavernPost?.assigned).toBe(1);
    expect(tavernPost?.remaining).toBe(1);
  });

  it('rejects hiring without an office, a free bed, funds, a candidate or a vacancy', () => {
    const initial = initialVillageWorld();
    expect(hireItinerantForPost(initial, 'val_morne', 'vm-teilleur', 1).success).toBe(false);
    const built = buildRecruitmentOffice(initial, 'val_morne', 1).world;
    built.settlements.val_morne.housing = built.settlements.val_morne.population;
    expect(hireItinerantForPost(built, 'val_morne', 'vm-teilleur', 1).success).toBe(false);
    built.settlements.val_morne.housing += 1;
    built.settlements.val_morne.treasury = 0;
    expect(hireItinerantForPost(built, 'val_morne', 'vm-teilleur', 1).success).toBe(false);
    built.settlements.val_morne.treasury = 100;
    built.residents = built.residents.filter(resident => resident.id !== 'leon-mendiant');
    expect(hireItinerantForPost(built, 'val_morne', 'vm-teilleur', 1).success).toBe(false);
    expect(getRecruitmentPosts(built, 'val_morne').some(entry => entry.post.id === 'vm-teilleur' && entry.remaining === 1)).toBe(true);
  });

  it('brings a new travelling candidate after a recruitment gap', () => {
    const built = buildRecruitmentOffice(initialVillageWorld(), 'basse_rive', 1).world;
    const hired = hireItinerantForPost(built, 'basse_rive', 'br-papetier', 1).world;
    expect(hired.employmentOffices.basse_rive.nextCandidateDay).toBe(8);
    advanceRecruitmentArrivals(hired, 8, 7);
    const candidates = hired.residents.filter(resident => resident.village === 'basse_rive' && resident.residentType === 'itinerant');
    expect(candidates).toHaveLength(1);
    expect(candidates[0].id).toBe('voyageur-basse_rive-8');
    expect(hired.settlements.basse_rive.population).toBe(15);
    expect(isVillageWorld(hired)).toBe(true);
  });

  it('migrates workforce status additively without changing the save version', () => {
    const legacy = initialVillageWorld();
    const restored = normalizeVillageWorld(legacy);
    expect(restored.residents.find(resident => resident.id === 'oren')?.workforceState).toBe('waiting_order');
    expect(restored.residents.find(resident => resident.id === 'leon-mendiant')?.workforceState).toBe('unassigned');
    expect(isVillageWorld(restored)).toBe(true);
  });

  it('persists work priorities and profession progression through normalization', () => {
    const world = initialVillageWorld();
    const priority = setResidentWorkPriority(world, 'oren', 1);
    expect(priority.success).toBe(true);
    expect(priority.world.residents.find(resident => resident.id === 'oren')?.workPriority).toBe(1);
    const worker = priority.world.residents.find(resident => resident.id === 'oren')!;
    worker.professionLevel = 1;
    worker.professionXp = 0;
    for (let index = 0; index < 10; index += 1) awardProfessionExperience(worker, 10);
    expect(worker.professionLevel).toBe(2);
    expect(worker.professionXp).toBe(0);
    const restored = normalizeVillageWorld(priority.world);
    expect(restored.residents.find(resident => resident.id === 'oren')?.professionLevel).toBe(2);
    expect(isVillageWorld(restored)).toBe(true);
  });
});
