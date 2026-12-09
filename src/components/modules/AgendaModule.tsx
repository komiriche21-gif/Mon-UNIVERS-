/**
 * Module A : Mon Agenda
 * Gère le planning Jour / Semaine / Mois, les tranches Matin / Midi / Soir,
 * les heures de début/fin et les rappels navigateur (uniquement si disponibles).
 */

import { useMemo, useState } from 'react';
import { Bell, CalendarDays, Check, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import type { AgendaEvent, DayPeriod } from '../../types';
import { createSafeId, isValidDateStr, isValidTimeStr, sanitizeText } from '../../utils/security';
import { formatDateFr, getDayPeriodFromTime, getTodayIso, getWeekDates } from '../../utils/storage';
import {
  EmptyState,
  inputClassName,
  labelClassName,
  PageHeader,
  primaryBtnClassName,
  secondaryBtnClassName,
  SectionCard,
} from '../ui/CommonUI';

interface AgendaModuleProps {
  events: AgendaEvent[];
  onChange: (next: AgendaEvent[]) => void;
}

const PERIOD_LABELS: Record<DayPeriod, string> = {
  matin: 'Matin',
  midi: 'Midi & Après-midi',
  soir: 'Soir',
};

export function AgendaModule({ events, onChange }: AgendaModuleProps) {
  const [viewMode, setViewMode] = useState<'jour' | 'semaine' | 'mois'>('jour');
  const [selectedDate, setSelectedDate] = useState(getTodayIso());
  const [searchQuery, setSearchQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Champs du formulaire
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(getTodayIso());
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [category, setCategory] = useState('Études');
  const [notes, setNotes] = useState('');
  const [reminderMinutes, setReminderMinutes] = useState<string>('');

  // Vérification réelle de la disponibilité des notifications navigateur
  const notificationsSupported = typeof window !== 'undefined' && 'Notification' in window;
  const [notifPermission, setNotifPermission] = useState<string>(() =>
    notificationsSupported ? window.Notification.permission : 'unsupported'
  );

  const requestNotificationPermission = async () => {
    if (!notificationsSupported) return;
    try {
      const result = await window.Notification.requestPermission();
      setNotifPermission(result);
    } catch {
      setNotifPermission('denied');
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setDate(selectedDate);
    setStartTime('09:00');
    setEndTime('10:00');
    setCategory('Études');
    setNotes('');
    setReminderMinutes('');
    setErrorMsg('');
  };

  const openEdit = (ev: AgendaEvent) => {
    setEditingId(ev.id);
    setTitle(ev.title);
    setDate(ev.date);
    setStartTime(ev.startTime);
    setEndTime(ev.endTime);
    setCategory(ev.category);
    setNotes(ev.notes);
    setReminderMinutes(ev.reminderMinutes !== null ? String(ev.reminderMinutes) : '');
    setErrorMsg('');
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = sanitizeText(title, 120);
    if (!cleanTitle) {
      setErrorMsg('Veuillez saisir un titre pour ce créneau.');
      return;
    }
    if (!isValidDateStr(date)) {
      setErrorMsg('La date choisie est invalide.');
      return;
    }
    if (!isValidTimeStr(startTime) || !isValidTimeStr(endTime)) {
      setErrorMsg('Les heures doivent respecter le format HH:MM.');
      return;
    }
    if (endTime <= startTime) {
      setErrorMsg('L’heure de fin doit être postérieure à l’heure de début.');
      return;
    }

    const parsedReminder =
      reminderMinutes !== '' && notifPermission === 'granted'
        ? Math.max(0, Math.min(1440, Number(reminderMinutes)))
        : null;

    const item: AgendaEvent = {
      id: editingId ?? createSafeId(),
      title: cleanTitle,
      date,
      startTime,
      endTime,
      period: getDayPeriodFromTime(startTime),
      category: sanitizeText(category, 40) || 'Personnel',
      reminderMinutes: Number.isFinite(parsedReminder) ? parsedReminder : null,
      notes: sanitizeText(notes, 500, true),
      completed: editingId ? Boolean(events.find((x) => x.id === editingId)?.completed) : false,
    };

    if (editingId) {
      onChange(events.map((ev) => (ev.id === editingId ? item : ev)));
    } else {
      onChange([...events, item]);
    }
    setShowForm(false);
    resetForm();
  };

  const toggleCompleted = (id: string) => {
    onChange(events.map((ev) => (ev.id === id ? { ...ev, completed: !ev.completed } : ev)));
  };

  const deleteEvent = (id: string) => {
    onChange(events.filter((ev) => ev.id !== id));
  };

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const weekSet = new Set(getWeekDates(selectedDate));
    const monthPrefix = selectedDate.slice(0, 7);

    return events
      .filter((ev) => {
        if (viewMode === 'jour' && ev.date !== selectedDate) return false;
        if (viewMode === 'semaine' && !weekSet.has(ev.date)) return false;
        if (viewMode === 'mois' && !ev.date.startsWith(monthPrefix)) return false;
        if (q) {
          return (
            ev.title.toLowerCase().includes(q) ||
            ev.category.toLowerCase().includes(q) ||
            ev.notes.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
  }, [events, viewMode, selectedDate, searchQuery]);

  return (
    <div className="space-y-6 animate-panel-in">
      <PageHeader
        title="Mon Agenda"
        subtitle="Organisez vos journées par créneaux matin, midi et soir."
        action={
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowForm((prev) => !prev);
            }}
            className={primaryBtnClassName}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            {showForm ? 'Fermer' : 'Ajouter un créneau'}
          </button>
        }
      />

      {/* Barre d'outils : Vue Jour / Semaine / Mois, Date, Recherche */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Vue de l’agenda">
            {(['jour', 'semaine', 'mois'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={viewMode === mode}
                onClick={() => setViewMode(mode)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer ${
                  viewMode === mode
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <input
            type="date"
            aria-label="Date de référence"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-mono-tabular text-slate-800 focus:border-violet-600 focus:outline-none"
          />
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filtrer l’agenda..."
            aria-label="Filtrer l’agenda"
            className={`${inputClassName} pl-10`}
          />
        </div>
      </div>

      {/* Information honnête sur les rappels navigateur */}
      <div className="bg-white border border-slate-200/80 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-slate-600">
          <Bell className="w-4 h-4 text-violet-700 shrink-0" aria-hidden="true" />
          <span>
            {!notificationsSupported
              ? 'Les notifications système ne sont pas disponibles dans ce navigateur.'
              : notifPermission === 'granted'
              ? 'Rappels navigateur autorisés (actifs uniquement tant que l’onglet reste ouvert).'
              : notifPermission === 'denied'
              ? 'Notifications bloquées dans les réglages de votre navigateur.'
              : 'Vous pouvez activer les rappels navigateur si vous souhaitez recevoir une alerte.'}
          </span>
        </div>
        {notificationsSupported && notifPermission === 'default' && (
          <button
            type="button"
            onClick={requestNotificationPermission}
            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer shrink-0"
          >
            Autoriser les rappels
          </button>
        )}
      </div>

      {/* Formulaire d'ajout / édition */}
      {showForm && (
        <SectionCard title={editingId ? 'Modifier le créneau' : 'Nouveau créneau'}>
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <p role="alert" className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                {errorMsg}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="ag-title" className={labelClassName}>
                  Intitulé
                </label>
                <input
                  id="ag-title"
                  type="text"
                  required
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex. Révision d’algèbre"
                  className={inputClassName}
                />
              </div>
              <div>
                <label htmlFor="ag-date" className={labelClassName}>
                  Date
                </label>
                <input
                  id="ag-date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={inputClassName}
                />
              </div>
              <div>
                <label htmlFor="ag-cat" className={labelClassName}>
                  Catégorie
                </label>
                <select
                  id="ag-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={inputClassName}
                >
                  <option value="Études">Études</option>
                  <option value="Personnel">Personnel</option>
                  <option value="Sport">Sport</option>
                  <option value="Projet">Projet</option>
                  <option value="Autre">Autre</option>
                </select>
              </div>
              <div>
                <label htmlFor="ag-start" className={labelClassName}>
                  Heure de début
                </label>
                <input
                  id="ag-start"
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className={inputClassName}
                />
              </div>
              <div>
                <label htmlFor="ag-end" className={labelClassName}>
                  Heure de fin
                </label>
                <input
                  id="ag-end"
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className={inputClassName}
                />
              </div>
              {notifPermission === 'granted' && (
                <div>
                  <label htmlFor="ag-rem" className={labelClassName}>
                    Rappel avant (min)
                  </label>
                  <select
                    id="ag-rem"
                    value={reminderMinutes}
                    onChange={(e) => setReminderMinutes(e.target.value)}
                    className={inputClassName}
                  >
                    <option value="">Sans rappel</option>
                    <option value="5">5 minutes avant</option>
                    <option value="15">15 minutes avant</option>
                    <option value="30">30 minutes avant</option>
                  </select>
                </div>
              )}
              <div className="sm:col-span-2 lg:col-span-4">
                <label htmlFor="ag-notes" className={labelClassName}>
                  Notes (optionnel)
                </label>
                <textarea
                  id="ag-notes"
                  rows={2}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Détails, lieu ou matériel à prévoir..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/20"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                className={secondaryBtnClassName}
              >
                Annuler
              </button>
              <button type="submit" className={primaryBtnClassName}>
                {editingId ? 'Enregistrer les modifications' : 'Ajouter à l’agenda'}
              </button>
            </div>
          </form>
        </SectionCard>
      )}

      {/* Liste des créneaux */}
      {filteredEvents.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Aucun créneau sur cette période"
          description="Ajoutez vos séances de travail, activités ou rappels pour structurer votre journée matin, midi et soir."
          actionLabel="Planifier un créneau"
          onAction={() => {
            resetForm();
            setShowForm(true);
          }}
        />
      ) : viewMode === 'jour' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {(['matin', 'midi', 'soir'] as DayPeriod[]).map((period) => {
            const periodEvents = filteredEvents.filter((ev) => ev.period === period);
            return (
              <SectionCard
                key={period}
                title={PERIOD_LABELS[period]}
                subtitle={`${periodEvents.length} créneau(x)`}
              >
                {periodEvents.length === 0 ? (
                  <p className="text-sm text-slate-500">Rien de prévu sur cette tranche.</p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {periodEvents.map((ev) => (
                      <li key={ev.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => toggleCompleted(ev.id)}
                            aria-label={ev.completed ? 'Marquer comme à faire' : 'Marquer comme terminé'}
                            className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                              ev.completed
                                ? 'bg-violet-700 border-violet-700 text-white'
                                : 'border-slate-300 bg-white hover:border-violet-600'
                            }`}
                          >
                            {ev.completed && <Check className="w-3.5 h-3.5" />}
                          </button>
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-medium ${
                                ev.completed ? 'line-through text-slate-400' : 'text-slate-900'
                              }`}
                            >
                              {ev.title}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5 font-mono-tabular">
                              {ev.startTime} – {ev.endTime} · {ev.category}
                            </p>
                            {ev.notes && <p className="text-xs text-slate-600 mt-1">{ev.notes}</p>}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEdit(ev)}
                            aria-label="Modifier"
                            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteEvent(ev.id)}
                            aria-label="Supprimer"
                            className="p-2 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </SectionCard>
            );
          })}
        </div>
      ) : (
        <SectionCard
          title={viewMode === 'semaine' ? 'Planning de la semaine' : 'Planning du mois'}
          subtitle={`${filteredEvents.length} créneau(x) affiché(s)`}
        >
          <ul className="divide-y divide-slate-100">
            {filteredEvents.map((ev) => (
              <li key={ev.id} className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleCompleted(ev.id)}
                    aria-label={ev.completed ? 'Marquer comme à faire' : 'Marquer comme terminé'}
                    className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${
                      ev.completed
                        ? 'bg-violet-700 border-violet-700 text-white'
                        : 'border-slate-300 bg-white hover:border-violet-600'
                    }`}
                  >
                    {ev.completed && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        ev.completed ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {ev.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatDateFr(ev.date)} ·{' '}
                      <span className="font-mono-tabular">
                        {ev.startTime}–{ev.endTime}
                      </span>{' '}
                      · {PERIOD_LABELS[ev.period]} · {ev.category}
                    </p>
                    {ev.notes && <p className="text-xs text-slate-600 mt-1">{ev.notes}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(ev)}
                    aria-label="Modifier"
                    className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteEvent(ev.id)}
                    aria-label="Supprimer"
                    className="p-2 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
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
