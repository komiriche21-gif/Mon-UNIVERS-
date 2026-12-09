/**
 * Tableau de bord principal de L'UNIVERS DE LE_RICHE.
 * Centralise : bienvenue, date/heure en direct, mini-calendrier, résumé du jour,
 * prochain cours, devoirs urgents, solde, dépenses du jour, tâches maison,
 * liste d'achats, rendez-vous, temps libre et progression des objectifs.
 */

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  GraduationCap,
  Home,
  Plus,
  ShoppingBag,
  Target,
  Wallet,
} from 'lucide-react';
import type { AppState, ModuleId } from '../types';
import { computeDailySummary, generateLocalRecommendations } from '../utils/assistant';
import {
  formatCurrency,
  formatDateFr,
  formatDuration,
  FRENCH_DAYS,
  getFrenchDayOfWeek,
  getTodayIso,
} from '../utils/storage';
import { SectionCard } from './ui/CommonUI';

interface DashboardProps {
  state: AppState;
  onNavigate: (module: ModuleId) => void;
  onQuickAdd: (type: 'task' | 'note' | 'event') => void;
}

export function Dashboard({ state, onNavigate, onQuickAdd }: DashboardProps) {
  const [now, setNow] = useState(() => new Date());
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  // Horloge mise à jour chaque minute
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const today = getTodayIso();
  const todayDow = getFrenchDayOfWeek(now);
  const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const { currency, studentName, dailyStudyGoalMinutes } = state.settings;

  const summary = useMemo(() => computeDailySummary(state), [state]);
  const recommendations = useMemo(() => generateLocalRecommendations(state), [state]);

  // Prochain cours aujourd'hui (ou premier cours de la semaine s'il n'y en a plus aujourd'hui)
  const nextCourse = useMemo(() => {
    const todayCourses = state.courses
      .filter((c) => c.dayOfWeek === todayDow && c.endTime >= currentHHMM)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    if (todayCourses.length > 0) {
      return { course: todayCourses[0], label: "Aujourd’hui" };
    }
    const sorted = [...state.courses].sort(
      (a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime)
    );
    const upcomingDay = sorted.find((c) => c.dayOfWeek > todayDow) ?? sorted[0];
    if (!upcomingDay) return null;
    return { course: upcomingDay, label: FRENCH_DAYS[upcomingDay.dayOfWeek] };
  }, [state.courses, todayDow, currentHHMM]);

  // Devoirs urgents (non terminés, triés par date limite la plus proche)
  const urgentHomework = useMemo(() => {
    return state.homework
      .filter((h) => !h.completed)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 4);
  }, [state.homework]);

  // Dépenses du jour
  const todayExpenses = useMemo(() => {
    return state.finances
      .filter((f) => f.type === 'depense' && f.date === today)
      .reduce((acc, f) => acc + f.amount, 0);
  }, [state.finances, today]);

  // Tâches domestiques restantes
  const pendingChores = useMemo(() => {
    return state.chores.filter((c) => !c.completed).slice(0, 4);
  }, [state.chores]);

  // Articles d'achat restants
  const pendingMarket = useMemo(() => {
    return state.market.filter((m) => !m.bought);
  }, [state.market]);

  // Rendez-vous à venir
  const upcomingAppointments = useMemo(() => {
    return state.appointments
      .filter((a) => !a.completed && a.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
      .slice(0, 4);
  }, [state.appointments, today]);

  // Progression des habitudes aujourd'hui
  const habitsTotal = state.habits.length;
  const habitsDoneToday = state.habits.filter((h) => h.completedDates.includes(today)).length;
  const studyProgressPct = Math.min(
    100,
    Math.round((summary.studyMinutesToday / Math.max(1, dailyStudyGoalMinutes)) * 100)
  );
  const habitsProgressPct =
    habitsTotal > 0 ? Math.round((habitsDoneToday / habitsTotal) * 100) : 0;

  // Grille du mini-calendrier du mois
  const calendarCells = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = getFrenchDayOfWeek(firstDay); // 0 = Lundi
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const eventDates = new Set<string>([
      ...state.agenda.map((e) => e.date),
      ...state.appointments.map((a) => a.date),
      ...state.homework.filter((h) => !h.completed).map((h) => h.dueDate),
    ]);

    const cells: Array<{ day: number | null; iso: string; hasMarker: boolean }> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ day: null, iso: `empty-${i}`, hasMarker: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, iso, hasMarker: eventDates.has(iso) });
    }
    return cells;
  }, [calendarMonth, state.agenda, state.appointments, state.homework]);

  const greetingName = studentName ? `, ${studentName}` : '';
  const dateDisplay = now.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const timeDisplay = now.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="space-y-6 animate-panel-in">
      {/* Bannière d'accueil Bleu Nuit & Violet */}
      <section className="rounded-2xl bg-[#0B1120] text-white p-6 sm:p-8 border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-violet-300 capitalize">
              {dateDisplay} · <span className="font-mono-tabular">{timeDisplay}</span>
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Bienvenue dans votre univers{greetingName}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {summary.todayCoursesCount + summary.todayEventsCount + summary.todayAppointmentsCount > 0
                ? `Aujourd’hui : ${summary.todayCoursesCount} cours, ${summary.todayEventsCount} créneau(x) d’agenda, ${summary.todayAppointmentsCount} rendez-vous et environ ${summary.estimatedFreeHours} h de temps libre.`
                : 'Votre espace personnel est prêt. Planifiez votre journée, suivez vos cours et gérez votre budget en toute sérénité.'}
            </p>
          </div>

          {/* Raccourcis d'action rapide */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onQuickAdd('event')}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-violet-500 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Créneau agenda
            </button>
            <button
              type="button"
              onClick={() => onQuickAdd('task')}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-100 hover:bg-slate-700 border border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Devoir
            </button>
            <button
              type="button"
              onClick={() => onQuickAdd('note')}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-100 hover:bg-slate-700 border border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Note
            </button>
          </div>
        </div>

        {/* 4 Indicateurs clés du jour */}
        <div className="mt-6 pt-6 border-t border-slate-800/90 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('argent')}
            className="text-left rounded-xl bg-slate-900/80 border border-slate-800 p-4 hover:border-violet-500/50 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Solde disponible</span>
              <Wallet className="w-4 h-4 text-violet-400" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono-tabular text-xl font-semibold text-white">
              {formatCurrency(summary.balance, currency)}
            </p>
            <p className="mt-1 text-xs text-slate-400 font-mono-tabular">
              Dépenses du jour : {formatCurrency(todayExpenses, currency)}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('campus')}
            className="text-left rounded-xl bg-slate-900/80 border border-slate-800 p-4 hover:border-violet-500/50 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Prochain cours</span>
              <GraduationCap className="w-4 h-4 text-violet-400" aria-hidden="true" />
            </div>
            <p className="mt-2 text-base font-semibold text-white truncate">
              {nextCourse ? nextCourse.course.subject : 'Aucun cours enregistré'}
            </p>
            <p className="mt-1 text-xs text-slate-400 truncate">
              {nextCourse
                ? `${nextCourse.label} · ${nextCourse.course.startTime}–${nextCourse.course.endTime}${nextCourse.course.room ? ` · ${nextCourse.course.room}` : ''}`
                : 'Ajoutez votre emploi du temps'}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('travail')}
            className="text-left rounded-xl bg-slate-900/80 border border-slate-800 p-4 hover:border-violet-500/50 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Révisions aujourd’hui</span>
              <Clock className="w-4 h-4 text-violet-400" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono-tabular text-xl font-semibold text-white">
              {formatDuration(summary.studyMinutesToday)}
            </p>
            <p className="mt-1 text-xs text-slate-400 font-mono-tabular">
              Objectif : {formatDuration(dailyStudyGoalMinutes)} ({studyProgressPct} %)
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('agenda')}
            className="text-left rounded-xl bg-slate-900/80 border border-slate-800 p-4 hover:border-violet-500/50 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Temps libre estimé</span>
              <Target className="w-4 h-4 text-violet-400" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono-tabular text-xl font-semibold text-white">
              {summary.estimatedFreeHours} h
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Habitudes : {habitsDoneToday}/{habitsTotal} aujourd’hui
            </p>
          </button>
        </div>
      </section>

      {/* Grille principale : Résumé, Calendrier, Devoirs, Vie quotidienne */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Colonne gauche & centre (2/3 sur grand écran) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Devoirs urgents & Examens */}
          <SectionCard
            title="Devoirs & examens à venir"
            subtitle="Échéances classées de la plus proche à la plus lointaine"
            rightAction={
              <button
                type="button"
                onClick={() => onNavigate('campus')}
                className="text-xs font-medium text-violet-700 hover:text-violet-900 inline-flex items-center gap-1 cursor-pointer min-h-[36px] px-2"
              >
                Mon Campus <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            }
          >
            {urgentHomework.length === 0 ? (
              <p className="text-sm text-slate-500 py-2">
                Aucun devoir ou examen en attente. Ajoutez vos échéances dans Mon Campus.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {urgentHomework.map((hw) => {
                  const isLate = hw.dueDate < today;
                  return (
                    <li key={hw.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{hw.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {hw.subject} · {hw.type === 'examen' ? 'Examen' : hw.type === 'projet' ? 'Projet' : 'Devoir'} · Priorité {hw.priority}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-mono-tabular shrink-0 ${
                          isLate ? 'text-rose-700 font-semibold' : 'text-slate-600'
                        }`}
                      >
                        {isLate ? 'En retard · ' : ''}
                        {formatDateFr(hw.dueDate)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </SectionCard>

          {/* Tâches domestiques + Liste d'achats + Rendez-vous */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <SectionCard
              title="Tâches de la maison"
              subtitle={`${pendingChores.length} tâche(s) en attente`}
              rightAction={
                <button
                  type="button"
                  onClick={() => onNavigate('maison')}
                  className="text-xs font-medium text-violet-700 hover:text-violet-900 inline-flex items-center gap-1 cursor-pointer min-h-[36px] px-2"
                >
                  Ouvrir <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              }
            >
              {pendingChores.length === 0 ? (
                <div className="flex items-center gap-2 text-sm text-slate-500 py-2">
                  <Home className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                  <span>Aucune tâche domestique en attente.</span>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {pendingChores.map((chore) => (
                    <li key={chore.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                      <span className="text-sm text-slate-800 truncate">{chore.title}</span>
                      <span className="text-xs text-slate-500 shrink-0">{chore.category}</span>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>

            <SectionCard
              title="Liste d’achats"
              subtitle={`${pendingMarket.length} produit(s) à acheter`}
              rightAction={
                <button
                  type="button"
                  onClick={() => onNavigate('marche')}
                  className="text-xs font-medium text-violet-700 hover:text-violet-900 inline-flex items-center gap-1 cursor-pointer min-h-[36px] px-2"
                >
                  Ouvrir <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              }
            >
              {pendingMarket.length === 0 ? (
                <div className="flex items-center gap-2 text-sm text-slate-500 py-2">
                  <ShoppingBag className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                  <span>Votre panier de courses est vide.</span>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {pendingMarket.slice(0, 4).map((item) => (
                    <li key={item.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                      <span className="text-sm text-slate-800 truncate">
                        {item.name} ({item.quantity})
                      </span>
                      <span className="text-xs font-mono-tabular text-slate-600 shrink-0">
                        {formatCurrency(item.estimatedPrice, currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>

          {/* Objectifs & Progression */}
          <SectionCard
            title="Objectifs & progression"
            subtitle="Suivi de vos objectifs quotidiens calculé localement"
            rightAction={
              <button
                type="button"
                onClick={() => onNavigate('statistiques')}
                className="text-xs font-medium text-violet-700 hover:text-violet-900 inline-flex items-center gap-1 cursor-pointer min-h-[36px] px-2"
              >
                Statistiques <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            }
          >
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-700">Travail & révisions du jour</span>
                  <span className="font-mono-tabular text-slate-600">
                    {formatDuration(summary.studyMinutesToday)} / {formatDuration(dailyStudyGoalMinutes)} ({studyProgressPct} %)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-violet-700 transition-all duration-300"
                    style={{ width: `${studyProgressPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-700">Habitudes validées aujourd’hui</span>
                  <span className="font-mono-tabular text-slate-600">
                    {habitsDoneToday} / {habitsTotal} ({habitsProgressPct} %)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-slate-900 transition-all duration-300"
                    style={{ width: `${habitsProgressPct}%` }}
                  />
                </div>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* Colonne droite (1/3) : Calendrier, Rendez-vous, Recommandations locales */}
        <div className="space-y-6">
          {/* Mini-calendrier interactif */}
          <SectionCard
            title={calendarMonth.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
            rightAction={
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Mois précédent"
                  onClick={() =>
                    setCalendarMonth(
                      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                    )
                  }
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Mois suivant"
                  onClick={() =>
                    setCalendarMonth(
                      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                    )
                  }
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            }
          >
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-400 mb-2">
              <span>L</span>
              <span>M</span>
              <span>M</span>
              <span>J</span>
              <span>V</span>
              <span>S</span>
              <span>D</span>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-xs font-mono-tabular">
              {calendarCells.map((cell) => {
                if (cell.day === null) {
                  return <div key={cell.iso} className="h-8" />;
                }
                const isToday = cell.iso === today;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => onNavigate('agenda')}
                    className={`h-8 rounded-lg flex flex-col items-center justify-center relative transition-colors cursor-pointer ${
                      isToday
                        ? 'bg-violet-700 text-white font-semibold'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{cell.day}</span>
                    {cell.hasMarker && (
                      <span
                        aria-hidden="true"
                        className={`w-1 h-1 rounded-full mt-0.5 ${
                          isToday ? 'bg-white' : 'bg-violet-600'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </SectionCard>

          {/* Prochains rendez-vous */}
          <SectionCard
            title="Prochains rendez-vous"
            rightAction={
              <button
                type="button"
                onClick={() => onNavigate('rendezvous')}
                className="text-xs font-medium text-violet-700 hover:text-violet-900 inline-flex items-center gap-1 cursor-pointer min-h-[36px] px-2"
              >
                Voir tout <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            }
          >
            {upcomingAppointments.length === 0 ? (
              <div className="flex items-center gap-2 text-sm text-slate-500 py-2">
                <Calendar className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                <span>Aucun rendez-vous prévu.</span>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {upcomingAppointments.map((apt) => (
                  <li key={apt.id} className="py-2.5 first:pt-0 last:pb-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{apt.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatDateFr(apt.date)} · <span className="font-mono-tabular">{apt.time}</span>
                      {apt.location ? ` · ${apt.location}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          {/* Synthèse locale (Mon Assistant) */}
          <SectionCard
            title="Points d’attention du jour"
            subtitle="Calculés localement selon vos données"
            rightAction={
              <button
                type="button"
                onClick={() => onNavigate('assistant')}
                className="text-xs font-medium text-violet-700 hover:text-violet-900 inline-flex items-center gap-1 cursor-pointer min-h-[36px] px-2"
              >
                Assistant <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            }
          >
            <ul className="space-y-3">
              {recommendations.slice(0, 3).map((rec) => (
                <li key={rec.id} className="text-sm">
                  <div className="flex items-start gap-2">
                    <CheckCircle2
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        rec.level === 'prioritaire'
                          ? 'text-amber-600'
                          : rec.level === 'positif'
                          ? 'text-emerald-600'
                          : 'text-violet-700'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-medium text-slate-900">{rec.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{rec.message}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
