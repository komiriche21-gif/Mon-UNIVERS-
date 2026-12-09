/**
 * Moteur local d'aide à l'organisation (Module M : Mon Assistant).
 * Fonctionne uniquement avec des règles simples calculées sur vos données locales.
 * Ce n'est pas une intelligence artificielle externe : aucune donnée ne quitte l'appareil.
 */

import type { AppState, ModuleId } from '../types';
import { formatCurrency, formatDuration, getFrenchDayOfWeek, getTodayIso } from './storage';

export interface AssistantSuggestion {
  id: string;
  category: 'planning' | 'etudes' | 'budget' | 'bien_etre' | 'demarrage';
  level: 'info' | 'prioritaire' | 'positif';
  title: string;
  message: string;
  actionLabel?: string;
  targetModule?: ModuleId;
}

export interface DailySummaryMetrics {
  todayCoursesCount: number;
  todayEventsCount: number;
  todayAppointmentsCount: number;
  urgentHomeworkCount: number;
  overdueHomeworkCount: number;
  todayChoresRemaining: number;
  studyMinutesToday: number;
  balance: number;
  monthExpenses: number;
  monthIncome: number;
  estimatedFreeHours: number;
}

/** Calcule les métriques objectives du jour à partir des données enregistrées */
export function computeDailySummary(state: AppState): DailySummaryMetrics {
  const today = getTodayIso();
  const todayDow = getFrenchDayOfWeek();
  const currentMonth = today.slice(0, 7);

  const todayCourses = state.courses.filter((c) => c.dayOfWeek === todayDow);
  const todayEvents = state.agenda.filter((e) => e.date === today && !e.completed);
  const todayAppointments = state.appointments.filter((a) => a.date === today && !a.completed);

  const in3DaysDate = new Date();
  in3DaysDate.setDate(in3DaysDate.getDate() + 3);
  const in3DaysIso = in3DaysDate.toISOString().slice(0, 10);

  const pendingHw = state.homework.filter((h) => !h.completed);
  const overdueHomeworkCount = pendingHw.filter((h) => h.dueDate < today).length;
  const urgentHomeworkCount = pendingHw.filter(
    (h) => h.dueDate >= today && h.dueDate <= in3DaysIso
  ).length;

  const todayChoresRemaining = state.chores.filter(
    (c) => !c.completed && (c.frequency === 'quotidien' || c.dueDate <= today)
  ).length;

  const studyMinutesToday = state.workSessions
    .filter((w) => w.date === today)
    .reduce((acc, s) => acc + s.durationMinutes, 0);

  let totalIncome = 0;
  let totalExpenses = 0;
  let totalSavings = 0;
  let monthIncome = 0;
  let monthExpenses = 0;

  for (const item of state.finances) {
    if (item.type === 'revenu') {
      totalIncome += item.amount;
      if (item.date.startsWith(currentMonth)) monthIncome += item.amount;
    } else if (item.type === 'depense') {
      totalExpenses += item.amount;
      if (item.date.startsWith(currentMonth)) monthExpenses += item.amount;
    } else if (item.type === 'epargne') {
      totalSavings += item.amount;
    }
  }

  const balance = totalIncome - totalExpenses - totalSavings;

  // Estimation simple du temps libre sur une journée active de 16 h (hors sommeil)
  const calcMinutes = (start: string, end: string): number => {
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    const diff = eh * 60 + em - (sh * 60 + sm);
    return diff > 0 ? diff : 60;
  };

  const occupiedMinutes =
    todayCourses.reduce((sum, c) => sum + calcMinutes(c.startTime, c.endTime), 0) +
    todayEvents.reduce((sum, e) => sum + calcMinutes(e.startTime, e.endTime), 0) +
    todayAppointments.length * 60;

  const estimatedFreeHours = Math.max(0, Math.round(((16 * 60 - occupiedMinutes) / 60) * 10) / 10);

  return {
    todayCoursesCount: todayCourses.length,
    todayEventsCount: todayEvents.length,
    todayAppointmentsCount: todayAppointments.length,
    urgentHomeworkCount,
    overdueHomeworkCount,
    todayChoresRemaining,
    studyMinutesToday,
    balance,
    monthExpenses,
    monthIncome,
    estimatedFreeHours,
  };
}

/** Génère des suggestions claires à partir de règles logiques locales */
export function generateLocalRecommendations(state: AppState): AssistantSuggestion[] {
  const suggestions: AssistantSuggestion[] = [];
  const today = getTodayIso();
  const metrics = computeDailySummary(state);
  const { currency, dailyStudyGoalMinutes, monthlyMarketBudget, sleepGoalHours } = state.settings;

  const isBrandNew =
    state.courses.length === 0 &&
    state.agenda.length === 0 &&
    state.homework.length === 0 &&
    state.finances.length === 0 &&
    state.notes.length === 0;

  if (isBrandNew) {
    suggestions.push({
      id: 'welcome-start',
      category: 'demarrage',
      level: 'info',
      title: 'Initialisez votre espace étudiant',
      message:
        'Votre tableau de bord est vierge. Commencez par ajouter vos cours dans Mon Campus ou votre budget de départ dans Mon Argent pour activer les analyses automatiques.',
      actionLabel: 'Ouvrir Mon Campus',
      targetModule: 'campus',
    });
  }

  // Règle 1 : Devoirs en retard ou urgents
  if (metrics.overdueHomeworkCount > 0) {
    suggestions.push({
      id: 'hw-overdue',
      category: 'etudes',
      level: 'prioritaire',
      title: `${metrics.overdueHomeworkCount} devoir(s) avec date dépassée`,
      message:
        'Certaines échéances sont dépassées. Consultez Mon Campus pour mettre à jour ce qui est déjà rendu ou planifier une session de rattrapage.',
      actionLabel: 'Voir mes devoirs',
      targetModule: 'campus',
    });
  } else if (metrics.urgentHomeworkCount > 0) {
    suggestions.push({
      id: 'hw-urgent',
      category: 'etudes',
      level: 'prioritaire',
      title: `${metrics.urgentHomeworkCount} échéance(s) dans les 3 prochains jours`,
      message:
        'Bloquez un créneau de concentration dans Mon Travail dès aujourd’hui pour éviter le stress de dernière minute.',
      actionLabel: 'Lancer le chronomètre',
      targetModule: 'travail',
    });
  }

  // Règle 2 : Charge du jour et temps libre
  const totalOccupiedItems =
    metrics.todayCoursesCount + metrics.todayEventsCount + metrics.todayAppointmentsCount;
  if (totalOccupiedItems > 0) {
    suggestions.push({
      id: 'day-summary',
      category: 'planning',
      level: 'info',
      title: 'Aperçu de votre journée',
      message: `Vous avez ${metrics.todayCoursesCount} cours, ${metrics.todayEventsCount} créneau(x) d’agenda et ${metrics.todayAppointmentsCount} rendez-vous aujourd’hui. Temps libre estimé : environ ${metrics.estimatedFreeHours} h.`,
      actionLabel: 'Voir Mon Agenda',
      targetModule: 'agenda',
    });
  }

  // Règle 3 : Suivi budgétaire
  if (state.finances.length > 0) {
    if (metrics.balance < 0) {
      suggestions.push({
        id: 'budget-negative',
        category: 'budget',
        level: 'prioritaire',
        title: 'Solde disponible négatif',
        message: `Votre solde actuel est de ${formatCurrency(metrics.balance, currency)}. Vérifiez vos dernières dépenses et reportez les achats non urgents.`,
        actionLabel: 'Analyser Mon Argent',
        targetModule: 'argent',
      });
    } else if (metrics.monthIncome > 0 && metrics.monthExpenses > metrics.monthIncome * 0.85) {
      suggestions.push({
        id: 'budget-warning',
        category: 'budget',
        level: 'prioritaire',
        title: 'Dépenses du mois élevées',
        message: `Vous avez dépensé ${formatCurrency(metrics.monthExpenses, currency)} sur ${formatCurrency(metrics.monthIncome, currency)} de revenus ce mois-ci (plus de 85 %).`,
        actionLabel: 'Consulter le détail',
        targetModule: 'argent',
      });
    } else if (metrics.balance > 0) {
      suggestions.push({
        id: 'budget-healthy',
        category: 'budget',
        level: 'positif',
        title: 'Gestion financière équilibrée',
        message: `Votre solde disponible est de ${formatCurrency(metrics.balance, currency)}. Vous pouvez envisager un petit virement vers votre objectif d’épargne.`,
        actionLabel: 'Voir Mon Argent',
        targetModule: 'argent',
      });
    }
  }

  // Règle 4 : Budget du marché
  const pendingMarketTotal = state.market
    .filter((m) => !m.bought)
    .reduce((acc, m) => acc + m.estimatedPrice, 0);
  if (pendingMarketTotal > monthlyMarketBudget && monthlyMarketBudget > 0) {
    suggestions.push({
      id: 'market-budget',
      category: 'budget',
      level: 'prioritaire',
      title: 'Panier de courses supérieur au budget fixé',
      message: `Votre liste actuelle est estimée à ${formatCurrency(pendingMarketTotal, currency)} pour un budget configuré à ${formatCurrency(monthlyMarketBudget, currency)}.`,
      actionLabel: 'Ajuster Mon Marché',
      targetModule: 'marche',
    });
  }

  // Règle 5 : Objectif d'étude quotidien
  if (metrics.studyMinutesToday >= dailyStudyGoalMinutes) {
    suggestions.push({
      id: 'study-goal-done',
      category: 'etudes',
      level: 'positif',
      title: 'Objectif de travail quotidien atteint',
      message: `Bravo : vous avez déjà travaillé ${formatDuration(metrics.studyMinutesToday)} aujourd’hui (objectif : ${formatDuration(dailyStudyGoalMinutes)}). Accordez-vous un moment de détente.`,
      actionLabel: 'Voir Mes Loisirs',
      targetModule: 'loisirs',
    });
  } else if (state.workSessions.length > 0) {
    const remaining = dailyStudyGoalMinutes - metrics.studyMinutesToday;
    suggestions.push({
      id: 'study-goal-remaining',
      category: 'etudes',
      level: 'info',
      title: `Encore ${formatDuration(remaining)} pour votre objectif du jour`,
      message:
        'Une session ciblée de 25 minutes sans distraction permet souvent de lancer la dynamique efficacement.',
      actionLabel: 'Démarrer une session',
      targetModule: 'travail',
    });
  }

  // Règle 6 : Sommeil récent
  const lastSleep = [...state.sleepRecords].sort((a, b) => b.date.localeCompare(a.date))[0];
  if (lastSleep && lastSleep.durationMinutes < sleepGoalHours * 60 - 60) {
    suggestions.push({
      id: 'sleep-low',
      category: 'bien_etre',
      level: 'info',
      title: 'Dernière nuit un peu courte',
      message: `Votre dernier sommeil enregistré était de ${formatDuration(lastSleep.durationMinutes)} (objectif : ${sleepGoalHours} h). Prévoyez une pause calme ou un coucher plus tôt ce soir.`,
      actionLabel: 'Ouvrir Mon Repos',
      targetModule: 'repos',
    });
  }

  // Règle 7 : Habitudes du jour
  const uncheckedHabitsToday = state.habits.filter((h) => !h.completedDates.includes(today));
  if (state.habits.length > 0 && uncheckedHabitsToday.length > 0) {
    suggestions.push({
      id: 'habits-pending',
      category: 'bien_etre',
      level: 'info',
      title: `${uncheckedHabitsToday.length} habitude(s) restante(s) aujourd’hui`,
      message: `À valider avant ce soir : ${uncheckedHabitsToday
        .slice(0, 3)
        .map((h) => h.title)
        .join(', ')}.`,
      actionLabel: 'Cocher mes habitudes',
      targetModule: 'habitudes',
    });
  }

  return suggestions;
}
