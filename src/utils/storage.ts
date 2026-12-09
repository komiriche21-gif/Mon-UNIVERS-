/**
 * Gestion du stockage local (localStorage) et utilitaires de formatage.
 * Aucune donnée n'est envoyée sur un serveur : tout reste sur l'appareil.
 */

import type { AppState, CurrencyCode, DayPeriod } from '../types';
import { validateAndSanitizeBackup } from './security';

export const STORAGE_KEY = 'univers_le_riche_v1';

/** Retourne la date du jour au format AAAA-MM-JJ (heure locale) */
export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Retourne le numéro du jour de la semaine : 0 = Lundi ... 6 = Dimanche */
export function getFrenchDayOfWeek(date = new Date()): number {
  const jsDay = date.getDay(); // 0 = Dimanche, 1 = Lundi...
  return jsDay === 0 ? 6 : jsDay - 1;
}

export const FRENCH_DAYS = [
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
  'Dimanche',
] as const;

export const FRENCH_DAYS_SHORT = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'] as const;

/** Formate une date AAAA-MM-JJ en français lisible (ex: "mer. 9 déc.") */
export function formatDateFr(isoDate: string, long = false): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('fr-FR', {
    weekday: long ? 'long' : 'short',
    day: 'numeric',
    month: long ? 'long' : 'short',
  });
}

/** Détermine la période de la journée à partir d'une heure HH:MM */
export function getDayPeriodFromTime(hhmm: string): DayPeriod {
  const hour = Number(hhmm.split(':')[0] || 9);
  if (hour < 12) return 'matin';
  if (hour < 18) return 'midi';
  return 'soir';
}

/** Formate un montant avec la devise choisie */
export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const formatted = new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: currency === 'FCFA' ? 0 : 2,
    maximumFractionDigits: currency === 'FCFA' ? 0 : 2,
  }).format(amount);
  return `${formatted} ${currency}`;
}

/** Formate une durée en minutes (ex: 95 -> "1 h 35 min") */
export function formatDuration(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${String(m).padStart(2, '0')}`;
}

/** Calcule les 7 dates ISO (lundi -> dimanche) de la semaine contenant une date */
export function getWeekDates(baseIso = getTodayIso()): string[] {
  const [y, m, d] = baseIso.split('-').map(Number);
  const base = new Date(y, m - 1, d);
  const dayOffset = getFrenchDayOfWeek(base);
  const monday = new Date(base);
  monday.setDate(base.getDate() - dayOffset);

  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(monday);
    dt.setDate(monday.getDate() + i);
    const yy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  });
}

/** État initial propre : aucune fausse donnée financière ou scolaire */
export function createInitialState(): AppState {
  return {
    version: 1,
    agenda: [],
    courses: [],
    subjects: [],
    homework: [],
    grades: [],
    finances: [],
    chores: [],
    market: [],
    workSessions: [],
    leisure: [],
    sleepRecords: [],
    breaks: [],
    habits: [],
    appointments: [],
    notes: [],
    weatherCache: null,
    settings: {
      studentName: '',
      currency: '€',
      dailyStudyGoalMinutes: 120,
      monthlyMarketBudget: 150,
      sleepGoalHours: 8,
      weatherCity: '',
      expenseCategories: ['Transport', 'Nourriture', 'Fournitures', 'Achats', 'Logement', 'Loisirs'],
      noteCategories: ['Journal', 'Cours', 'Idées', 'Projets'],
    },
  };
}

/** Charge les données depuis localStorage avec gestion d'erreur sûre */
export function loadAppState(): { state: AppState; error: string | null } {
  const defaults = createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { state: defaults, error: null };
    }
    const check = validateAndSanitizeBackup(raw, defaults);
    if (check.ok) {
      return { state: check.state, error: null };
    }
    return {
      state: defaults,
      error: 'Les données locales étaient invalides et ont été réinitialisées par sécurité.',
    };
  } catch {
    return {
      state: defaults,
      error: 'Impossible d’accéder au stockage du navigateur.',
    };
  }
}

/** Enregistre les données dans localStorage avec try/catch */
export function saveAppState(state: AppState): { ok: boolean; error?: string } {
  try {
    const serialized = JSON.stringify(state);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'L’espace de stockage du navigateur est plein ou bloqué. Pensez à exporter une sauvegarde JSON.',
    };
  }
}
