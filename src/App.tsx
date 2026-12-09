/**
 * Composant racine de L'UNIVERS DE LE_RICHE.
 * Gère la navigation responsive (barre latérale sur ordinateur, barre inférieure sur mobile),
 * la recherche globale, l'ajout rapide et la sauvegarde locale automatique.
 */

import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calendar,
  CalendarDays,
  Clock,
  CloudSun,
  Compass,
  FileText,
  Film,
  Flame,
  GraduationCap,
  Home,
  LayoutDashboard,
  Menu,
  Moon,
  Plus,
  QrCode,
  Search,
  Settings,
  ShoppingBag,
  Wallet,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Dashboard } from './components/Dashboard';
import { Logo } from './components/Logo';
import { AgendaModule } from './components/modules/AgendaModule';
import { ArgentModule } from './components/modules/ArgentModule';
import { HabitudesModule, LoisirsModule, ReposModule } from './components/modules/BienEtreModules';
import { CampusModule } from './components/modules/CampusModule';
import { MaisonModule, MarcheModule } from './components/modules/MaisonMarcheModule';
import { AssistantModule, MeteoModule } from './components/modules/MeteoAssistantModule';
import { NotesModule, RendezVousModule } from './components/modules/OrganisationModules';
import { ParametresModule, QrCodeModule, StatistiquesModule } from './components/modules/OutilsModules';
import { TravailModule } from './components/modules/TravailModule';
import { inputClassName, labelClassName, primaryBtnClassName, secondaryBtnClassName } from './components/ui/CommonUI';
import type { AppState, ModuleId } from './types';
import { createSafeId, isValidDateStr, isValidTimeStr, sanitizeText } from './utils/security';
import {
  createInitialState,
  getDayPeriodFromTime,
  getTodayIso,
  loadAppState,
  saveAppState,
} from './utils/storage';

interface NavItem {
  id: ModuleId;
  label: string;
  icon: LucideIcon;
  group: 'Général' | 'Études & Travail' | 'Vie quotidienne' | 'Outils';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard, group: 'Général' },
  { id: 'agenda', label: 'Mon Agenda', icon: CalendarDays, group: 'Général' },
  { id: 'rendezvous', label: 'Mes Rendez-vous', icon: Calendar, group: 'Général' },
  { id: 'notes', label: 'Mes Notes', icon: FileText, group: 'Général' },

  { id: 'campus', label: 'Mon Campus', icon: GraduationCap, group: 'Études & Travail' },
  { id: 'travail', label: 'Mon Travail', icon: Clock, group: 'Études & Travail' },
  { id: 'statistiques', label: 'Mes Statistiques', icon: BarChart3, group: 'Études & Travail' },

  { id: 'argent', label: 'Mon Argent', icon: Wallet, group: 'Vie quotidienne' },
  { id: 'maison', label: 'Ma Maison', icon: Home, group: 'Vie quotidienne' },
  { id: 'marche', label: 'Mon Marché', icon: ShoppingBag, group: 'Vie quotidienne' },
  { id: 'habitudes', label: 'Mes Habitudes', icon: Flame, group: 'Vie quotidienne' },
  { id: 'repos', label: 'Mon Repos', icon: Moon, group: 'Vie quotidienne' },
  { id: 'loisirs', label: 'Mes Loisirs', icon: Film, group: 'Vie quotidienne' },

  { id: 'meteo', label: 'Ma Météo', icon: CloudSun, group: 'Outils' },
  { id: 'assistant', label: 'Mon Assistant', icon: Compass, group: 'Outils' },
  { id: 'qrcode', label: 'Mon QR Code', icon: QrCode, group: 'Outils' },
  { id: 'parametres', label: 'Mes Paramètres', icon: Settings, group: 'Outils' },
];

const NAV_GROUPS: NavItem['group'][] = ['Général', 'Études & Travail', 'Vie quotidienne', 'Outils'];

interface SearchHit {
  id: string;
  module: ModuleId;
  moduleLabel: string;
  title: string;
  detail: string;
}

export default function App() {
  const [initialLoad] = useState(() => loadAppState());
  const [state, setState] = useState<AppState>(initialLoad.state);
  const [storageError, setStorageError] = useState<string | null>(initialLoad.error);
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');

  // Navigation mobile (tiroir complet) et recherche globale
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  // Fenêtre d'ajout rapide (Tâche / Note / Agenda)
  const [quickModal, setQuickModal] = useState<'task' | 'note' | 'event' | null>(null);
  const [qTitle, setQTitle] = useState('');
  const [qSub, setQSub] = useState('');
  const [qDate, setQDate] = useState(getTodayIso());
  const [qStart, setQStart] = useState('09:00');
  const [qEnd, setQEnd] = useState('10:00');
  const [qBody, setQBody] = useState('');

  // Sauvegarde automatique sécurisée dans localStorage à chaque changement
  useEffect(() => {
    const res = saveAppState(state);
    if (!res.ok && res.error) {
      setStorageError(res.error);
    }
  }, [state]);

  // Recherche globale multi-modules en temps réel
  const searchResults = useMemo<SearchHit[]>(() => {
    const q = globalQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const hits: SearchHit[] = [];

    for (const ev of state.agenda) {
      if (ev.title.toLowerCase().includes(q) || ev.category.toLowerCase().includes(q)) {
        hits.push({ id: `ag-${ev.id}`, module: 'agenda', moduleLabel: 'Mon Agenda', title: ev.title, detail: `${ev.date} · ${ev.startTime}` });
      }
    }
    for (const hw of state.homework) {
      if (hw.title.toLowerCase().includes(q) || hw.subject.toLowerCase().includes(q)) {
        hits.push({ id: `hw-${hw.id}`, module: 'campus', moduleLabel: 'Mon Campus', title: hw.title, detail: `${hw.subject} · ${hw.dueDate}` });
      }
    }
    for (const c of state.courses) {
      if (c.subject.toLowerCase().includes(q) || c.teacher.toLowerCase().includes(q)) {
        hits.push({ id: `co-${c.id}`, module: 'campus', moduleLabel: 'Mon Campus', title: c.subject, detail: `${c.startTime}–${c.endTime}` });
      }
    }
    for (const f of state.finances) {
      if (f.label.toLowerCase().includes(q) || f.category.toLowerCase().includes(q)) {
        hits.push({ id: `fi-${f.id}`, module: 'argent', moduleLabel: 'Mon Argent', title: f.label, detail: `${f.category} · ${f.date}` });
      }
    }
    for (const n of state.notes) {
      if (n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)) {
        hits.push({ id: `no-${n.id}`, module: 'notes', moduleLabel: 'Mes Notes', title: n.title, detail: n.category });
      }
    }
    for (const rv of state.appointments) {
      if (rv.title.toLowerCase().includes(q) || rv.location.toLowerCase().includes(q)) {
        hits.push({ id: `rv-${rv.id}`, module: 'rendezvous', moduleLabel: 'Mes Rendez-vous', title: rv.title, detail: `${rv.date} · ${rv.time}` });
      }
    }
    for (const mk of state.market) {
      if (mk.name.toLowerCase().includes(q)) {
        hits.push({ id: `mk-${mk.id}`, module: 'marche', moduleLabel: 'Mon Marché', title: mk.name, detail: mk.quantity });
      }
    }
    for (const ch of state.chores) {
      if (ch.title.toLowerCase().includes(q)) {
        hits.push({ id: `ch-${ch.id}`, module: 'maison', moduleLabel: 'Ma Maison', title: ch.title, detail: ch.category });
      }
    }
    return hits.slice(0, 12);
  }, [globalQuery, state]);

  const navigateTo = (mod: ModuleId) => {
    setActiveModule(mod);
    setMobileMenuOpen(false);
    setGlobalQuery('');
    setMobileSearchOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openQuickModal = (kind: 'task' | 'note' | 'event') => {
    setQuickModal(kind);
    setQTitle('');
    setQSub('');
    setQDate(getTodayIso());
    setQStart('09:00');
    setQEnd('10:00');
    setQBody('');
  };

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = sanitizeText(qTitle, 120);
    if (!cleanTitle) return;

    if (quickModal === 'task') {
      setState((prev) => ({
        ...prev,
        homework: [
          {
            id: createSafeId(),
            title: cleanTitle,
            subject: sanitizeText(qSub, 80) || 'Général',
            type: 'devoir',
            dueDate: isValidDateStr(qDate) ? qDate : getTodayIso(),
            priority: 'moyenne',
            completed: false,
            notes: '',
          },
          ...prev.homework,
        ],
      }));
    } else if (quickModal === 'note') {
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        notes: [
          {
            id: createSafeId(),
            title: cleanTitle,
            content: sanitizeText(qBody, 5000, true),
            category: prev.settings.noteCategories[0] ?? 'Journal',
            createdAt: nowIso,
            updatedAt: nowIso,
          },
          ...prev.notes,
        ],
      }));
    } else if (quickModal === 'event') {
      const start = isValidTimeStr(qStart) ? qStart : '09:00';
      const end = isValidTimeStr(qEnd) && qEnd > start ? qEnd : '10:00';
      setState((prev) => ({
        ...prev,
        agenda: [
          ...prev.agenda,
          {
            id: createSafeId(),
            title: cleanTitle,
            date: isValidDateStr(qDate) ? qDate : getTodayIso(),
            startTime: start,
            endTime: end,
            period: getDayPeriodFromTime(start),
            category: 'Personnel',
            reminderMinutes: null,
            notes: '',
            completed: false,
          },
        ],
      }));
    }
    setQuickModal(null);
  };

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeModule) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* =====================================================================
          MENU LATÉRAL ORDINATEUR (Bleu Nuit)
          ===================================================================== */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[272px] lg:fixed lg:inset-y-0 bg-[#0B1120] text-slate-200 border-r border-slate-800 z-30">
        <div className="px-5 py-5 border-b border-slate-800/80">
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="text-left w-full cursor-pointer"
          >
            <Logo size={38} showWordmark darkBackground />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Navigation principale">
          {NAV_GROUPS.map((group) => (
            <div key={group}>
              <p className="px-3 mb-1.5 text-[11px] font-medium text-slate-400">{group}</p>
              <ul className="space-y-0.5">
                {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                  const Icon = item.icon;
                  const active = activeModule === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => navigateTo(item.id)}
                        aria-current={active ? 'page' : undefined}
                        className={`w-full min-h-[40px] flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-violet-700 text-white font-medium'
                            : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>

      {/* =====================================================================
          CONTENU PRINCIPAL (Décalé à droite sur ordinateur)
          ===================================================================== */}
      <div className="flex-1 lg:pl-[272px] flex flex-col min-h-screen">
        {/* Barre supérieure ordinateur */}
        <header className="hidden lg:flex items-center justify-between gap-6 px-8 py-4 bg-white border-b border-slate-200/80 sticky top-0 z-20">
          {/* Recherche globale */}
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={globalQuery}
              onChange={(e) => setGlobalQuery(e.target.value)}
              placeholder="Rechercher partout (cours, notes, dépenses, rendez-vous...)"
              aria-label="Recherche globale"
              className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/20"
            />

            {/* Résultats de recherche globale */}
            {globalQuery.trim().length >= 2 && (
              <div className="absolute left-0 right-0 mt-2 bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden z-40">
                {searchResults.length === 0 ? (
                  <p className="px-4 py-3 text-sm text-slate-500">Aucun résultat trouvé.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                    {searchResults.map((hit) => (
                      <li key={hit.id}>
                        <button
                          type="button"
                          onClick={() => navigateTo(hit.module)}
                          className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">{hit.title}</p>
                            <p className="text-xs text-slate-500 truncate">{hit.detail}</p>
                          </div>
                          <span className="text-xs font-medium text-violet-700 shrink-0">
                            {hit.moduleLabel}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Boutons d'accès rapide : Tâche, Note, Calendrier */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => openQuickModal('task')}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 text-violet-700" aria-hidden="true" />
              + Tâche
            </button>
            <button
              type="button"
              onClick={() => openQuickModal('note')}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5 text-violet-700" aria-hidden="true" />
              + Note
            </button>
            <button
              type="button"
              onClick={() => navigateTo('agenda')}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-violet-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-violet-800 cursor-pointer whitespace-nowrap"
            >
              <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
              Calendrier
            </button>
          </div>
        </header>

        {/* Barre supérieure compacte mobile / tablette */}
        <header className="lg:hidden sticky top-0 z-20 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer"
          >
            <Logo size={32} showWordmark={false} />
            <span className="font-display text-sm font-bold text-slate-900 truncate">
              {activeNavMeta.label}
            </span>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setMobileSearchOpen((o) => !o)}
              aria-label="Rechercher"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => openQuickModal('task')}
              aria-label="Ajout rapide"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-violet-700 hover:bg-violet-50 cursor-pointer"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Panneau de recherche mobile */}
        {mobileSearchOpen && (
          <div className="lg:hidden bg-white border-b border-slate-200 p-4 space-y-3">
            <input
              type="search"
              autoFocus
              value={globalQuery}
              onChange={(e) => setGlobalQuery(e.target.value)}
              placeholder="Rechercher dans tous les modules..."
              className={inputClassName}
            />
            {globalQuery.trim().length >= 2 && (
              <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                {searchResults.length === 0 ? (
                  <p className="text-sm text-slate-500 py-2">Aucun résultat.</p>
                ) : (
                  searchResults.map((hit) => (
                    <button
                      key={hit.id}
                      type="button"
                      onClick={() => navigateTo(hit.module)}
                      className="w-full text-left py-2.5 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{hit.title}</p>
                        <p className="text-xs text-slate-500 truncate">{hit.detail}</p>
                      </div>
                      <span className="text-xs font-medium text-violet-700 shrink-0">{hit.moduleLabel}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* Message d'erreur de stockage si nécessaire */}
        {storageError && (
          <div role="alert" className="mx-4 lg:mx-8 mt-4 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900 flex items-center justify-between gap-3">
            <span>{storageError}</span>
            <button
              type="button"
              onClick={() => setStorageError(null)}
              className="text-xs font-medium underline cursor-pointer shrink-0"
            >
              Fermer
            </button>
          </div>
        )}

        {/* Contenu du module actif */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {activeModule === 'dashboard' && (
            <Dashboard state={state} onNavigate={navigateTo} onQuickAdd={openQuickModal} />
          )}

          {activeModule === 'agenda' && (
            <AgendaModule
              events={state.agenda}
              onChange={(agenda) => setState((prev) => ({ ...prev, agenda }))}
            />
          )}

          {activeModule === 'campus' && (
            <CampusModule
              courses={state.courses}
              subjects={state.subjects}
              homework={state.homework}
              grades={state.grades}
              onCoursesChange={(courses) => setState((prev) => ({ ...prev, courses }))}
              onSubjectsChange={(subjects) => setState((prev) => ({ ...prev, subjects }))}
              onHomeworkChange={(homework) => setState((prev) => ({ ...prev, homework }))}
              onGradesChange={(grades) => setState((prev) => ({ ...prev, grades }))}
            />
          )}

          {activeModule === 'argent' && (
            <ArgentModule
              finances={state.finances}
              categories={state.settings.expenseCategories}
              currency={state.settings.currency}
              onChange={(finances) => setState((prev) => ({ ...prev, finances }))}
            />
          )}

          {activeModule === 'maison' && (
            <MaisonModule
              chores={state.chores}
              onChange={(chores) => setState((prev) => ({ ...prev, chores }))}
            />
          )}

          {activeModule === 'marche' && (
            <MarcheModule
              items={state.market}
              budget={state.settings.monthlyMarketBudget}
              currency={state.settings.currency}
              onChange={(market) => setState((prev) => ({ ...prev, market }))}
              onBudgetChange={(monthlyMarketBudget) =>
                setState((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, monthlyMarketBudget },
                }))
              }
            />
          )}

          {activeModule === 'travail' && (
            <TravailModule
              sessions={state.workSessions}
              onChange={(workSessions) => setState((prev) => ({ ...prev, workSessions }))}
            />
          )}

          {activeModule === 'loisirs' && (
            <LoisirsModule
              items={state.leisure}
              onChange={(leisure) => setState((prev) => ({ ...prev, leisure }))}
            />
          )}

          {activeModule === 'repos' && (
            <ReposModule
              sleepRecords={state.sleepRecords}
              breaks={state.breaks}
              sleepGoalHours={state.settings.sleepGoalHours}
              onSleepChange={(sleepRecords) => setState((prev) => ({ ...prev, sleepRecords }))}
              onBreaksChange={(breaks) => setState((prev) => ({ ...prev, breaks }))}
            />
          )}

          {activeModule === 'habitudes' && (
            <HabitudesModule
              habits={state.habits}
              onChange={(habits) => setState((prev) => ({ ...prev, habits }))}
            />
          )}

          {activeModule === 'rendezvous' && (
            <RendezVousModule
              appointments={state.appointments}
              onChange={(appointments) => setState((prev) => ({ ...prev, appointments }))}
            />
          )}

          {activeModule === 'notes' && (
            <NotesModule
              notes={state.notes}
              categories={state.settings.noteCategories}
              onChange={(notes) => setState((prev) => ({ ...prev, notes }))}
            />
          )}

          {activeModule === 'meteo' && (
            <MeteoModule
              weatherCache={state.weatherCache}
              savedCity={state.settings.weatherCity}
              onUpdateWeather={(weatherCache, weatherCity) =>
                setState((prev) => ({
                  ...prev,
                  weatherCache,
                  settings: { ...prev.settings, weatherCity },
                }))
              }
            />
          )}

          {activeModule === 'assistant' && (
            <AssistantModule state={state} onNavigate={navigateTo} />
          )}

          {activeModule === 'statistiques' && <StatistiquesModule state={state} />}

          {activeModule === 'parametres' && (
            <ParametresModule
              state={state}
              onSettingsChange={(settings) => setState((prev) => ({ ...prev, settings }))}
              onRestoreBackup={(restored) => setState(restored)}
              onResetAll={() => setState(createInitialState())}
            />
          )}

          {activeModule === 'qrcode' && <QrCodeModule />}
        </main>
      </div>

      {/* =====================================================================
          NAVIGATION INFÉRIEURE SUR TÉLÉPHONE / TABLETTE
          ===================================================================== */}
      <nav
        aria-label="Navigation rapide mobile"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {(
            [
              { id: 'dashboard', label: 'Accueil', icon: LayoutDashboard },
              { id: 'agenda', label: 'Agenda', icon: CalendarDays },
              { id: 'campus', label: 'Campus', icon: GraduationCap },
              { id: 'argent', label: 'Argent', icon: Wallet },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeModule === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigateTo(tab.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
                  active ? 'text-violet-700' : 'text-slate-500'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
              mobileMenuOpen ? 'text-violet-700' : 'text-slate-500'
            }`}
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
            <span>Menu</span>
          </button>
        </div>
      </nav>

      {/* =====================================================================
          TIROIR COMPLET DES MODULES SUR MOBILE
          ===================================================================== */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end">
          <div className="w-full max-h-[85vh] bg-white rounded-t-3xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <Logo size={34} showWordmark />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fermer le menu"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-5">
              {NAV_GROUPS.map((group) => (
                <div key={group}>
                  <p className="text-xs font-medium text-slate-400 mb-2 px-1">{group}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                      const Icon = item.icon;
                      const active = activeModule === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => navigateTo(item.id)}
                          className={`min-h-[48px] flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium text-left cursor-pointer border ${
                            active
                              ? 'bg-violet-700 text-white border-violet-700'
                              : 'bg-slate-50 text-slate-800 border-slate-200/80'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          FENÊTRE D'AJOUT RAPIDE (TÂCHE / NOTE / CRÉNEAU AGENDA)
          ===================================================================== */}
      {quickModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {quickModal === 'task'
                  ? 'Nouveau devoir / tâche'
                  : quickModal === 'note'
                  ? 'Nouvelle note rapide'
                  : 'Nouveau créneau agenda'}
              </h2>
              <button
                type="button"
                onClick={() => setQuickModal(null)}
                aria-label="Fermer"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleQuickSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="qk-title" className={labelClassName}>Titre</label>
                <input
                  id="qk-title"
                  type="text"
                  required
                  maxLength={120}
                  autoFocus
                  value={qTitle}
                  onChange={(e) => setQTitle(e.target.value)}
                  placeholder={
                    quickModal === 'task'
                      ? 'Ex. Exercices de chimie'
                      : quickModal === 'note'
                      ? 'Ex. Idée pour le projet'
                      : 'Ex. Séance de sport'
                  }
                  className={inputClassName}
                />
              </div>

              {quickModal === 'task' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="qk-subj" className={labelClassName}>Matière</label>
                    <input
                      id="qk-subj"
                      type="text"
                      maxLength={80}
                      value={qSub}
                      onChange={(e) => setQSub(e.target.value)}
                      placeholder="Ex. Chimie"
                      className={inputClassName}
                    />
                  </div>
                  <div>
                    <label htmlFor="qk-date" className={labelClassName}>Date limite</label>
                    <input
                      id="qk-date"
                      type="date"
                      value={qDate}
                      onChange={(e) => setQDate(e.target.value)}
                      className={inputClassName}
                    />
                  </div>
                </div>
              )}

              {quickModal === 'event' && (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="qk-evdate" className={labelClassName}>Date</label>
                    <input
                      id="qk-evdate"
                      type="date"
                      value={qDate}
                      onChange={(e) => setQDate(e.target.value)}
                      className={inputClassName}
                    />
                  </div>
                  <div>
                    <label htmlFor="qk-start" className={labelClassName}>Début</label>
                    <input
                      id="qk-start"
                      type="time"
                      value={qStart}
                      onChange={(e) => setQStart(e.target.value)}
                      className={inputClassName}
                    />
                  </div>
                  <div>
                    <label htmlFor="qk-end" className={labelClassName}>Fin</label>
                    <input
                      id="qk-end"
                      type="time"
                      value={qEnd}
                      onChange={(e) => setQEnd(e.target.value)}
                      className={inputClassName}
                    />
                  </div>
                </div>
              )}

              {quickModal === 'note' && (
                <div>
                  <label htmlFor="qk-body" className={labelClassName}>Contenu</label>
                  <textarea
                    id="qk-body"
                    rows={4}
                    maxLength={5000}
                    value={qBody}
                    onChange={(e) => setQBody(e.target.value)}
                    placeholder="Écrivez votre note..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/20"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setQuickModal(null)} className={secondaryBtnClassName}>
                  Annuler
                </button>
                <button type="submit" className={primaryBtnClassName}>
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
