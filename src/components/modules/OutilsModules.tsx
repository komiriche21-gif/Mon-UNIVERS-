/**
 * Modules N (Mes Statistiques), O (Mes Paramètres) et P (Mon QR Code).
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  BarChart3,
  Download,
  Plus,
  QrCode as QrCodeIcon,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AppState, CurrencyCode, UserSettings } from '../../types';
import {
  MAX_IMPORT_BYTES,
  sanitizeText,
  validateAndSanitizeBackup,
  validateNumber,
  validateSafeUrl,
} from '../../utils/security';
import {
  createInitialState,
  formatCurrency,
  formatDuration,
  FRENCH_DAYS_SHORT,
  getTodayIso,
  getWeekDates,
} from '../../utils/storage';
import {
  inputClassName,
  labelClassName,
  PageHeader,
  primaryBtnClassName,
  secondaryBtnClassName,
  SectionCard,
} from '../ui/CommonUI';

/* ============================================================================
   MODULE N : MES STATISTIQUES
   ============================================================================ */
interface StatistiquesModuleProps {
  state: AppState;
}

export function StatistiquesModule({ state }: StatistiquesModuleProps) {
  const [period, setPeriod] = useState<'semaine' | 'mois'>('semaine');
  const today = getTodayIso();
  const currentMonth = today.slice(0, 7);
  const weekDates = useMemo(() => getWeekDates(today), [today]);
  const { currency } = state.settings;

  const stats = useMemo(() => {
    // Temps d'étude
    const weekStudyByDay = weekDates.map((d, idx) => ({
      label: FRENCH_DAYS_SHORT[idx],
      minutes: state.workSessions
        .filter((w) => w.date === d)
        .reduce((acc, s) => acc + s.durationMinutes, 0),
    }));

    const totalStudyMinutes = state.workSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    const monthStudyMinutes = state.workSessions
      .filter((w) => w.date.startsWith(currentMonth))
      .reduce((acc, s) => acc + s.durationMinutes, 0);

    // Tâches terminées (devoirs + maison + agenda)
    const hwDone = state.homework.filter((h) => h.completed).length;
    const choresDone = state.chores.filter((c) => c.completed).length;
    const agendaDone = state.agenda.filter((a) => a.completed).length;
    const totalTasks = state.homework.length + state.chores.length + state.agenda.length;
    const doneTasks = hwDone + choresDone + agendaDone;

    // Finances (mois vs global)
    const monthIncome = state.finances
      .filter((f) => f.type === 'revenu' && f.date.startsWith(currentMonth))
      .reduce((a, b) => a + b.amount, 0);
    const monthExpenses = state.finances
      .filter((f) => f.type === 'depense' && f.date.startsWith(currentMonth))
      .reduce((a, b) => a + b.amount, 0);
    const totalSavings = state.finances
      .filter((f) => f.type === 'epargne')
      .reduce((a, b) => a + b.amount, 0);

    // Habitudes sur la semaine
    const habitChecksWeek = state.habits.reduce(
      (acc, h) => acc + weekDates.filter((d) => h.completedDates.includes(d)).length,
      0
    );
    const habitPossibleWeek = state.habits.length * 7;

    // Données mensuelles (6 derniers mois)
    const last6Months: string[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      last6Months.push(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`);
    }
    const studyByMonth = last6Months.map((ym) => {
      const [y, m] = ym.split('-').map(Number);
      const label = new Date(y, m - 1, 1).toLocaleDateString('fr-FR', { month: 'short' });
      const minutes = state.workSessions
        .filter((w) => w.date.startsWith(ym))
        .reduce((acc, s) => acc + s.durationMinutes, 0);
      return { label, minutes };
    });

    return {
      weekStudyByDay,
      studyByMonth,
      totalStudyMinutes,
      monthStudyMinutes,
      doneTasks,
      totalTasks,
      monthIncome,
      monthExpenses,
      totalSavings,
      habitChecksWeek,
      habitPossibleWeek,
    };
  }, [state, weekDates, currentMonth]);

  const activeBars = period === 'semaine' ? stats.weekStudyByDay : stats.studyByMonth;
  const maxMinutes = Math.max(60, ...activeBars.map((b) => b.minutes));

  return (
    <div className="space-y-6 animate-panel-in">
      <PageHeader
        title="Mes Statistiques"
        subtitle="Vue consolidée de votre temps d’étude, tâches accomplies, finances et habitudes."
        action={
          <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
            <button
              type="button"
              onClick={() => setPeriod('semaine')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                period === 'semaine' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Par jour (semaine)
            </button>
            <button
              type="button"
              onClick={() => setPeriod('mois')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                period === 'mois' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Par mois (6 mois)
            </button>
          </div>
        }
      />

      {/* 4 KPI globaux */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Temps d’étude total</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-slate-900">
            {formatDuration(stats.totalStudyMinutes)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Ce mois : {formatDuration(stats.monthStudyMinutes)}
          </p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Tâches terminées</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-slate-900">
            {stats.doneTasks} / {stats.totalTasks}
          </p>
          <p className="text-xs text-slate-500 mt-1">Devoirs, maison et agenda</p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Épargne cumulée</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-violet-700">
            {formatCurrency(stats.totalSavings, currency)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Dépenses du mois : {formatCurrency(stats.monthExpenses, currency)}
          </p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Habitudes (semaine)</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-slate-900">
            {stats.habitPossibleWeek > 0
              ? `${Math.round((stats.habitChecksWeek / stats.habitPossibleWeek) * 100)} %`
              : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {stats.habitChecksWeek} validation(s)
          </p>
        </div>
      </div>

      {/* Graphique SVG du temps d'étude */}
      <SectionCard
        title={
          period === 'semaine'
            ? 'Temps d’étude sur la semaine en cours'
            : 'Temps d’étude sur les 6 derniers mois'
        }
        subtitle="Calculé à partir de vos sessions dans Mon Travail"
      >
        <div className="pt-2">
          <div className="grid grid-cols-6 sm:grid-cols-7 gap-3 items-end h-52">
            {activeBars.map((bar) => {
              const heightPct = Math.round((bar.minutes / maxMinutes) * 100);
              return (
                <div key={bar.label} className="flex flex-col items-center justify-end h-full gap-2">
                  <span className="font-mono-tabular text-[11px] text-slate-500">
                    {bar.minutes > 0 ? formatDuration(bar.minutes) : '0'}
                  </span>
                  <div className="w-full max-w-[44px] flex-1 flex items-end bg-slate-100 rounded-xl overflow-hidden">
                    <div
                      className="w-full rounded-xl bg-violet-700 transition-all duration-300"
                      style={{ height: `${Math.max(bar.minutes > 0 ? 8 : 0, heightPct)}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-700 capitalize">{bar.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </SectionCard>

      {/* Comparatif revenus / dépenses du mois */}
      <SectionCard title="Équilibre financier du mois en cours">
        <div className="space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-700">Revenus du mois</span>
            <span className="font-mono-tabular font-semibold text-emerald-700">
              {formatCurrency(stats.monthIncome, currency)}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-700">Dépenses du mois</span>
            <span className="font-mono-tabular font-semibold text-slate-900">
              {formatCurrency(stats.monthExpenses, currency)}
            </span>
          </div>
          {stats.monthIncome === 0 && stats.monthExpenses === 0 && (
            <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
              <BarChart3 className="w-4 h-4 text-slate-400" aria-hidden="true" />
              <span>Enregistrez des opérations dans Mon Argent pour visualiser vos statistiques mensuelles.</span>
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  );
}

/* ============================================================================
   MODULE O : MES PARAMÈTRES
   ============================================================================ */
interface ParametresModuleProps {
  state: AppState;
  onSettingsChange: (next: UserSettings) => void;
  onRestoreBackup: (next: AppState) => void;
  onResetAll: () => void;
}

export function ParametresModule({
  state,
  onSettingsChange,
  onRestoreBackup,
  onResetAll,
}: ParametresModuleProps) {
  const { settings } = state;
  const [newExpCat, setNewExpCat] = useState('');
  const [newNoteCat, setNewNoteCat] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmText, setConfirmText] = useState('');
  const [showResetBox, setShowResetBox] = useState(false);

  const exportJsonBackup = () => {
    try {
      const payload = JSON.stringify(state, null, 2);
      const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lunivers-de-le-riche-sauvegarde-${getTodayIso()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setFeedback({ type: 'ok', text: 'Sauvegarde JSON téléchargée avec succès.' });
    } catch {
      setFeedback({ type: 'err', text: 'Impossible de générer le fichier de sauvegarde.' });
    }
  };

  const exportReadableCsv = () => {
    try {
      const lines = [
        'Type;Date;Titre/Libelle;Details;Montant_ou_Duree',
        ...state.finances.map(
          (f) => `Finance (${f.type});${f.date};"${f.label.replace(/"/g, '""')}";"${f.category}";${f.amount}`
        ),
        ...state.homework.map(
          (h) => `Devoir;${h.dueDate};"${h.title.replace(/"/g, '""')}";"${h.subject}";${h.completed ? 'Termine' : 'A faire'}`
        ),
        ...state.workSessions.map(
          (w) => `Travail;${w.date};"${w.title.replace(/"/g, '""')}";"${w.subject}";${w.durationMinutes} min`
        ),
      ];
      const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lunivers-de-le-riche-export-${getTodayIso()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setFeedback({ type: 'ok', text: 'Export CSV téléchargé avec succès.' });
    } catch {
      setFeedback({ type: 'err', text: 'Impossible de générer l’export CSV.' });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > MAX_IMPORT_BYTES) {
      setFeedback({ type: 'err', text: 'Fichier refusé : taille supérieure à 2 Mo.' });
      return;
    }

    try {
      const text = await file.text();
      const validation = validateAndSanitizeBackup(text, createInitialState());
      if (!validation.ok) {
        setFeedback({ type: 'err', text: validation.error });
        return;
      }
      onRestoreBackup(validation.state);
      setFeedback({ type: 'ok', text: 'Sauvegarde restaurée et vérifiée avec succès.' });
    } catch {
      setFeedback({ type: 'err', text: 'Impossible de lire ce fichier.' });
    }
  };

  const addExpenseCat = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeText(newExpCat, 30);
    if (!clean || settings.expenseCategories.includes(clean)) return;
    onSettingsChange({ ...settings, expenseCategories: [...settings.expenseCategories, clean] });
    setNewExpCat('');
  };

  const addNoteCat = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeText(newNoteCat, 30);
    if (!clean || settings.noteCategories.includes(clean)) return;
    onSettingsChange({ ...settings, noteCategories: [...settings.noteCategories, clean] });
    setNewNoteCat('');
  };

  return (
    <div className="space-y-6 animate-panel-in">
      <PageHeader
        title="Mes Paramètres"
        subtitle="Personnalisation de votre profil, catégories, sauvegarde JSON et gestion des données."
      />

      {feedback && (
        <div
          role="status"
          className={`rounded-xl px-4 py-3 text-sm border ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <SectionCard title="Préférences personnelles">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="p-name" className={labelClassName}>Votre prénom ou pseudo</label>
            <input
              id="p-name"
              type="text"
              maxLength={40}
              value={settings.studentName}
              onChange={(e) =>
                onSettingsChange({ ...settings, studentName: sanitizeText(e.target.value, 40) })
              }
              placeholder="Ex. Le_Riche"
              className={inputClassName}
            />
          </div>
          <div>
            <label htmlFor="p-curr" className={labelClassName}>Devise</label>
            <select
              id="p-curr"
              value={settings.currency}
              onChange={(e) =>
                onSettingsChange({ ...settings, currency: e.target.value as CurrencyCode })
              }
              className={inputClassName}
            >
              <option value="€">Euro (€)</option>
              <option value="FCFA">Franc CFA (FCFA)</option>
              <option value="$">Dollar ($)</option>
              <option value="CHF">Franc suisse (CHF)</option>
            </select>
          </div>
          <div>
            <label htmlFor="p-study" className={labelClassName}>Objectif révision / jour (min)</label>
            <input
              id="p-study"
              type="number"
              min="15"
              max="720"
              value={settings.dailyStudyGoalMinutes}
              onChange={(e) =>
                onSettingsChange({
                  ...settings,
                  dailyStudyGoalMinutes: validateNumber(e.target.value, 15, 720, 120),
                })
              }
              className={inputClassName}
            />
          </div>
          <div>
            <label htmlFor="p-sleep" className={labelClassName}>Objectif sommeil (heures)</label>
            <input
              id="p-sleep"
              type="number"
              min="4"
              max="14"
              value={settings.sleepGoalHours}
              onChange={(e) =>
                onSettingsChange({
                  ...settings,
                  sleepGoalHours: validateNumber(e.target.value, 4, 14, 8),
                })
              }
              className={inputClassName}
            />
          </div>
        </div>
      </SectionCard>

      {/* Catégories personnalisées */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionCard title="Catégories de dépenses">
          <form onSubmit={addExpenseCat} className="flex gap-2 mb-4">
            <input
              type="text"
              maxLength={30}
              value={newExpCat}
              onChange={(e) => setNewExpCat(e.target.value)}
              placeholder="Nouvelle catégorie..."
              aria-label="Nouvelle catégorie de dépense"
              className={inputClassName}
            />
            <button type="submit" className={primaryBtnClassName}>
              <Plus className="w-4 h-4" /> Ajouter
            </button>
          </form>
          <ul className="divide-y divide-slate-100">
            {settings.expenseCategories.map((cat) => (
              <li key={cat} className="py-2 flex items-center justify-between text-sm">
                <span className="text-slate-800">{cat}</span>
                {settings.expenseCategories.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      onSettingsChange({
                        ...settings,
                        expenseCategories: settings.expenseCategories.filter((c) => c !== cat),
                      })
                    }
                    aria-label={`Supprimer ${cat}`}
                    className="p-1.5 text-slate-400 hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard title="Catégories de notes">
          <form onSubmit={addNoteCat} className="flex gap-2 mb-4">
            <input
              type="text"
              maxLength={30}
              value={newNoteCat}
              onChange={(e) => setNewNoteCat(e.target.value)}
              placeholder="Nouvelle catégorie..."
              aria-label="Nouvelle catégorie de note"
              className={inputClassName}
            />
            <button type="submit" className={primaryBtnClassName}>
              <Plus className="w-4 h-4" /> Ajouter
            </button>
          </form>
          <ul className="divide-y divide-slate-100">
            {settings.noteCategories.map((cat) => (
              <li key={cat} className="py-2 flex items-center justify-between text-sm">
                <span className="text-slate-800">{cat}</span>
                {settings.noteCategories.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      onSettingsChange({
                        ...settings,
                        noteCategories: settings.noteCategories.filter((c) => c !== cat),
                      })
                    }
                    aria-label={`Supprimer ${cat}`}
                    className="p-1.5 text-slate-400 hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      {/* Sauvegarde & Restauration */}
      <SectionCard
        title="Sauvegarde, export et restauration"
        subtitle="Vos données restent dans ce navigateur. Exportez régulièrement une copie JSON."
      >
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={exportJsonBackup} className={primaryBtnClassName}>
            <Download className="w-4 h-4" aria-hidden="true" /> Télécharger ma sauvegarde (.json)
          </button>

          <label className={secondaryBtnClassName}>
            <Upload className="w-4 h-4" aria-hidden="true" /> Restaurer un fichier (.json)
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="sr-only"
            />
          </label>

          <button type="button" onClick={exportReadableCsv} className={secondaryBtnClassName}>
            <Download className="w-4 h-4" aria-hidden="true" /> Export tableur (.csv)
          </button>
        </div>
      </SectionCard>

      {/* Réinitialisation sécurisée */}
      <SectionCard title="Zone de réinitialisation">
        {!showResetBox ? (
          <button
            type="button"
            onClick={() => setShowResetBox(true)}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-800 hover:bg-rose-100 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" /> Réinitialiser toutes les données
          </button>
        ) : (
          <div className="space-y-3 rounded-xl border border-rose-200 bg-rose-50 p-4">
            <div className="flex items-start gap-2.5 text-sm text-rose-900">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                Cette action effacera définitivement toutes vos données locales (cours, finances, notes,
                agenda). Tapez <strong>EFFACER</strong> ci-dessous pour confirmer.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="Tapez EFFACER"
                aria-label="Confirmation de réinitialisation"
                className={inputClassName}
              />
              <button
                type="button"
                disabled={confirmText.trim().toUpperCase() !== 'EFFACER'}
                onClick={() => {
                  onResetAll();
                  setConfirmText('');
                  setShowResetBox(false);
                  setFeedback({ type: 'ok', text: 'Toutes les données locales ont été effacées.' });
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-700 text-white text-sm font-medium hover:bg-rose-800 disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                Confirmer l’effacement
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowResetBox(false);
                  setConfirmText('');
                }}
                className={secondaryBtnClassName}
              >
                Annuler
              </button>
            </div>
          </div>
        )}
      </SectionCard>
    </div>
  );
}

/* ============================================================================
   MODULE P : MON QR CODE
   ============================================================================ */
export function QrCodeModule() {
  const [urlInput, setUrlInput] = useState('');
  const [qrColor, setQrColor] = useState<'#0B1120' | '#6D28D9'>('#0B1120');
  const [generatedUrl, setGeneratedUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!generatedUrl || !canvasRef.current) return;
    QRCode.toCanvas(
      canvasRef.current,
      generatedUrl,
      {
        width: 260,
        margin: 2,
        color: {
          dark: qrColor,
          light: '#FFFFFF',
        },
      },
      (err) => {
        if (err) {
          setErrorMsg('Impossible de dessiner le QR Code.');
        }
      }
    );
  }, [generatedUrl, qrColor]);

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateSafeUrl(urlInput, false);
    if (!check.valid) {
      setErrorMsg(check.error ?? 'URL invalide.');
      setGeneratedUrl('');
      return;
    }
    setErrorMsg('');
    setGeneratedUrl(check.normalized);
  };

  const downloadPng = () => {
    if (!canvasRef.current || !generatedUrl) return;
    const dataUrl = canvasRef.current.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'lunivers-de-le-riche-qrcode.png';
    link.click();
  };

  return (
    <div className="space-y-6 animate-panel-in">
      <PageHeader
        title="Mon QR Code"
        subtitle="Collez l’URL réelle de votre site après sa mise en ligne pour générer et télécharger votre QR Code PNG."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionCard title="1. Saisir votre URL publiée">
          <form onSubmit={handleGenerate} className="space-y-4">
            <div>
              <label htmlFor="qr-url" className={labelClassName}>
                Adresse publique de votre site (https://)
              </label>
              <input
                id="qr-url"
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://..."
                className={inputClassName}
              />
              <p className="mt-1.5 text-xs text-slate-500">
                Aucune URL n’est inventée automatiquement : saisissez exactement le lien fourni par GitHub Pages,
                Netlify ou Vercel après publication.
              </p>
            </div>

            <div>
              <span className={labelClassName}>Couleur du QR Code</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setQrColor('#0B1120')}
                  className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-medium border cursor-pointer ${
                    qrColor === '#0B1120'
                      ? 'bg-[#0B1120] text-white border-[#0B1120]'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  Bleu Nuit
                </button>
                <button
                  type="button"
                  onClick={() => setQrColor('#6D28D9')}
                  className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-medium border cursor-pointer ${
                    qrColor === '#6D28D9'
                      ? 'bg-violet-700 text-white border-violet-700'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  Violet Royal
                </button>
              </div>
            </div>

            {errorMsg && (
              <p role="alert" className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                {errorMsg}
              </p>
            )}

            <button type="submit" className={primaryBtnClassName}>
              <QrCodeIcon className="w-4 h-4" aria-hidden="true" /> Générer le QR Code
            </button>
          </form>
        </SectionCard>

        <SectionCard title="2. Aperçu & téléchargement PNG">
          {!generatedUrl ? (
            <div className="py-10 text-center flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mb-3">
                <QrCodeIcon className="w-7 h-7" aria-hidden="true" />
              </div>
              <p className="text-sm font-medium text-slate-800">En attente de votre URL</p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Entrez votre lien public à gauche puis cliquez sur « Générer le QR Code ».
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 py-2">
              <div className="p-4 rounded-2xl border border-slate-200 bg-white">
                <canvas ref={canvasRef} aria-label={`QR Code pour ${generatedUrl}`} />
              </div>
              <p className="text-xs text-slate-500 font-mono-tabular break-all text-center max-w-xs">
                {generatedUrl}
              </p>
              <button type="button" onClick={downloadPng} className={primaryBtnClassName}>
                <Download className="w-4 h-4" aria-hidden="true" /> Télécharger le PNG
              </button>
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
