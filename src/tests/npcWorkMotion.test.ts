import { describe, expect, it } from 'vitest';
import { createNpcWorkMotionBuffer, getNpcWorkCycleSeconds, getNpcWorkMotion } from '../simulation/npcWorkMotion';

const professions = ['cultivateur','teilleur','carrier','macon','meunier','pressier','papetier','fileuse','tisserand','cordier','tailleur','boulanger','tavernier','marchand','herboriste','artisan','habitant'];
const fields = ['cycle','leftArm','rightArm','leftElbow','rightElbow','torsoLean','torsoTwist','headPitch','headYaw','weightShift','impact'] as const;

describe('cycles de travail métiers', () => {
  it('produit des poses finies et bornées pour les 17 professions', () => {
    for (const profession of professions) {
      expect(getNpcWorkCycleSeconds(profession)).toBeGreaterThan(0);
      for (let frame=0;frame<=200;frame+=1) {
        const pose=getNpcWorkMotion(profession,frame/10,0.73);
        for (const field of fields) expect(Number.isFinite(pose[field]),`${profession}/${field}`).toBe(true);
        expect(Math.abs(pose.leftArm)).toBeLessThanOrEqual(0.8);
        expect(Math.abs(pose.rightArm)).toBeLessThanOrEqual(0.8);
        expect(pose.leftElbow).toBeGreaterThanOrEqual(0); expect(pose.leftElbow).toBeLessThanOrEqual(0.9);
        expect(pose.rightElbow).toBeGreaterThanOrEqual(0); expect(pose.rightElbow).toBeLessThanOrEqual(0.9);
        expect(pose.impact).toBeGreaterThanOrEqual(0); expect(pose.impact).toBeLessThanOrEqual(1);
      }
    }
  });
  it('réutilise le tampon de pose sans allouer un objet à chaque frame', () => {
    const buffer=createNpcWorkMotionBuffer();
    expect(getNpcWorkMotion('teilleur',0.7,0.4,buffer)).toBe(buffer);
    const first={...buffer};
    expect(getNpcWorkMotion('teilleur',1.15,0.4,buffer)).toBe(buffer);
    expect(buffer.cycle).not.toBe(first.cycle);
    expect(buffer).toEqual(getNpcWorkMotion('teilleur',1.15,0.4));
  });
  it('différencie les gestes du champ, du teillage, de la maçonnerie et du textile', () => {
    const field=getNpcWorkMotion('cultivateur',0.81,0.3);
    const teillage=getNpcWorkMotion('teilleur',0.81,0.3);
    const mason=getNpcWorkMotion('macon',0.81,0.3);
    const textile=getNpcWorkMotion('tisserand',0.81,0.3);
    expect(field).not.toEqual(teillage);expect(teillage).not.toEqual(mason);expect(mason).not.toEqual(textile);
    expect(getNpcWorkCycleSeconds('tisserand')).toBeLessThan(getNpcWorkCycleSeconds('cultivateur'));
  });
  it('boucle sans saut aux limites du cycle', () => {
    for (const profession of professions) {
      const period=getNpcWorkCycleSeconds(profession);
      const before=getNpcWorkMotion(profession,period-.001,.42);
      const after=getNpcWorkMotion(profession,period+.001,.42);
      for (const field of fields) expect(Math.abs(before[field]-after[field]),`${profession}/${field}`).toBeLessThan(0.04);
    }
  });
  it('neutralise les temps et phases invalides', () => {
    expect(getNpcWorkMotion('cultivateur',Number.NaN)).toEqual(getNpcWorkMotion('cultivateur',0));
    expect(getNpcWorkMotion('cultivateur',1,Number.NaN)).toEqual(getNpcWorkMotion('cultivateur',1,0));
  });
});
