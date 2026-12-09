/**
 * Module B : Mon Campus
 * Centralise : Emploi du temps, Matières & Enseignants, Devoirs & Examens, Notes & Progrès.
 */

import { useMemo, useState } from 'react';
import { BookOpen, Check, GraduationCap, Plus, Search, Trash2 } from 'lucide-react';
import type { CourseSlot, GradeEntry, HomeworkItem, SubjectInfo } from '../../types';
import { createSafeId, isValidDateStr, isValidTimeStr, sanitizeText, validateNumber } from '../../utils/security';
import { formatDateFr, FRENCH_DAYS, getTodayIso } from '../../utils/storage';
import {
  EmptyState,
  inputClassName,
  labelClassName,
  PageHeader,
  primaryBtnClassName,
  SectionCard,
} from '../ui/CommonUI';

interface CampusModuleProps {
  courses: CourseSlot[];
  subjects: SubjectInfo[];
  homework: HomeworkItem[];
  grades: GradeEntry[];
  onCoursesChange: (next: CourseSlot[]) => void;
  onSubjectsChange: (next: SubjectInfo[]) => void;
  onHomeworkChange: (next: HomeworkItem[]) => void;
  onGradesChange: (next: GradeEntry[]) => void;
}

type CampusTab = 'emploi' | 'devoirs' | 'matieres' | 'notes';

export function CampusModule({
  courses,
  subjects,
  homework,
  grades,
  onCoursesChange,
  onSubjectsChange,
  onHomeworkChange,
  onGradesChange,
}: CampusModuleProps) {
  const [activeTab, setActiveTab] = useState<CampusTab>('emploi');
  const [search, setSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Formulaires par onglet
  const [cSubject, setCSubject] = useState('');
  const [cTeacher, setCTeacher] = useState('');
  const [cDay, setCDay] = useState(0);
  const [cStart, setCStart] = useState('08:00');
  const [cEnd, setCEnd] = useState('10:00');
  const [cRoom, setCRoom] = useState('');

  const [sName, setSName] = useState('');
  const [sTeacher, setSTeacher] = useState('');
  const [sCoef, setSCoef] = useState('1');
  const [sNotes, setSNotes] = useState('');

  const [hTitle, setHTitle] = useState('');
  const [hSubject, setHSubject] = useState('');
  const [hType, setHType] = useState<'devoir' | 'examen' | 'projet'>('devoir');
  const [hDate, setHDate] = useState(getTodayIso());
  const [hPriority, setHPriority] = useState<'basse' | 'moyenne' | 'haute'>('moyenne');

  const [gSubject, setGSubject] = useState('');
  const [gTitle, setGTitle] = useState('');
  const [gScore, setGScore] = useState('');
  const [gMax, setGMax] = useState('20');
  const [gCoef, setGCoef] = useState('1');
  const [gDate, setGDate] = useState(getTodayIso());

  const today = getTodayIso();

  // Calcul réel de la moyenne générale sur 20 (uniquement s'il existe des notes)
  const generalAverage = useMemo(() => {
    if (grades.length === 0) return null;
    let totalWeighted = 0;
    let totalCoef = 0;
    for (const g of grades) {
      const normalizedOn20 = (g.score / g.maxScore) * 20;
      totalWeighted += normalizedOn20 * g.coefficient;
      totalCoef += g.coefficient;
    }
    return totalCoef > 0 ? totalWeighted / totalCoef : null;
  }, [grades]);

  const addCourse = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = sanitizeText(cSubject, 80);
    if (!subject) return setErrorMsg('Indiquez le nom du cours ou de la matière.');
    if (!isValidTimeStr(cStart) || !isValidTimeStr(cEnd) || cEnd <= cStart) {
      return setErrorMsg('Vérifiez les heures de début et de fin.');
    }
    setErrorMsg('');
    onCoursesChange([
      ...courses,
      {
        id: createSafeId(),
        subject,
        teacher: sanitizeText(cTeacher, 80),
        dayOfWeek: cDay,
        startTime: cStart,
        endTime: cEnd,
        room: sanitizeText(cRoom, 40),
      },
    ]);
    setCSubject('');
    setCTeacher('');
    setCRoom('');
  };

  const addSubject = (e: React.FormEvent) => {
    e.preventDefault();
    const name = sanitizeText(sName, 80);
    if (!name) return setErrorMsg('Indiquez le nom de la matière.');
    setErrorMsg('');
    onSubjectsChange([
      ...subjects,
      {
        id: createSafeId(),
        name,
        teacher: sanitizeText(sTeacher, 80),
        coefficient: validateNumber(sCoef, 0.5, 20, 1),
        notes: sanitizeText(sNotes, 400, true),
      },
    ]);
    setSName('');
    setSTeacher('');
    setSNotes('');
  };

  const addHomework = (e: React.FormEvent) => {
    e.preventDefault();
    const title = sanitizeText(hTitle, 120);
    if (!title) return setErrorMsg('Indiquez le titre du devoir ou de l’examen.');
    if (!isValidDateStr(hDate)) return setErrorMsg('Date limite invalide.');
    setErrorMsg('');
    onHomeworkChange([
      ...homework,
      {
        id: createSafeId(),
        title,
        subject: sanitizeText(hSubject, 80) || 'Général',
        type: hType,
        dueDate: hDate,
        priority: hPriority,
        completed: false,
        notes: '',
      },
    ]);
    setHTitle('');
  };

  const addGrade = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = sanitizeText(gSubject, 80);
    const title = sanitizeText(gTitle, 100);
    const maxScore = validateNumber(gMax, 1, 1000, 20);
    const score = validateNumber(gScore, 0, maxScore, -1);
    if (!subject || !title) return setErrorMsg('Renseignez la matière et l’intitulé de l’évaluation.');
    if (score < 0 || gScore === '') return setErrorMsg(`La note doit être comprise entre 0 et ${maxScore}.`);
    if (!isValidDateStr(gDate)) return setErrorMsg('Date invalide.');
    setErrorMsg('');
    onGradesChange([
      ...grades,
      {
        id: createSafeId(),
        subject,
        title,
        score,
        maxScore,
        coefficient: validateNumber(gCoef, 0.5, 20, 1),
        date: gDate,
      },
    ]);
    setGTitle('');
    setGScore('');
  };

  const q = search.trim().toLowerCase();

  return (
    <div className="space-y-6 animate-panel-in">
      <PageHeader
        title="Mon Campus"
        subtitle="Emploi du temps, matières, enseignants, devoirs, examens et notes."
        action={
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher..."
              aria-label="Rechercher dans Mon Campus"
              className={`${inputClassName} pl-10`}
            />
          </div>
        }
      />

      {/* Navigation par onglets */}
      <div className="flex flex-wrap gap-1.5 bg-slate-200/70 p-1.5 rounded-2xl w-fit" role="tablist">
        {(
          [
            ['emploi', 'Emploi du temps'],
            ['devoirs', 'Devoirs & examens'],
            ['matieres', 'Matières & profs'],
            ['notes', 'Notes & moyenne'],
          ] as [CampusTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            onClick={() => {
              setActiveTab(id);
              setErrorMsg('');
            }}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <p role="alert" className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5">
          {errorMsg}
        </p>
      )}

      {/* ONGLET 1 : EMPLOI DU TEMPS */}
      {activeTab === 'emploi' && (
        <div className="space-y-6">
          <SectionCard title="Ajouter un cours à l’emploi du temps">
            <form onSubmit={addCourse} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
              <div className="lg:col-span-2">
                <label htmlFor="c-subj" className={labelClassName}>Matière</label>
                <input id="c-subj" type="text" required maxLength={80} value={cSubject} onChange={(e) => setCSubject(e.target.value)} placeholder="Ex. Mathématiques" className={inputClassName} />
              </div>
              <div>
                <label htmlFor="c-day" className={labelClassName}>Jour</label>
                <select id="c-day" value={cDay} onChange={(e) => setCDay(Number(e.target.value))} className={inputClassName}>
                  {FRENCH_DAYS.map((day, i) => (
                    <option key={day} value={i}>{day}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="c-start" className={labelClassName}>Début</label>
                <input id="c-start" type="time" value={cStart} onChange={(e) => setCStart(e.target.value)} className={inputClassName} />
              </div>
              <div>
                <label htmlFor="c-end" className={labelClassName}>Fin</label>
                <input id="c-end" type="time" value={cEnd} onChange={(e) => setCEnd(e.target.value)} className={inputClassName} />
              </div>
              <div>
                <label htmlFor="c-room" className={labelClassName}>Salle</label>
                <input id="c-room" type="text" maxLength={40} value={cRoom} onChange={(e) => setCRoom(e.target.value)} placeholder="Amphi B" className={inputClassName} />
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <label htmlFor="c-teacher" className={labelClassName}>Enseignant (optionnel)</label>
                <input id="c-teacher" type="text" maxLength={80} value={cTeacher} onChange={(e) => setCTeacher(e.target.value)} placeholder="Nom de l’enseignant" className={inputClassName} />
              </div>
              <div className="lg:col-span-2">
                <button type="submit" className={`${primaryBtnClassName} w-full`}>
                  <Plus className="w-4 h-4" aria-hidden="true" /> Ajouter le cours
                </button>
              </div>
            </form>
          </SectionCard>

          {courses.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="Emploi du temps vide"
              description="Ajoutez vos créneaux de cours hebdomadaires pour voir votre prochain cours directement sur le tableau de bord."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {FRENCH_DAYS.map((dayName, dayIdx) => {
                const dayCourses = courses
                  .filter(
                    (c) =>
                      c.dayOfWeek === dayIdx &&
                      (!q || c.subject.toLowerCase().includes(q) || c.teacher.toLowerCase().includes(q))
                  )
                  .sort((a, b) => a.startTime.localeCompare(b.startTime));
                if (dayCourses.length === 0) return null;
                return (
                  <SectionCard key={dayName} title={dayName} subtitle={`${dayCourses.length} cours`}>
                    <ul className="divide-y divide-slate-100">
                      {dayCourses.map((c) => (
                        <li key={c.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">{c.subject}</p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              <span className="font-mono-tabular">{c.startTime}–{c.endTime}</span>
                              {c.room ? ` · Salle ${c.room}` : ''}
                              {c.teacher ? ` · ${c.teacher}` : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onCoursesChange(courses.filter((x) => x.id !== c.id))}
                            aria-label="Supprimer le cours"
                            className="p-2 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </SectionCard>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ONGLET 2 : DEVOIRS & EXAMENS */}
      {activeTab === 'devoirs' && (
        <div className="space-y-6">
          <SectionCard title="Nouveau devoir, projet ou examen">
            <form onSubmit={addHomework} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
              <div className="lg:col-span-2">
                <label htmlFor="h-title" className={labelClassName}>Intitulé</label>
                <input id="h-title" type="text" required maxLength={120} value={hTitle} onChange={(e) => setHTitle(e.target.value)} placeholder="Ex. Devoir maison n°2" className={inputClassName} />
              </div>
              <div>
                <label htmlFor="h-subj" className={labelClassName}>Matière</label>
                <input id="h-subj" type="text" maxLength={80} value={hSubject} onChange={(e) => setHSubject(e.target.value)} placeholder="Ex. Physique" className={inputClassName} />
              </div>
              <div>
                <label htmlFor="h-type" className={labelClassName}>Type</label>
                <select id="h-type" value={hType} onChange={(e) => setHType(e.target.value as 'devoir' | 'examen' | 'projet')} className={inputClassName}>
                  <option value="devoir">Devoir</option>
                  <option value="examen">Examen</option>
                  <option value="projet">Projet</option>
                </select>
              </div>
              <div>
                <label htmlFor="h-date" className={labelClassName}>Date limite</label>
                <input id="h-date" type="date" required value={hDate} onChange={(e) => setHDate(e.target.value)} className={inputClassName} />
              </div>
              <div>
                <label htmlFor="h-prio" className={labelClassName}>Priorité</label>
                <select id="h-prio" value={hPriority} onChange={(e) => setHPriority(e.target.value as 'basse' | 'moyenne' | 'haute')} className={inputClassName}>
                  <option value="basse">Basse</option>
                  <option value="moyenne">Moyenne</option>
                  <option value="haute">Haute</option>
                </select>
              </div>
              <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                <button type="submit" className={primaryBtnClassName}>
                  <Plus className="w-4 h-4" aria-hidden="true" /> Enregistrer l’échéance
                </button>
              </div>
            </form>
          </SectionCard>

          {homework.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="Aucun devoir ou examen enregistré"
              description="Ajoutez vos dates limites pour ne rater aucune échéance importante."
            />
          ) : (
            <SectionCard title="Liste des devoirs et examens" subtitle={`${homework.filter((h) => !h.completed).length} restant(s)`}>
              <ul className="divide-y divide-slate-100">
                {[...homework]
                  .filter(
                    (h) =>
                      !q ||
                      h.title.toLowerCase().includes(q) ||
                      h.subject.toLowerCase().includes(q)
                  )
                  .sort((a, b) => Number(a.completed) - Number(b.completed) || a.dueDate.localeCompare(b.dueDate))
                  .map((hw) => {
                    const isLate = !hw.completed && hw.dueDate < today;
                    return (
                      <li key={hw.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() =>
                              onHomeworkChange(
                                homework.map((x) => (x.id === hw.id ? { ...x, completed: !x.completed } : x))
                              )
                            }
                            aria-label="Basculer terminé"
                            className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${
                              hw.completed
                                ? 'bg-violet-700 border-violet-700 text-white'
                                : 'border-slate-300 bg-white hover:border-violet-600'
                            }`}
                          >
                            {hw.completed && <Check className="w-3.5 h-3.5" />}
                          </button>
                          <div className="min-w-0">
                            <p className={`text-sm font-medium ${hw.completed ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                              {hw.title}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {hw.subject} · {hw.type} · Priorité {hw.priority} ·{' '}
                              <span className={isLate ? 'text-rose-700 font-semibold' : ''}>
                                {isLate ? 'En retard · ' : ''}
                                {formatDateFr(hw.dueDate)}
                              </span>
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onHomeworkChange(homework.filter((x) => x.id !== hw.id))}
                          aria-label="Supprimer"
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    );
                  })}
              </ul>
            </SectionCard>
          )}
        </div>
      )}

      {/* ONGLET 3 : MATIÈRES & ENSEIGNANTS */}
      {activeTab === 'matieres' && (
        <div className="space-y-6">
          <SectionCard title="Enregistrer une matière et son enseignant">
            <form onSubmit={addSubject} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              <div>
                <label htmlFor="s-name" className={labelClassName}>Nom de la matière</label>
                <input id="s-name" type="text" required maxLength={80} value={sName} onChange={(e) => setSName(e.target.value)} placeholder="Ex. Informatique" className={inputClassName} />
              </div>
              <div>
                <label htmlFor="s-teacher" className={labelClassName}>Enseignant</label>
                <input id="s-teacher" type="text" maxLength={80} value={sTeacher} onChange={(e) => setSTeacher(e.target.value)} placeholder="Ex. M. Dupont" className={inputClassName} />
              </div>
              <div>
                <label htmlFor="s-coef" className={labelClassName}>Coefficient / Crédits</label>
                <input id="s-coef" type="number" step="0.5" min="0.5" max="20" value={sCoef} onChange={(e) => setSCoef(e.target.value)} className={inputClassName} />
              </div>
              <div>
                <button type="submit" className={`${primaryBtnClassName} w-full`}>
                  <Plus className="w-4 h-4" aria-hidden="true" /> Ajouter la matière
                </button>
              </div>
            </form>
          </SectionCard>

          {subjects.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="Aucune matière enregistrée"
              description="Centralisez la liste de vos matières, vos enseignants et leurs coefficients."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {subjects
                .filter((s) => !q || s.name.toLowerCase().includes(q) || s.teacher.toLowerCase().includes(q))
                .map((subj) => (
                  <SectionCard
                    key={subj.id}
                    title={subj.name}
                    subtitle={`Coefficient ${subj.coefficient}${subj.teacher ? ` · ${subj.teacher}` : ''}`}
                    rightAction={
                      <button
                        type="button"
                        onClick={() => onSubjectsChange(subjects.filter((x) => x.id !== subj.id))}
                        aria-label="Supprimer la matière"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    }
                  >
                    <p className="text-xs text-slate-600">
                      {subj.notes || 'Aucune note complémentaire sur cette matière.'}
                    </p>
                  </SectionCard>
                ))}
            </div>
          )}
        </div>
      )}

      {/* ONGLET 4 : NOTES & MOYENNE */}
      {activeTab === 'notes' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5">
              <p className="text-xs text-slate-500">Moyenne générale pondérée</p>
              <p className="mt-1 font-mono-tabular text-2xl font-bold text-slate-900">
                {generalAverage !== null ? `${generalAverage.toFixed(2)} / 20` : '—'}
              </p>
            </div>
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5">
              <p className="text-xs text-slate-500">Évaluations enregistrées</p>
              <p className="mt-1 font-mono-tabular text-2xl font-bold text-slate-900">{grades.length}</p>
            </div>
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5">
              <p className="text-xs text-slate-500">Devoirs terminés</p>
              <p className="mt-1 font-mono-tabular text-2xl font-bold text-slate-900">
                {homework.filter((h) => h.completed).length} / {homework.length}
              </p>
            </div>
          </div>

          <SectionCard title="Ajouter une note">
            <form onSubmit={addGrade} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
              <div>
                <label htmlFor="g-subj" className={labelClassName}>Matière</label>
                <input id="g-subj" type="text" required maxLength={80} value={gSubject} onChange={(e) => setGSubject(e.target.value)} placeholder="Ex. Anglais" className={inputClassName} />
              </div>
              <div className="lg:col-span-2">
                <label htmlFor="g-title" className={labelClassName}>Évaluation</label>
                <input id="g-title" type="text" required maxLength={100} value={gTitle} onChange={(e) => setGTitle(e.target.value)} placeholder="Ex. Partiel semestriel" className={inputClassName} />
              </div>
              <div>
                <label htmlFor="g-score" className={labelClassName}>Note obtenue</label>
                <input id="g-score" type="number" step="0.25" min="0" required value={gScore} onChange={(e) => setGScore(e.target.value)} placeholder="15" className={inputClassName} />
              </div>
              <div>
                <label htmlFor="g-max" className={labelClassName}>Barème (/)</label>
                <input id="g-max" type="number" step="1" min="1" required value={gMax} onChange={(e) => setGMax(e.target.value)} className={inputClassName} />
              </div>
              <div>
                <label htmlFor="g-coef" className={labelClassName}>Coef.</label>
                <input id="g-coef" type="number" step="0.5" min="0.5" value={gCoef} onChange={(e) => setGCoef(e.target.value)} className={inputClassName} />
              </div>
              <div>
                <label htmlFor="g-date" className={labelClassName}>Date</label>
                <input id="g-date" type="date" value={gDate} onChange={(e) => setGDate(e.target.value)} className={inputClassName} />
              </div>
              <div className="sm:col-span-2 lg:col-span-5 flex justify-end">
                <button type="submit" className={primaryBtnClassName}>
                  <Plus className="w-4 h-4" aria-hidden="true" /> Enregistrer la note
                </button>
              </div>
            </form>
          </SectionCard>

          {grades.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="Aucune note enregistrée"
              description="Saisissez vos résultats au fur et à mesure pour suivre votre moyenne réelle."
            />
          ) : (
            <SectionCard title="Relevé des notes">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2.5 pr-4 font-medium">Matière</th>
                      <th className="py-2.5 pr-4 font-medium">Évaluation</th>
                      <th className="py-2.5 pr-4 font-medium">Date</th>
                      <th className="py-2.5 pr-4 font-medium text-right">Note</th>
                      <th className="py-2.5 pr-4 font-medium text-right">Coef.</th>
                      <th className="py-2.5 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {grades
                      .filter((g) => !q || g.subject.toLowerCase().includes(q) || g.title.toLowerCase().includes(q))
                      .map((g) => (
                        <tr key={g.id} className="hover:bg-slate-50/70">
                          <td className="py-3 pr-4 font-medium text-slate-900">{g.subject}</td>
                          <td className="py-3 pr-4 text-slate-700">{g.title}</td>
                          <td className="py-3 pr-4 text-slate-500 font-mono-tabular text-xs">{formatDateFr(g.date)}</td>
                          <td className="py-3 pr-4 text-right font-mono-tabular font-semibold text-slate-900">
                            {g.score} / {g.maxScore}
                          </td>
                          <td className="py-3 pr-4 text-right font-mono-tabular text-slate-600">{g.coefficient}</td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => onGradesChange(grades.filter((x) => x.id !== g.id))}
                              aria-label="Supprimer la note"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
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
      )}
    </div>
  );
}
