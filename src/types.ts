/**
 * Types TypeScript centraux pour L'UNIVERS DE LE_RICHE.
 * Chaque interface décrit clairement la structure des données enregistrées localement.
 */

export type ModuleId =
  | 'dashboard'
  | 'agenda'
  | 'campus'
  | 'argent'
  | 'maison'
  | 'marche'
  | 'travail'
  | 'loisirs'
  | 'repos'
  | 'habitudes'
  | 'rendezvous'
  | 'notes'
  | 'meteo'
  | 'assistant'
  | 'statistiques'
  | 'parametres'
  | 'qrcode';

export type DayPeriod = 'matin' | 'midi' | 'soir';

/** A. Mon Agenda */
export interface AgendaEvent {
  id: string;
  title: string;
  date: string; // Format AAAA-MM-JJ
  startTime: string; // Format HH:MM
  endTime: string; // Format HH:MM
  period: DayPeriod;
  category: string;
  reminderMinutes: number | null;
  notes: string;
  completed: boolean;
}

/** B. Mon Campus */
export interface CourseSlot {
  id: string;
  subject: string;
  teacher: string;
  dayOfWeek: number; // 0 = Lundi ... 6 = Dimanche
  startTime: string;
  endTime: string;
  room: string;
}

export interface SubjectInfo {
  id: string;
  name: string;
  teacher: string;
  coefficient: number;
  notes: string;
}

export interface HomeworkItem {
  id: string;
  title: string;
  subject: string;
  type: 'devoir' | 'examen' | 'projet';
  dueDate: string; // Format AAAA-MM-JJ
  priority: 'basse' | 'moyenne' | 'haute';
  completed: boolean;
  notes: string;
}

export interface GradeEntry {
  id: string;
  subject: string;
  title: string;
  score: number;
  maxScore: number;
  coefficient: number;
  date: string;
}

/** C. Mon Argent */
export type FinanceType = 'revenu' | 'depense' | 'epargne';

export interface FinanceEntry {
  id: string;
  type: FinanceType;
  label: string;
  amount: number;
  category: string;
  date: string;
  notes: string;
}

/** D. Ma Maison */
export interface ChoreItem {
  id: string;
  title: string;
  category: 'Ménage' | 'Vaisselle' | 'Lessive' | 'Rangement' | 'Autre';
  frequency: 'ponctuel' | 'quotidien' | 'hebdomadaire';
  dueDate: string;
  completed: boolean;
  completedAt?: string;
}

/** E. Mon Marché */
export interface MarketItem {
  id: string;
  name: string;
  quantity: string;
  estimatedPrice: number;
  bought: boolean;
  boughtAt?: string;
}

/** F. Mon Travail */
export interface WorkSession {
  id: string;
  title: string;
  subject: string;
  kind: 'revision' | 'devoir' | 'projet';
  durationMinutes: number;
  date: string;
  notes: string;
}

/** G. Mes Loisirs */
export interface LeisureItem {
  id: string;
  title: string;
  category: 'Sortie' | 'Film' | 'Musique' | 'Activité' | 'Temps libre';
  plannedDate: string;
  status: 'a_faire' | 'en_cours' | 'termine';
  notes: string;
}

/** H. Mon Repos */
export interface SleepRecord {
  id: string;
  date: string;
  bedtime: string;
  wakeTime: string;
  durationMinutes: number;
  quality: number; // 1 à 5
  notes: string;
}

export interface BreakSlot {
  id: string;
  label: string;
  time: string;
  durationMinutes: number;
  enabled: boolean;
}

/** I. Mes Habitudes */
export interface HabitItem {
  id: string;
  title: string;
  category: 'Lecture' | 'Révisions' | 'Sport' | 'Bien-être' | 'Autre';
  dailyGoal: string;
  completedDates: string[]; // Liste de dates AAAA-MM-JJ cochées
}

/** J. Mes Rendez-vous */
export interface AppointmentItem {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  category: string;
  notes: string;
  completed: boolean;
}

/** K. Mes Notes */
export interface NoteItem {
  id: string;
  title: string;
  content: string;
  category: string;
  createdAt: string;
  updatedAt: string;
}

/** L. Ma Météo (cache local sans clé API) */
export interface WeatherDay {
  date: string;
  tempMax: number;
  tempMin: number;
  weatherCode: number;
}

export interface WeatherCache {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  currentTemp: number;
  apparentTemp: number;
  windSpeed: number;
  weatherCode: number;
  fetchedAt: string;
  daily: WeatherDay[];
}

/** O. Mes Paramètres */
export type CurrencyCode = '€' | 'FCFA' | '$' | 'CHF';

export interface UserSettings {
  studentName: string;
  currency: CurrencyCode;
  dailyStudyGoalMinutes: number;
  monthlyMarketBudget: number;
  sleepGoalHours: number;
  weatherCity: string;
  expenseCategories: string[];
  noteCategories: string[];
}

/** Structure complète sauvegardée dans le navigateur */
export interface AppState {
  version: number;
  agenda: AgendaEvent[];
  courses: CourseSlot[];
  subjects: SubjectInfo[];
  homework: HomeworkItem[];
  grades: GradeEntry[];
  finances: FinanceEntry[];
  chores: ChoreItem[];
  market: MarketItem[];
  workSessions: WorkSession[];
  leisure: LeisureItem[];
  sleepRecords: SleepRecord[];
  breaks: BreakSlot[];
  habits: HabitItem[];
  appointments: AppointmentItem[];
  notes: NoteItem[];
  weatherCache: WeatherCache | null;
  settings: UserSettings;
}
