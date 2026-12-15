import { useMemo } from 'react';
import { useGameStore } from '../core/store';
import type { VillageKey, VillageWorld } from '../simulation/villages';
import { getRecruitmentPosts, getRecruitmentRecommendation, HIRING_SIGNING_BONUS, OFFICE_BUILD_COSTS } from '../simulation/villageEmployment';

const VILLAGES: readonly { id: VillageKey; tagline: string }[] = [
  { id: 'val_morne', tagline: 'Champs, teillage et plantes utiles' },
  { id: 'basse_rive', tagline: 'Moulin, textile, papier et marché' },
  { id: 'hautes_tiges', tagline: 'Construction biosourcée et artisanat' },
];
const PRIORITY_LABELS = ['EN PAUSE', 'HAUTE', 'NORMALE', 'BASSE'];
const WORKFORCE_LABELS: Record<string, string> = { unassigned: 'sans affectation', commuting: 'rejoint son poste', working: 'travaille', hauling: 'transporte', waiting_inputs: 'attend des matières', waiting_order: 'en attente de tâche', blocked: 'bloqué', paused: 'en pause', recovering: 'récupération', off_shift: 'hors service' };

export function EmploymentBoard({ community }: { community: VillageWorld }) {
  const constructOffice = useGameStore(state => state.constructEmploymentOffice);
  const hireResident = useGameStore(state => state.hireResidentForPost);
  const hireResidentAutomatically = useGameStore(state => state.hireResidentAutomatically);
  const setWorkPriority = useGameStore(state => state.setWorkPriority);

  const staff = useMemo(() => community.residents.filter(resident => resident.residentType !== 'itinerant'
    && resident.profession !== 'habitant' && resident.profession !== 'mendiant'), [community.residents]);

  return <section className="employment-board">
    <div className="employment-heading">
      <div>
        <div className="eyebrow">RESSOURCES HUMAINES · RECRUTEMENT · DÉLÉGATION</div>
        <h3>MAISONS DES MÉTIERS</h3>
      </div>
      <span className="employment-ai-status">GESTION AUTONOME · ACTIVE</span>
    </div>
    <p className="employment-intro">Construis un site de production, recrute un habitant et laisse la colonie fonctionner : l’intendant choisit le poste le plus utile, le salarié rejoint son bâtiment, récupère les matières, produit, livre et signale les blocages. Tu peux toujours imposer un métier ou modifier ses priorités.</p>
    <div className="employment-villages">
      {VILLAGES.map(({ id, tagline }) => {
        const settlement = community.settlements[id];
        const office = community.employmentOffices[id];
        const candidate = community.residents.find(resident => resident.village === id && resident.residentType === 'itinerant');
        const posts = getRecruitmentPosts(community, id);
        const recommendation = getRecruitmentRecommendation(community, id);
        const villageStaff = staff.filter(worker => worker.village === id);
        const workforceCounts = villageStaff.reduce((counts, worker) => { const state = worker.workforceState ?? (worker.workTask ? 'working' : 'waiting_order'); counts[state] = (counts[state] ?? 0) + 1; return counts; }, {} as Record<string, number>);
        const nextLevel = Math.min(3, office.level + 1);
        const nextCost = office.level >= 3 ? 0 : OFFICE_BUILD_COSTS[nextLevel];
        const beds = Math.max(0, settlement.housing - settlement.population);
        const availablePosts = posts.filter(entry => entry.remaining > 0).length;
        return <article
          className="employment-village"
          key={id}
          data-level={office.level}
          data-treasury={settlement.treasury}
          data-free-beds={beds}
        >
          <header>
            <div><b>{settlement.name}</b><small>{tagline}</small></div>
            <strong>{office.level === 0 ? 'NON CONSTRUITE' : `NIVEAU ${office.level}/3`}</strong>
          </header>
          <div className="employment-kpis">
            <span>Population <b>{settlement.population}</b></span>
            <span>Lits libres <b>{beds}</b></span>
            <span>Postes ouverts <b>{availablePosts}</b></span>
            <span>Caisse <b>{settlement.treasury.toFixed(0)} ƒ</b></span>
          </div>
          <button className="employment-build" disabled={office.level >= 3 || settlement.treasury < nextCost} onClick={() => constructOffice(id)}>
            {office.level === 0 ? `BÂTIR LA MAISON · ${nextCost} ƒ` : office.level >= 3 ? 'NIVEAU MAXIMAL' : `AGRANDIR · ${nextCost} ƒ`}
          </button>
          {office.level === 0
            ? <small className="employment-locked">Le bureau ajoute trois couchages au premier niveau et ouvre les candidatures. Il faut d’abord l’ériger.</small>
            : <>
              <div className="employment-candidate">
                <div><small>CANDIDAT ITINÉRANT</small><b>{candidate?.name ?? 'Aucun voyageur en attente'}</b></div>
                <span>{candidate ? `Ambition ${candidate.traits.ambition}/10 · sociabilité ${candidate.traits.sociability}/10` : `Prochaine arrivée : jour ${office.nextCandidateDay || '—'}`}</span>
              </div>
              {candidate && recommendation && <div className="employment-auto-recommendation">
                <div><small>MEILLEURE AFFECTATION AUTOMATIQUE</small><b>{recommendation.post.title} · {recommendation.post.workplace}</b><span>{recommendation.reason} Compatibilité du profil : {recommendation.skillFit.toFixed(1)}/10.</span></div>
                <button disabled={beds <= 0 || settlement.treasury < HIRING_SIGNING_BONUS} onClick={() => hireResidentAutomatically(id)}>
                  {beds <= 0 ? 'AGRANDIR LES LOGEMENTS' : settlement.treasury < HIRING_SIGNING_BONUS ? 'CAISSE INSUFFISANTE' : `RECRUTER ET AFFECTER · ${HIRING_SIGNING_BONUS} ƒ`}
                </button>
              </div>}
              <div className="employment-posts">
                {posts.map(({ post, assigned, remaining }) => <div
                  className="employment-post"
                  key={post.id}
                  data-post-remaining={remaining}
                >
                  <div className="employment-post-title"><b>{post.title}</b><small>{assigned}/{post.capacity + Math.max(0, office.level - 1)} affecté(s) · {post.weeklyWage} ƒ/sem.</small></div>
                  <span>{post.description}</span>
                  <small className="employment-learning">À découvrir : {post.learning}</small>
                  <button
                    data-recruitment-disabled-reason={
                      !candidate ? 'no-candidate'
                        : remaining <= 0 ? 'post-full'
                          : beds <= 0 ? 'no-housing'
                            : settlement.treasury < HIRING_SIGNING_BONUS ? 'insufficient-funds'
                              : 'ready'
                    }
                    disabled={!candidate || remaining <= 0 || beds <= 0 || settlement.treasury < HIRING_SIGNING_BONUS}
                    onClick={() => hireResident(id, post.id)}
                  >
                    {!candidate ? 'ATTENDRE UN CANDIDAT' : remaining <= 0 ? 'POSTE POURVU' : beds <= 0 ? 'AUCUN LOGEMENT LIBRE' : `RECRUTER · PRIME ${HIRING_SIGNING_BONUS} ƒ`}
                  </button>
                </div>)}
              </div>
            </>}
          <div className="employment-staff">
            <div className="eyebrow">INTENDANCE · {villageStaff.length} SALARIÉS · {workforceCounts.working ?? 0} EN SERVICE · {workforceCounts.hauling ?? 0} EN TRANSPORT</div>
            {villageStaff.map(worker => <label key={worker.id}>
              <span>{worker.name}<small>{worker.profession.replaceAll('_', ' ')} · niv. {worker.professionLevel ?? 1} · {WORKFORCE_LABELS[worker.workforceState ?? (worker.workTask ? 'working' : 'waiting_order')]}{worker.workforceReason ? ` · ${worker.workforceReason}` : ''}</small></span>
              <select aria-label={`Priorité de travail de ${worker.name}`} value={worker.workPriority ?? 2} onChange={event => setWorkPriority(worker.id, Number(event.target.value))}>
                {PRIORITY_LABELS.map((label, value) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>)}
          </div>
        </article>;
      })}
    </div>
    <small className="employment-footnote">Les embauches convertissent un itinérant existant en résident permanent : population, logement, repas et paie hebdomadaire évoluent ensemble. Si le village n’a plus de voyageur, la caravane peut en amener un après quelques jours. L’intendant affecte automatiquement chaque nouvelle recrue au poste opérationnel qui répond le mieux aux besoins locaux ; les salariés gèrent ensuite leurs trajets, leurs matières, leur production et leurs livraisons. Les lots déjà engagés vont à leur terme si une commande est suspendue ou annulée.</small>
  </section>;
}
