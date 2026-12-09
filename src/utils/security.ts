/**
 * Outils de sécurité et de validation côté navigateur.
 * Aucune donnée utilisateur n'est exécutée ni injectée en HTML brut.
 */

import type { AppState, CurrencyCode, UserSettings } from '../types';

/** Taille maximale autorisée pour l'import d'un fichier de sauvegarde JSON (2 Mo) */
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

/**
 * Nettoie une chaîne de texte : supprime les caractères de contrôle invisibles
 * et limite la longueur maximale pour éviter les abus mémoire.
 */
export function sanitizeText(value: unknown, maxLength = 200, allowNewlines = false): string {
  if (typeof value !== 'string') {
    return '';
  }
  const controlPattern = allowNewlines
    ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g
    : /[\u0000-\u001F\u007F]/g;

  return value.replace(controlPattern, '').trim().slice(0, maxLength);
}

/**
 * Valide un nombre dans une plage donnée [min, max].
 */
export function validateNumber(value: unknown, min: number, max: number, fallback = 0): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, num));
}

/**
 * Vérifie qu'une date respecte le format strict AAAA-MM-JJ et existe réellement.
 */
export function isValidDateStr(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/**
 * Vérifie qu'une heure respecte le format strict HH:MM (00:00 à 23:59).
 */
export function isValidTimeStr(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{2}:\d{2}$/.test(value)) {
    return false;
  }
  const [h, m] = value.split(':').map(Number);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59;
}

/**
 * Valide une URL saisie par l'utilisateur (utilisée par exemple pour le QR Code).
 * Bloque strictement javascript:, data:, vbscript: et exige http:// ou https://.
 */
export function validateSafeUrl(
  rawUrl: string,
  requireHttps = false
): { valid: boolean; normalized: string; error?: string } {
  const trimmed = sanitizeText(rawUrl, 2048);
  if (!trimmed) {
    return { valid: false, normalized: '', error: 'Veuillez saisir une URL.' };
  }

  try {
    const parsed = new URL(trimmed);
    const allowedProtocols = requireHttps ? ['https:'] : ['https:', 'http:'];
    if (!allowedProtocols.includes(parsed.protocol)) {
      return {
        valid: false,
        normalized: '',
        error: requireHttps
          ? 'Utilisez une adresse sécurisée commençant par https://'
          : 'Seuls les liens https:// ou http:// sont autorisés.',
      };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      if (parsed.hostname !== 'localhost') {
        return {
          valid: false,
          normalized: '',
          error: 'Le nom de domaine de l’URL semble incomplet.',
        };
      }
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return {
      valid: false,
      normalized: '',
      error: 'Format d’URL invalide. Exemple : https://mon-site.github.io',
    };
  }
}

/**
 * Détecte les clés dangereuses pouvant causer une pollution de prototype lors d'un import JSON.
 */
function hasPrototypePollutionKeys(obj: unknown, depth = 0): boolean {
  if (depth > 10 || obj === null || typeof obj !== 'object') {
    return false;
  }
  if (Array.isArray(obj)) {
    return obj.some((item) => hasPrototypePollutionKeys(item, depth + 1));
  }
  const keys = Object.keys(obj as Record<string, unknown>);
  for (const key of keys) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      return true;
    }
    if (hasPrototypePollutionKeys((obj as Record<string, unknown>)[key], depth + 1)) {
      return true;
    }
  }
  return false;
}

/**
 * Génère un identifiant unique sûr côté navigateur.
 */
export function createSafeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Valide intégralement un fichier JSON de sauvegarde avant de l'importer dans le navigateur.
 * Refuse tout fichier corrompu, mal structuré ou trop volumineux.
 */
export function validateAndSanitizeBackup(
  rawJson: string,
  defaultState: AppState
): { ok: true; state: AppState } | { ok: false; error: string } {
  if (typeof rawJson !== 'string' || rawJson.length === 0) {
    return { ok: false, error: 'Le fichier sélectionné est vide.' };
  }
  if (new Blob([rawJson]).size > MAX_IMPORT_BYTES) {
    return { ok: false, error: 'Le fichier dépasse la taille maximale autorisée (2 Mo).' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Le fichier ne contient pas un JSON valide.' };
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'La structure principale de la sauvegarde est invalide.' };
  }

  if (hasPrototypePollutionKeys(parsed)) {
    return { ok: false, error: 'Contenu non autorisé détecté dans le fichier.' };
  }

  const record = parsed as Record<string, unknown>;
  const safeArray = <T>(key: string, mapper: (item: Record<string, unknown>) => T | null): T[] => {
    const val = record[key];
    if (!Array.isArray(val)) return [];
    const results: T[] = [];
    for (const entry of val.slice(0, 2000)) {
      if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
        const mapped = mapper(entry as Record<string, unknown>);
        if (mapped !== null) results.push(mapped);
      }
    }
    return results;
  };

  const today = new Date().toISOString().slice(0, 10);
  const validCurrencies: CurrencyCode[] = ['€', 'FCFA', '$', 'CHF'];

  const rawSettings =
    record.settings && typeof record.settings === 'object' && !Array.isArray(record.settings)
      ? (record.settings as Record<string, unknown>)
      : {};

  const settings: UserSettings = {
    studentName: sanitizeText(rawSettings.studentName, 40) || defaultState.settings.studentName,
    currency: validCurrencies.includes(rawSettings.currency as CurrencyCode)
      ? (rawSettings.currency as CurrencyCode)
      : defaultState.settings.currency,
    dailyStudyGoalMinutes: validateNumber(rawSettings.dailyStudyGoalMinutes, 15, 720, 120),
    monthlyMarketBudget: validateNumber(rawSettings.monthlyMarketBudget, 0, 1000000, 150),
    sleepGoalHours: validateNumber(rawSettings.sleepGoalHours, 4, 14, 8),
    weatherCity: sanitizeText(rawSettings.weatherCity, 60),
    expenseCategories: Array.isArray(rawSettings.expenseCategories)
      ? rawSettings.expenseCategories
          .map((c) => sanitizeText(c, 30))
          .filter(Boolean)
          .slice(0, 20)
      : defaultState.settings.expenseCategories,
    noteCategories: Array.isArray(rawSettings.noteCategories)
      ? rawSettings.noteCategories
          .map((c) => sanitizeText(c, 30))
          .filter(Boolean)
          .slice(0, 20)
      : defaultState.settings.noteCategories,
  };

  if (settings.expenseCategories.length === 0) {
    settings.expenseCategories = [...defaultState.settings.expenseCategories];
  }
  if (settings.noteCategories.length === 0) {
    settings.noteCategories = [...defaultState.settings.noteCategories];
  }

  const nextState: AppState = {
    version: 1,
    agenda: safeArray('agenda', (it) => {
      const title = sanitizeText(it.title, 120);
      if (!title) return null;
      const period = it.period === 'matin' || it.period === 'midi' || it.period === 'soir' ? it.period : 'matin';
      return {
        id: sanitizeText(it.id, 64) || createSafeId(),
        title,
        date: isValidDateStr(it.date) ? it.date : today,
        startTime: isValidTimeStr(it.startTime) ? it.startTime : '09:00',
        endTime: isValidTimeStr(it.endTime) ? it.endTime : '10:00',
        period,
        category: sanitizeText(it.category, 40) || 'Personnel',
        reminderMinutes: typeof it.reminderMinutes === 'number' ? validateNumber(it.reminderMinutes, 0, 1440, 15) : null,
        notes: sanitizeText(it.notes, 500, true),
        completed: Boolean(it.completed),
      };
    }),
    courses: safeArray('courses', (it) => {
      const subject = sanitizeText(it.subject, 80);
      if (!subject) return null;
      return {
        id: sanitizeText(it.id, 64) || createSafeId(),
        subject,
        teacher: sanitizeText(it.teacher, 80),
        dayOfWeek: Math.round(validateNumber(it.dayOfWeek, 0, 6, 0)),
        startTime: isValidTimeStr(it.startTime) ? it.startTime : '08:00',
        endTime: isValidTimeStr(it.endTime) ? it.endTime : '10:00',
        room: sanitizeText(it.room, 40),
      };
    }),
    subjects: safeArray('subjects', (it) => {
      const name = sanitizeText(it.name, 80);
      if (!name) return null;
      return {
        id: sanitizeText(it.id, 64) || createSafeId(),
        name,
        teacher: sanitizeText(it.teacher, 80),
        coefficient: validateNumber(it.coefficient, 0.5, 20, 1),
        notes: sanitizeText(it.notes, 400, true),
      };
    }),
    homework: safeArray('homework', (it) => {
      const title = sanitizeText(it.title, 120);
      if (!title) return null;
      const type = it.type === 'examen' || it.type === 'projet' || it.type === 'devoir' ? it.type : 'devoir';
      const priority = it.priority === 'haute' || it.priority === 'moyenne' || it.priority === 'basse' ? it.priority : 'moyenne';
      return {
        id: sanitizeText(it.id, 64) || createSafeId(),
        title,
        subject: sanitizeText(it.subject, 80) || 'Général',
        type,
        dueDate: isValidDateStr(it.dueDate) ? it.dueDate : today,
        priority,
        completed: Boolean(it.completed),
        notes: sanitizeText(it.notes, 500, true),
      };
    }),
    grades: safeArray('grades', (it) => {
      const title = sanitizeText(it.title, 100);
      const subject = sanitizeText(it.subject, 80);
      if (!title || !subject) return null;
      const maxScore = validateNumber(it.maxScore, 1, 1000, 20);
      return {
        id: sanitizeText(it.id, 64) || createSafeId(),
        subject,
        title,
        score: validateNumber(it.score, 0, maxScore, 0),
        maxScore,
        coefficient: validateNumber(it.coefficient, 0.5, 20, 1),
        date: isValidDateStr(it.date) ? it.date : today,
      };
    }),
    finances: safeArray('finances', (it) => {
      const label = sanitizeText(it.label, 120);
      if (!label) return null;
      const type = it.type === 'revenu' || it.type === 'epargne' || it.type === 'depense' ? it.type : 'depense';
      return {
        id: sanitizeText(it.id, 64) || createSafeId(),
        type,
        label,
        amount: validateNumber(it.amount, 0.01, 10000000, 0),
        category: sanitizeText(it.category, 40) || 'Autres',
        date: isValidDateStr(it.date) ? it.date : today,
        notes: sanitizeText(it.notes, 300, true),
      };
    }),
    chores: safeArray('chores', (it) => {
      const title = sanitizeText(it.title, 100);
      if (!title) return null;
      const cats = ['Ménage', 'Vaisselle', 'Lessive', 'Rangement', 'Autre'] as const;
      const freqs = ['ponctuel', 'quotidien', 'hebdomadaire'] as const;
      return {
        id: sanitizeText(it.id, 64) || createSafeId(),
        title,
        category: cats.includes(it.category as (typeof cats)[number]) ? (it.category as (typeof cats)[number]) : 'Ménage',
        frequency: freqs.includes(it.frequency as (typeof freqs)[number]) ? (it.frequency as (typeof freqs)[number]) : 'ponctuel',
        dueDate: isValidDateStr(it.dueDate) ? it.dueDate : today,
        completed: Boolean(it.completed),
        completedAt: typeof it.completedAt === 'string' ? sanitizeText(it.completedAt, 32) : undefined,
      };
    }),
    market: safeArray('market', (it) => {
      const name = sanitizeText(it.name, 100);
      if (!name) return null;
      return {
        id: sanitizeText(it.id, 64) || createSafeId(),
        name,
        quantity: sanitizeText(it.quantity, 30) || '1',
        estimatedPrice: validateNumber(it.estimatedPrice, 0, 100000, 0),
        bought: Boolean(it.bought),
        boughtAt: typeof it.boughtAt === 'string' ? sanitizeText(it.boughtAt, 32) : undefined,
      };
    }),
    workSessions: safeArray('workSessions', (it) => {
      const title = sanitizeText(it.title, 120);
      if (!title) return null;
      const kind = it.kind === 'devoir' || it.kind === 'projet' || it.kind === 'revision' ? it.kind : 'revision';
      return {
        id: sanitizeText(it.id, 64) || createSafeId(),
        title,
        subject: sanitizeText(it.subject, 80) || 'Général',
        kind,
        durationMinutes: Math.round(validateNumber(it.durationMinutes, 1, 720, 25)),
        date: isValidDateStr(it.date) ? it.date : today,
        notes: sanitizeText(it.notes, 400, true),
      };
    }),
    leisure: safeArray('leisure', (it) => {
      const title = sanitizeText(it.title, 120);
      if (!title) return null;
      const cats = ['Sortie', 'Film', 'Musique', 'Activité', 'Temps libre'] as const;
      const statuses = ['a_faire', 'en_cours', 'termine'] as const;
      return {
        id: sanitizeText(it.id, 64) || createSafeId(),
        title,
        category: cats.includes(it.category as (typeof cats)[number]) ? (it.category as (typeof cats)[number]) : 'Activité',
        plannedDate: isValidDateStr(it.plannedDate) ? it.plannedDate : today,
        status: statuses.includes(it.status as (typeof statuses)[number]) ? (it.status as (typeof statuses)[number]) : 'a_faire',
        notes: sanitizeText(it.notes, 400, true),
      };
    }),
    sleepRecords: safeArray('sleepRecords', (it) => {
      if (!isValidDateStr(it.date)) return null;
      return {
        id: sanitizeText(it.id, 64) || createSafeId(),
        date: it.date,
        bedtime: isValidTimeStr(it.bedtime) ? it.bedtime : '23:00',
        wakeTime: isValidTimeStr(it.wakeTime) ? it.wakeTime : '07:00',
        durationMinutes: Math.round(validateNumber(it.durationMinutes, 30, 960, 480)),
        quality: Math.round(validateNumber(it.quality, 1, 5, 4)),
        notes: sanitizeText(it.notes, 300, true),
      };
    }),
    breaks: safeArray('breaks', (it) => {
      const label = sanitizeText(it.label, 80);
      if (!label) return null;
      return {
        id: sanitizeText(it.id, 64) || createSafeId(),
        label,
        time: isValidTimeStr(it.time) ? it.time : '16:00',
        durationMinutes: Math.round(validateNumber(it.durationMinutes, 5, 180, 15)),
        enabled: Boolean(it.enabled),
      };
    }),
    habits: safeArray('habits', (it) => {
      const title = sanitizeText(it.title, 100);
      if (!title) return null;
      const cats = ['Lecture', 'Révisions', 'Sport', 'Bien-être', 'Autre'] as const;
      const dates = Array.isArray(it.completedDates)
        ? it.completedDates.filter((d): d is string => isValidDateStr(d)).slice(0, 366)
        : [];
      return {
        id: sanitizeText(it.id, 64) || createSafeId(),
        title,
        category: cats.includes(it.category as (typeof cats)[number]) ? (it.category as (typeof cats)[number]) : 'Autre',
        dailyGoal: sanitizeText(it.dailyGoal, 80) || '1 fois par jour',
        completedDates: Array.from(new Set(dates)),
      };
    }),
    appointments: safeArray('appointments', (it) => {
      const title = sanitizeText(it.title, 120);
      if (!title) return null;
      return {
        id: sanitizeText(it.id, 64) || createSafeId(),
        title,
        date: isValidDateStr(it.date) ? it.date : today,
        time: isValidTimeStr(it.time) ? it.time : '14:00',
        location: sanitizeText(it.location, 120),
        category: sanitizeText(it.category, 40) || 'Rendez-vous',
        notes: sanitizeText(it.notes, 400, true),
        completed: Boolean(it.completed),
      };
    }),
    notes: safeArray('notes', (it) => {
      const title = sanitizeText(it.title, 120);
      const content = sanitizeText(it.content, 5000, true);
      if (!title && !content) return null;
      return {
        id: sanitizeText(it.id, 64) || createSafeId(),
        title: title || 'Note sans titre',
        content,
        category: sanitizeText(it.category, 40) || 'Journal',
        createdAt: sanitizeText(it.createdAt, 40) || new Date().toISOString(),
        updatedAt: sanitizeText(it.updatedAt, 40) || new Date().toISOString(),
      };
    }),
    weatherCache: null,
    settings,
  };

  return { ok: true, state: nextState };
}
