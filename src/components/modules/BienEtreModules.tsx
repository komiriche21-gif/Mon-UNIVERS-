/**
 * Modules G (Mes Loisirs), H (Mon Repos) et I (Mes Habitudes).
 */

import { useEffect, useMemo, useState } from 'react';
import { Check, Film, Flame, Moon, Pause, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { BreakSlot, HabitItem, LeisureItem, SleepRecord } from '../../types';
import { createSafeId, isValidDateStr, isValidTimeStr, sanitizeText, validateNumber } from '../../utils/security';
import { formatDateFr, formatDuration, FRENCH_DAYS_SHORT, getTodayIso, getWeekDates } from '../../utils/storage';
import {
  EmptyState,
  inputClassName,
  labelClassName,
  PageHeader,
  primaryBtnClassName,
  SectionCard,
} from '../ui/CommonUI';

/* ============================================================================
   MODULE G : MES LOISIRS
   ============================================================================ */
interface LoisirsModuleProps {
  items: LeisureItem[];
  onChange: (next: LeisureItem[]) => void;
}

export function LoisirsModule({ items, onChange }: LoisirsModuleProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<LeisureItem['category']>('Sortie');
  const [plannedDate, setPlannedDate] = useState(getTodayIso());
  const [notes, setNotes] = useState('');
  const [filterCat, setFilterCat] = useState<string>('Toutes');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeText(title, 120);
    if (!clean) return;
    onChange([
      {
        id: createSafeId(),
        title: clean,
        category,
        plannedDate: isValidDateStr(plannedDate) ? plannedDate : getTodayIso(),
        status: 'a_faire',
        notes: sanitizeText(notes, 400, true),
      },
      ...items,
    ]);
    setTitle('');
    setNotes('');
  };

  const cycleStatus = (id: string) => {
    const order: LeisureItem['status'][] = ['a_faire', 'en_cours', 'termine'];
    onChange(
      items.map((it) => {
        if (it.id !== id) return it;
        const nextIdx = (order.indexOf(it.status) + 1) % order.length;
        return { ...it, status: order[nextIdx] };
      })
    );
  };

  const statusText: Record<LeisureItem['status'], string> = {
    a_faire: 'À faire',
    en_cours: 'En cours',
    termine: 'Terminé',
  };

  const filtered = items.filter((it) => filterCat === 'Toutes' || it.category === filterCat);

  return (
    <div className="space-y-6 animate-panel-in">
      <PageHeader
        title="Mes Loisirs"
        subtitle="Activités, sorties, films, musique et moments de temps libre."
      />

      <SectionCard title="Ajouter un loisir ou une idée de sortie">
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div className="lg:col-span-2">
            <label htmlFor="l-title" className={labelClassName}>Titre</label>
            <input id="l-title" type="text" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Cinéma, Album à écouter, Match..." className={inputClassName} />
          </div>
          <div>
            <label htmlFor="l-cat" className={labelClassName}>Catégorie</label>
            <select id="l-cat" value={category} onChange={(e) => setCategory(e.target.value as LeisureItem['category'])} className={inputClassName}>
              <option value="Sortie">Sortie</option>
              <option value="Film">Film</option>
              <option value="Musique">Musique</option>
              <option value="Activité">Activité</option>
              <option value="Temps libre">Temps libre</option>
            </select>
          </div>
          <div>
            <label htmlFor="l-date" className={labelClassName}>Date souhaitée</label>
            <input id="l-date" type="date" value={plannedDate} onChange={(e) => setPlannedDate(e.target.value)} className={inputClassName} />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="l-notes" className={labelClassName}>Notes (optionnel)</label>
            <input id="l-notes" type="text" maxLength={400} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Avec qui, lieu, lien ou commentaire..." className={inputClassName} />
          </div>
          <div>
            <button type="submit" className={`${primaryBtnClassName} w-full`}>
              <Plus className="w-4 h-4" aria-hidden="true" /> Ajouter
            </button>
          </div>
        </form>
      </SectionCard>

      <div className="flex flex-wrap gap-1.5">
        {['Toutes', 'Sortie', 'Film', 'Musique', 'Activité', 'Temps libre'].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setFilterCat(c)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
              filterCat === c
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Film}
          title="Aucun loisir enregistré"
          description="Listez vos envies de sorties, films à voir, morceaux à écouter ou activités de détente."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((it) => (
            <SectionCard
              key={it.id}
              title={it.title}
              subtitle={`${it.category} · ${formatDateFr(it.plannedDate)}`}
              rightAction={
                <button
                  type="button"
                  onClick={() => onChange(items.filter((x) => x.id !== it.id))}
                  aria-label="Supprimer"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              }
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-slate-600">{it.notes || 'Aucune note particulière.'}</p>
                <button
                  type="button"
                  onClick={() => cycleStatus(it.id)}
                  className="min-h-[36px] px-3 py-1 rounded-lg border border-slate-300 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer shrink-0"
                >
                  {statusText[it.status]}
                </button>
              </div>
            </SectionCard>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   MODULE H : MON REPOS
   ============================================================================ */
interface ReposModuleProps {
  sleepRecords: SleepRecord[];
  breaks: BreakSlot[];
  sleepGoalHours: number;
  onSleepChange: (next: SleepRecord[]) => void;
  onBreaksChange: (next: BreakSlot[]) => void;
}

export function ReposModule({
  sleepRecords,
  breaks,
  sleepGoalHours,
  onSleepChange,
  onBreaksChange,
}: ReposModuleProps) {
  const [date, setDate] = useState(getTodayIso());
  const [bedtime, setBedtime] = useState('23:00');
  const [wakeTime, setWakeTime] = useState('07:00');
  const [quality, setQuality] = useState('4');

  const [breakLabel, setBreakLabel] = useState('');
  const [breakTime, setBreakTime] = useState('16:00');
  const [breakMinutes, setBreakMinutes] = useState('15');

  // Minuteur de pause réel
  const [pauseSecondsLeft, setPauseSecondsLeft] = useState(15 * 60);
  const [pauseRunning, setPauseRunning] = useState(false);

  useEffect(() => {
    if (!pauseRunning) return;
    const id = window.setInterval(() => {
      setPauseSecondsLeft((prev) => {
        if (prev <= 1) {
          setPauseRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [pauseRunning]);

  const computeSleepMinutes = (bed: string, wake: string): number => {
    const [bh, bm] = bed.split(':').map(Number);
    const [wh, wm] = wake.split(':').map(Number);
    let diff = wh * 60 + wm - (bh * 60 + bm);
    if (diff <= 0) diff += 24 * 60;
    return diff;
  };

  const addSleep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidDateStr(date) || !isValidTimeStr(bedtime) || !isValidTimeStr(wakeTime)) return;
    const durationMinutes = computeSleepMinutes(bedtime, wakeTime);
    onSleepChange([
      {
        id: createSafeId(),
        date,
        bedtime,
        wakeTime,
        durationMinutes,
        quality: Math.round(validateNumber(quality, 1, 5, 4)),
        notes: '',
      },
      ...sleepRecords,
    ]);
  };

  const addBreak = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeText(breakLabel, 80);
    if (!clean || !isValidTimeStr(breakTime)) return;
    onBreaksChange([
      ...breaks,
      {
        id: createSafeId(),
        label: clean,
        time: breakTime,
        durationMinutes: Math.round(validateNumber(breakMinutes, 5, 180, 15)),
        enabled: true,
      },
    ]);
    setBreakLabel('');
  };

  const avgMinutes = useMemo(() => {
    if (sleepRecords.length === 0) return null;
    return sleepRecords.reduce((acc, r) => acc + r.durationMinutes, 0) / sleepRecords.length;
  }, [sleepRecords]);

  return (
    <div className="space-y-6 animate-panel-in">
      <PageHeader
        title="Mon Repos"
        subtitle={`Suivi du sommeil (objectif : ${sleepGoalHours} h/nuit), pauses planifiées et minuteur de récupération.`}
      />

      {/* Minuteur de pause */}
      <div className="bg-[#0B1120] text-white rounded-2xl p-6 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-violet-300 font-medium">Minuteur de pause</p>
          <p className="mt-1 font-mono-tabular text-4xl font-bold">
            {String(Math.floor(pauseSecondsLeft / 60)).padStart(2, '0')}:
            {String(pauseSecondsLeft % 60).padStart(2, '0')}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {avgMinutes !== null
              ? `Durée moyenne de sommeil enregistrée : ${formatDuration(avgMinutes)}`
              : 'Prenez 10 à 15 minutes de pause loin des écrans entre vos sessions.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPauseRunning((r) => !r)}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 text-white text-sm font-medium hover:bg-violet-500 cursor-pointer"
          >
            {pauseRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {pauseRunning ? 'Pause' : 'Lancer 15 min'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPauseRunning(false);
              setPauseSecondsLeft(15 * 60);
            }}
            aria-label="Réinitialiser la pause"
            className="min-h-[44px] px-3.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionCard title="Enregistrer une nuit de sommeil">
          <form onSubmit={addSleep} className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="sl-date" className={labelClassName}>Date</label>
              <input id="sl-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClassName} />
            </div>
            <div>
              <label htmlFor="sl-qual" className={labelClassName}>Qualité (1 à 5)</label>
              <select id="sl-qual" value={quality} onChange={(e) => setQuality(e.target.value)} className={inputClassName}>
                <option value="5">5 / 5 · Très reposant</option>
                <option value="4">4 / 5 · Bon</option>
                <option value="3">3 / 5 · Moyen</option>
                <option value="2">2 / 5 · Agité</option>
                <option value="1">1 / 5 · Insuffisant</option>
              </select>
            </div>
            <div>
              <label htmlFor="sl-bed" className={labelClassName}>Heure de coucher</label>
              <input id="sl-bed" type="time" value={bedtime} onChange={(e) => setBedtime(e.target.value)} className={inputClassName} />
            </div>
            <div>
              <label htmlFor="sl-wake" className={labelClassName}>Heure de lever</label>
              <input id="sl-wake" type="time" value={wakeTime} onChange={(e) => setWakeTime(e.target.value)} className={inputClassName} />
            </div>
            <div className="col-span-2 flex justify-end pt-1">
              <button type="submit" className={primaryBtnClassName}>
                <Plus className="w-4 h-4" aria-hidden="true" /> Enregistrer la nuit
              </button>
            </div>
          </form>

          {sleepRecords.length === 0 ? (
            <p className="text-sm text-slate-500 mt-4">Aucune nuit enregistrée pour le moment.</p>
          ) : (
            <ul className="divide-y divide-slate-100 mt-5">
              {sleepRecords.slice(0, 7).map((r) => (
                <li key={r.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{formatDateFr(r.date)}</p>
                    <p className="text-xs text-slate-500 font-mono-tabular">
                      {r.bedtime} → {r.wakeTime} · Qualité {r.quality}/5
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular font-semibold text-violet-700">
                      {formatDuration(r.durationMinutes)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSleepChange(sleepRecords.filter((x) => x.id !== r.id))}
                      aria-label="Supprimer"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Planning de pauses quotidiennes">
          <form onSubmit={addBreak} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div className="sm:col-span-3">
              <label htmlFor="br-lbl" className={labelClassName}>Intitulé de la pause</label>
              <input id="br-lbl" type="text" required maxLength={80} value={breakLabel} onChange={(e) => setBreakLabel(e.target.value)} placeholder="Ex. Marche rapide, Goûter..." className={inputClassName} />
            </div>
            <div>
              <label htmlFor="br-time" className={labelClassName}>Heure</label>
              <input id="br-time" type="time" value={breakTime} onChange={(e) => setBreakTime(e.target.value)} className={inputClassName} />
            </div>
            <div>
              <label htmlFor="br-dur" className={labelClassName}>Durée (min)</label>
              <input id="br-dur" type="number" min="5" max="180" value={breakMinutes} onChange={(e) => setBreakMinutes(e.target.value)} className={inputClassName} />
            </div>
            <div>
              <button type="submit" className={`${primaryBtnClassName} w-full`}>
                <Plus className="w-4 h-4" aria-hidden="true" /> Ajouter
              </button>
            </div>
          </form>

          {breaks.length === 0 ? (
            <div className="mt-6 flex items-center gap-2 text-sm text-slate-500">
              <Moon className="w-4 h-4 text-slate-400" aria-hidden="true" />
              <span>Aucune pause programmée.</span>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 mt-5">
              {breaks.map((b) => (
                <li key={b.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{b.label}</p>
                    <p className="text-xs text-slate-500 font-mono-tabular">
                      {b.time} · {b.durationMinutes} min
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onBreaksChange(breaks.filter((x) => x.id !== b.id))}
                    aria-label="Supprimer la pause"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  );
}

/* ============================================================================
   MODULE I : MES HABITUDES
   ============================================================================ */
interface HabitudesModuleProps {
  habits: HabitItem[];
  onChange: (next: HabitItem[]) => void;
}

export function HabitudesModule({ habits, onChange }: HabitudesModuleProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<HabitItem['category']>('Lecture');
  const [dailyGoal, setDailyGoal] = useState('');

  const weekDates = useMemo(() => getWeekDates(getTodayIso()), []);
  const today = getTodayIso();

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeText(title, 100);
    if (!clean) return;
    onChange([
      ...habits,
      {
        id: createSafeId(),
        title: clean,
        category,
        dailyGoal: sanitizeText(dailyGoal, 80) || '1 fois par jour',
        completedDates: [],
      },
    ]);
    setTitle('');
    setDailyGoal('');
  };

  const toggleDate = (habitId: string, iso: string) => {
    onChange(
      habits.map((h) => {
        if (h.id !== habitId) return h;
        const exists = h.completedDates.includes(iso);
        return {
          ...h,
          completedDates: exists
            ? h.completedDates.filter((d) => d !== iso)
            : [...h.completedDates, iso],
        };
      })
    );
  };

  return (
    <div className="space-y-6 animate-panel-in">
      <PageHeader
        title="Mes Habitudes"
        subtitle="Lecture, révisions, sport et objectifs quotidiens sur la semaine en cours."
      />

      <SectionCard title="Créer une nouvelle habitude">
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div className="sm:col-span-2">
            <label htmlFor="hb-title" className={labelClassName}>Habitude</label>
            <input id="hb-title" type="text" required maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Lire 20 pages, Sport 30 min..." className={inputClassName} />
          </div>
          <div>
            <label htmlFor="hb-cat" className={labelClassName}>Domaine</label>
            <select id="hb-cat" value={category} onChange={(e) => setCategory(e.target.value as HabitItem['category'])} className={inputClassName}>
              <option value="Lecture">Lecture</option>
              <option value="Révisions">Révisions</option>
              <option value="Sport">Sport</option>
              <option value="Bien-être">Bien-être</option>
              <option value="Autre">Autre</option>
            </select>
          </div>
          <div>
            <label htmlFor="hb-goal" className={labelClassName}>Objectif</label>
            <input id="hb-goal" type="text" maxLength={80} value={dailyGoal} onChange={(e) => setDailyGoal(e.target.value)} placeholder="Ex. 20 min / jour" className={inputClassName} />
          </div>
          <div className="sm:col-span-4 flex justify-end">
            <button type="submit" className={primaryBtnClassName}>
              <Plus className="w-4 h-4" aria-hidden="true" /> Ajouter l’habitude
            </button>
          </div>
        </form>
      </SectionCard>

      {habits.length === 0 ? (
        <EmptyState
          icon={Flame}
          title="Aucune habitude suivie"
          description="Créez vos routines quotidiennes (lecture, révisions, sport) pour suivre votre régularité chaque semaine."
        />
      ) : (
        <SectionCard title="Suivi hebdomadaire" subtitle="Cochez chaque jour accompli">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-4 text-left font-medium">Habitude</th>
                  {weekDates.map((d, idx) => (
                    <th
                      key={d}
                      className={`py-2.5 px-2 text-center font-medium ${
                        d === today ? 'text-violet-700 font-semibold' : ''
                      }`}
                    >
                      <div>{FRENCH_DAYS_SHORT[idx]}</div>
                      <div className="font-mono-tabular text-[11px]">{d.slice(8)}</div>
                    </th>
                  ))}
                  <th className="py-2.5 pl-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {habits.map((h) => (
                  <tr key={h.id}>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-slate-900">{h.title}</p>
                      <p className="text-xs text-slate-500">
                        {h.category} · {h.dailyGoal}
                      </p>
                    </td>
                    {weekDates.map((iso) => {
                      const done = h.completedDates.includes(iso);
                      return (
                        <td key={iso} className="py-3 px-1.5 text-center">
                          <button
                            type="button"
                            onClick={() => toggleDate(h.id, iso)}
                            aria-label={`${h.title} le ${iso}`}
                            className={`w-9 h-9 rounded-xl border inline-flex items-center justify-center cursor-pointer transition-colors ${
                              done
                                ? 'bg-violet-700 border-violet-700 text-white'
                                : 'border-slate-300 bg-white hover:border-violet-600'
                            }`}
                          >
                            {done && <Check className="w-4 h-4" />}
                          </button>
                        </td>
                      );
                    })}
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => onChange(habits.filter((x) => x.id !== h.id))}
                        aria-label="Supprimer l’habitude"
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}
    </div>
  );
}
