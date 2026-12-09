/**
 * Module F : Mon Travail
 * Temps de révision, devoirs, projets, chronomètre de concentration réel
 * et historique des heures travaillées.
 */

import { useEffect, useMemo, useState } from 'react';
import { Clock, Pause, Play, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import type { WorkSession } from '../../types';
import { createSafeId, isValidDateStr, sanitizeText, validateNumber } from '../../utils/security';
import { formatDateFr, formatDuration, getTodayIso } from '../../utils/storage';
import {
  EmptyState,
  inputClassName,
  labelClassName,
  PageHeader,
  primaryBtnClassName,
  secondaryBtnClassName,
  SectionCard,
} from '../ui/CommonUI';

interface TravailModuleProps {
  sessions: WorkSession[];
  onChange: (next: WorkSession[]) => void;
}

export function TravailModule({ sessions, onChange }: TravailModuleProps) {
  // Chronomètre / Minuteur de concentration
  const [timerMode, setTimerMode] = useState<'libre' | 'pomodoro25' | 'focus50'>('pomodoro25');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);

  const [timerTitle, setTimerTitle] = useState('');
  const [timerSubject, setTimerSubject] = useState('');
  const [timerKind, setTimerKind] = useState<WorkSession['kind']>('revision');

  // Saisie manuelle
  const [mTitle, setMTitle] = useState('');
  const [mSubject, setMSubject] = useState('');
  const [mKind, setMKind] = useState<WorkSession['kind']>('revision');
  const [mMinutes, setMMinutes] = useState('45');
  const [mDate, setMDate] = useState(getTodayIso());
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning]);

  const targetSeconds =
    timerMode === 'pomodoro25' ? 25 * 60 : timerMode === 'focus50' ? 50 * 60 : null;

  const displaySeconds =
    targetSeconds !== null ? Math.max(0, targetSeconds - elapsedSeconds) : elapsedSeconds;

  const formatTimer = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) {
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const saveTimerSession = () => {
    const minutesWorked = Math.max(1, Math.round(elapsedSeconds / 60));
    const cleanTitle = sanitizeText(timerTitle, 120) || 'Session de concentration';
    const next: WorkSession = {
      id: createSafeId(),
      title: cleanTitle,
      subject: sanitizeText(timerSubject, 80) || 'Général',
      kind: timerKind,
      durationMinutes: minutesWorked,
      date: getTodayIso(),
      notes: '',
    };
    onChange([next, ...sessions]);
    setIsRunning(false);
    setElapsedSeconds(0);
    setTimerTitle('');
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeText(mTitle, 120);
    if (!clean) return setErrorMsg('Indiquez le titre de votre session.');
    if (!isValidDateStr(mDate)) return setErrorMsg('Date invalide.');
    setErrorMsg('');
    onChange([
      {
        id: createSafeId(),
        title: clean,
        subject: sanitizeText(mSubject, 80) || 'Général',
        kind: mKind,
        durationMinutes: Math.round(validateNumber(mMinutes, 1, 720, 30)),
        date: mDate,
        notes: '',
      },
      ...sessions,
    ]);
    setMTitle('');
  };

  const today = getTodayIso();
  const stats = useMemo(() => {
    const todayMin = sessions
      .filter((s) => s.date === today)
      .reduce((acc, s) => acc + s.durationMinutes, 0);
    const totalMin = sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    return { todayMin, totalMin };
  }, [sessions, today]);

  return (
    <div className="space-y-6 animate-panel-in">
      <PageHeader
        title="Mon Travail"
        subtitle="Chronomètre de concentration, sessions de révision, devoirs et projets."
      />

      {/* Chronomètre de concentration */}
      <section className="rounded-2xl bg-[#0B1120] text-white p-6 sm:p-8 border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="inline-flex rounded-xl bg-slate-900 p-1 border border-slate-800 mb-4">
              {(
                [
                  ['pomodoro25', 'Pomodoro 25 min'],
                  ['focus50', 'Session 50 min'],
                  ['libre', 'Chrono libre'],
                ] as const
              ).map(([mode, lbl]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setIsRunning(false);
                    setElapsedSeconds(0);
                    setTimerMode(mode);
                  }}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    timerMode === mode ? 'bg-violet-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <p className="font-mono-tabular text-5xl sm:text-6xl font-bold tracking-tight text-white">
              {formatTimer(displaySeconds)}
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Temps cumulé aujourd’hui : {formatDuration(stats.todayMin)} · Total général : {formatDuration(stats.totalMin)}
            </p>
          </div>

          <div className="w-full lg:w-96 space-y-3">
            <input
              type="text"
              maxLength={120}
              value={timerTitle}
              onChange={(e) => setTimerTitle(e.target.value)}
              placeholder="Sur quoi travaillez-vous ? (ex. Chapitre 3)"
              aria-label="Sujet de la session en cours"
              className="w-full min-h-[44px] rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                maxLength={80}
                value={timerSubject}
                onChange={(e) => setTimerSubject(e.target.value)}
                placeholder="Matière"
                aria-label="Matière"
                className="w-full min-h-[44px] rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
              />
              <select
                value={timerKind}
                onChange={(e) => setTimerKind(e.target.value as WorkSession['kind'])}
                aria-label="Type de travail"
                className="w-full min-h-[44px] rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
              >
                <option value="revision">Révision</option>
                <option value="devoir">Devoir</option>
                <option value="projet">Projet</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsRunning((r) => !r)}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500 cursor-pointer"
              >
                {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {isRunning ? 'Pause' : 'Démarrer'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setElapsedSeconds(0);
                }}
                aria-label="Réinitialiser le chronomètre"
                className="min-h-[44px] px-3.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={elapsedSeconds < 10}
                onClick={saveTimerSession}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-white text-slate-900 text-sm font-medium hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                <Save className="w-4 h-4" /> Enregistrer
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Ajout manuel */}
      <SectionCard title="Ajouter une session effectuée manuellement">
        <form onSubmit={handleManualSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div className="lg:col-span-2">
            <label htmlFor="w-title" className={labelClassName}>Activité</label>
            <input id="w-title" type="text" required maxLength={120} value={mTitle} onChange={(e) => setMTitle(e.target.value)} placeholder="Ex. Fiches de révision" className={inputClassName} />
          </div>
          <div>
            <label htmlFor="w-subj" className={labelClassName}>Matière</label>
            <input id="w-subj" type="text" maxLength={80} value={mSubject} onChange={(e) => setMSubject(e.target.value)} placeholder="Ex. Droit" className={inputClassName} />
          </div>
          <div>
            <label htmlFor="w-kind" className={labelClassName}>Type</label>
            <select id="w-kind" value={mKind} onChange={(e) => setMKind(e.target.value as WorkSession['kind'])} className={inputClassName}>
              <option value="revision">Révision</option>
              <option value="devoir">Devoir</option>
              <option value="projet">Projet</option>
            </select>
          </div>
          <div>
            <label htmlFor="w-min" className={labelClassName}>Durée (min)</label>
            <input id="w-min" type="number" min="1" max="720" required value={mMinutes} onChange={(e) => setMMinutes(e.target.value)} className={inputClassName} />
          </div>
          <div>
            <label htmlFor="w-date" className={labelClassName}>Date</label>
            <input id="w-date" type="date" value={mDate} onChange={(e) => setMDate(e.target.value)} className={inputClassName} />
          </div>
          <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-between gap-3">
            {errorMsg ? <p className="text-sm text-rose-700">{errorMsg}</p> : <span />}
            <button type="submit" className={primaryBtnClassName}>
              <Plus className="w-4 h-4" aria-hidden="true" /> Ajouter à l’historique
            </button>
          </div>
        </form>
      </SectionCard>

      {/* Historique */}
      {sessions.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="Aucune session de travail enregistrée"
          description="Lancez le chronomètre ci-dessus ou ajoutez manuellement vos heures de révision."
        />
      ) : (
        <SectionCard title="Historique des heures de travail" subtitle={`${sessions.length} session(s)`}>
          <ul className="divide-y divide-slate-100">
            {sessions.map((s) => (
              <li key={s.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{s.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {s.subject} · {s.kind === 'revision' ? 'Révision' : s.kind === 'devoir' ? 'Devoir' : 'Projet'} ·{' '}
                    <span className="font-mono-tabular">{formatDateFr(s.date)}</span>
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono-tabular text-sm font-semibold text-violet-700">
                    {formatDuration(s.durationMinutes)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onChange(sessions.filter((x) => x.id !== s.id))}
                    aria-label="Supprimer la session"
                    className={secondaryBtnClassName.replace('px-4 py-2.5', 'p-2 border-0')}
                  >
                    <Trash2 className="w-4 h-4 text-slate-400 hover:text-rose-700" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}
    </div>
  );
}
