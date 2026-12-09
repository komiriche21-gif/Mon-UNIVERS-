/**
 * Modules J (Mes Rendez-vous) et K (Mes Notes).
 */

import { useMemo, useState } from 'react';
import { Calendar, Check, Edit3, FileText, Plus, Search, Trash2 } from 'lucide-react';
import type { AppointmentItem, NoteItem } from '../../types';
import { createSafeId, isValidDateStr, isValidTimeStr, sanitizeText } from '../../utils/security';
import { formatDateFr, getTodayIso } from '../../utils/storage';
import {
  EmptyState,
  inputClassName,
  labelClassName,
  PageHeader,
  primaryBtnClassName,
  secondaryBtnClassName,
  SectionCard,
} from '../ui/CommonUI';

/* ============================================================================
   MODULE J : MES RENDEZ-VOUS
   ============================================================================ */
interface RendezVousModuleProps {
  appointments: AppointmentItem[];
  onChange: (next: AppointmentItem[]) => void;
}

export function RendezVousModule({ appointments, onChange }: RendezVousModuleProps) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(getTodayIso());
  const [time, setTime] = useState('14:00');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState('Administration');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeText(title, 120);
    if (!clean) return setErrorMsg('Indiquez l’objet du rendez-vous.');
    if (!isValidDateStr(date) || !isValidTimeStr(time)) return setErrorMsg('Date ou heure invalide.');
    setErrorMsg('');
    onChange([
      ...appointments,
      {
        id: createSafeId(),
        title: clean,
        date,
        time,
        location: sanitizeText(location, 120),
        category: sanitizeText(category, 40) || 'Rendez-vous',
        notes: sanitizeText(notes, 400, true),
        completed: false,
      },
    ]);
    setTitle('');
    setLocation('');
    setNotes('');
  };

  const sorted = useMemo(
    () =>
      [...appointments].sort(
        (a, b) => Number(a.completed) - Number(b.completed) || a.date.localeCompare(b.date) || a.time.localeCompare(b.time)
      ),
    [appointments]
  );

  return (
    <div className="space-y-6 animate-panel-in">
      <PageHeader
        title="Mes Rendez-vous"
        subtitle="Dates importantes, rendez-vous médicaux, administratifs ou personnels."
      />

      <SectionCard title="Ajouter un rendez-vous ou événement">
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div className="lg:col-span-2">
            <label htmlFor="rv-title" className={labelClassName}>Objet</label>
            <input id="rv-title" type="text" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Rendez-vous scolarité, Dentiste..." className={inputClassName} />
          </div>
          <div>
            <label htmlFor="rv-date" className={labelClassName}>Date</label>
            <input id="rv-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={inputClassName} />
          </div>
          <div>
            <label htmlFor="rv-time" className={labelClassName}>Heure</label>
            <input id="rv-time" type="time" required value={time} onChange={(e) => setTime(e.target.value)} className={inputClassName} />
          </div>
          <div>
            <label htmlFor="rv-loc" className={labelClassName}>Lieu</label>
            <input id="rv-loc" type="text" maxLength={120} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Adresse ou bâtiment" className={inputClassName} />
          </div>
          <div>
            <label htmlFor="rv-cat" className={labelClassName}>Catégorie</label>
            <select id="rv-cat" value={category} onChange={(e) => setCategory(e.target.value)} className={inputClassName}>
              <option value="Administration">Administration</option>
              <option value="Santé">Santé</option>
              <option value="Études">Études</option>
              <option value="Personnel">Personnel</option>
              <option value="Événement">Événement</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="rv-notes" className={labelClassName}>Documents ou notes à retenir</label>
            <input id="rv-notes" type="text" maxLength={400} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ex. Apporter carte étudiante" className={inputClassName} />
          </div>
          <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-between gap-3">
            {errorMsg ? <p className="text-sm text-rose-700">{errorMsg}</p> : <span />}
            <button type="submit" className={primaryBtnClassName}>
              <Plus className="w-4 h-4" aria-hidden="true" /> Enregistrer
            </button>
          </div>
        </form>
      </SectionCard>

      {sorted.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="Aucun rendez-vous prévu"
          description="Ajoutez vos dates importantes et rendez-vous pour les retrouver sur votre tableau de bord."
        />
      ) : (
        <SectionCard title="Liste chronologique" subtitle={`${sorted.filter((a) => !a.completed).length} à venir`}>
          <ul className="divide-y divide-slate-100">
            {sorted.map((apt) => (
              <li key={apt.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() =>
                      onChange(appointments.map((x) => (x.id === apt.id ? { ...x, completed: !x.completed } : x)))
                    }
                    aria-label="Basculer effectué"
                    className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${
                      apt.completed
                        ? 'bg-violet-700 border-violet-700 text-white'
                        : 'border-slate-300 bg-white hover:border-violet-600'
                    }`}
                  >
                    {apt.completed && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <div className="min-w-0">
                    <p className={`text-sm font-medium ${apt.completed ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                      {apt.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatDateFr(apt.date)} · <span className="font-mono-tabular">{apt.time}</span> · {apt.category}
                      {apt.location ? ` · ${apt.location}` : ''}
                    </p>
                    {apt.notes && <p className="text-xs text-slate-600 mt-1">{apt.notes}</p>}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onChange(appointments.filter((x) => x.id !== apt.id))}
                  aria-label="Supprimer le rendez-vous"
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}
    </div>
  );
}

/* ============================================================================
   MODULE K : MES NOTES
   ============================================================================ */
interface NotesModuleProps {
  notes: NoteItem[];
  categories: string[];
  onChange: (next: NoteItem[]) => void;
}

export function NotesModule({ notes, categories, onChange }: NotesModuleProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState(categories[0] ?? 'Journal');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('Toutes');
  const [showEditor, setShowEditor] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setCategory(categories[0] ?? 'Journal');
  };

  const openEdit = (n: NoteItem) => {
    setEditingId(n.id);
    setTitle(n.title);
    setContent(n.content);
    setCategory(n.category);
    setShowEditor(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = sanitizeText(title, 120);
    const cleanContent = sanitizeText(content, 5000, true);
    if (!cleanTitle && !cleanContent) return;

    const nowIso = new Date().toISOString();
    if (editingId) {
      onChange(
        notes.map((n) =>
          n.id === editingId
            ? {
                ...n,
                title: cleanTitle || 'Note sans titre',
                content: cleanContent,
                category,
                updatedAt: nowIso,
              }
            : n
        )
      );
    } else {
      onChange([
        {
          id: createSafeId(),
          title: cleanTitle || 'Note sans titre',
          content: cleanContent,
          category,
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        ...notes,
      ]);
    }
    setShowEditor(false);
    resetForm();
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      if (filterCat !== 'Toutes' && n.category !== filterCat) return false;
      if (q) {
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [notes, filterCat, search]);

  return (
    <div className="space-y-6 animate-panel-in">
      <PageHeader
        title="Mes Notes"
        subtitle="Journal quotidien, prises de notes, idées et brouillons de projets."
        action={
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowEditor((s) => !s);
            }}
            className={primaryBtnClassName}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            {showEditor ? 'Fermer' : 'Nouvelle note'}
          </button>
        }
      />

      {showEditor && (
        <SectionCard title={editingId ? 'Modifier la note' : 'Rédiger une note'}>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="n-title" className={labelClassName}>Titre</label>
                <input id="n-title" type="text" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Titre de votre note..." className={inputClassName} />
              </div>
              <div>
                <label htmlFor="n-cat" className={labelClassName}>Catégorie</label>
                <select id="n-cat" value={category} onChange={(e) => setCategory(e.target.value)} className={inputClassName}>
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="n-body" className={labelClassName}>Contenu</label>
              <textarea
                id="n-body"
                rows={5}
                maxLength={5000}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Écrivez librement vos idées, votre journal du jour ou votre plan de projet..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/20"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowEditor(false);
                  resetForm();
                }}
                className={secondaryBtnClassName}
              >
                Annuler
              </button>
              <button type="submit" className={primaryBtnClassName}>
                Enregistrer la note
              </button>
            </div>
          </form>
        </SectionCard>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['Toutes', ...categories].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setFilterCat(c)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer ${
                filterCat === c
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher dans les notes..."
            aria-label="Rechercher dans les notes"
            className={`${inputClassName} pl-10`}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Aucune note enregistrée"
          description="Créez des notes pour vos cours, votre journal quotidien ou vos idées de projets."
          actionLabel="Écrire une note"
          onAction={() => {
            resetForm();
            setShowEditor(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((n) => (
            <SectionCard
              key={n.id}
              title={n.title}
              subtitle={`${n.category} · ${formatDateFr(n.updatedAt.slice(0, 10))}`}
              rightAction={
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(n)}
                    aria-label="Modifier la note"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange(notes.filter((x) => x.id !== n.id))}
                    aria-label="Supprimer la note"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              }
            >
              <p className="text-sm text-slate-700 whitespace-pre-line line-clamp-6 leading-relaxed">
                {n.content || 'Note vide.'}
              </p>
            </SectionCard>
          ))}
        </div>
      )}
    </div>
  );
}
