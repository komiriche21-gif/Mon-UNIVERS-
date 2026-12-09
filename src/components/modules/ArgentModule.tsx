/**
 * Module C : Mon Argent
 * Revenus / argent de poche, dépenses par catégorie, épargne, solde automatique,
 * historique filtrable et statistiques mensuelles.
 */

import { useMemo, useState } from 'react';
import { PiggyBank, Plus, Search, Trash2, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import type { CurrencyCode, FinanceEntry, FinanceType } from '../../types';
import { createSafeId, isValidDateStr, sanitizeText, validateNumber } from '../../utils/security';
import { formatCurrency, formatDateFr, getTodayIso } from '../../utils/storage';
import {
  EmptyState,
  inputClassName,
  labelClassName,
  PageHeader,
  primaryBtnClassName,
  SectionCard,
} from '../ui/CommonUI';

interface ArgentModuleProps {
  finances: FinanceEntry[];
  categories: string[];
  currency: CurrencyCode;
  onChange: (next: FinanceEntry[]) => void;
}

export function ArgentModule({ finances, categories, currency, onChange }: ArgentModuleProps) {
  const [type, setType] = useState<FinanceType>('depense');
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(categories[0] ?? 'Nourriture');
  const [date, setDate] = useState(getTodayIso());
  const [notes, setNotes] = useState('');
  const [filterType, setFilterType] = useState<'tous' | FinanceType>('tous');
  const [search, setSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const currentMonth = getTodayIso().slice(0, 7);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    let savings = 0;
    let monthExpense = 0;
    const byCategory = new Map<string, number>();

    for (const item of finances) {
      if (item.type === 'revenu') income += item.amount;
      if (item.type === 'depense') {
        expense += item.amount;
        if (item.date.startsWith(currentMonth)) {
          monthExpense += item.amount;
          byCategory.set(item.category, (byCategory.get(item.category) ?? 0) + item.amount);
        }
      }
      if (item.type === 'epargne') savings += item.amount;
    }

    const balance = income - expense - savings;
    const categoryBreakdown = Array.from(byCategory.entries()).sort((a, b) => b[1] - a[1]);
    return { income, expense, savings, balance, monthExpense, categoryBreakdown };
  }, [finances, currentMonth]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = sanitizeText(label, 120);
    const numAmount = validateNumber(amount, 0.01, 10000000, 0);
    if (!cleanLabel) return setErrorMsg('Indiquez un libellé pour cette opération.');
    if (numAmount <= 0) return setErrorMsg('Le montant doit être supérieur à 0.');
    if (!isValidDateStr(date)) return setErrorMsg('Date invalide.');

    setErrorMsg('');
    const nextItem: FinanceEntry = {
      id: createSafeId(),
      type,
      label: cleanLabel,
      amount: numAmount,
      category: type === 'revenu' ? 'Revenu' : type === 'epargne' ? 'Épargne' : category,
      date,
      notes: sanitizeText(notes, 300, true),
    };
    onChange([nextItem, ...finances]);
    setLabel('');
    setAmount('');
    setNotes('');
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return finances
      .filter((f) => {
        if (filterType !== 'tous' && f.type !== filterType) return false;
        if (q) {
          return (
            f.label.toLowerCase().includes(q) ||
            f.category.toLowerCase().includes(q) ||
            f.notes.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [finances, filterType, search]);

  return (
    <div className="space-y-6 animate-panel-in">
      <PageHeader
        title="Mon Argent"
        subtitle="Suivez votre argent de poche, vos revenus, vos dépenses par catégorie et votre épargne."
      />

      {/* 4 Cartes de synthèse financière */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0B1120] text-white rounded-2xl p-5 border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span>Solde disponible</span>
            <Wallet className="w-4 h-4 text-violet-400" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold">
            {formatCurrency(totals.balance, currency)}
          </p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total revenus</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900">
            {formatCurrency(totals.income, currency)}
          </p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total dépenses</span>
            <TrendingDown className="w-4 h-4 text-rose-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900">
            {formatCurrency(totals.expense, currency)}
          </p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Épargne accumulée</span>
            <PiggyBank className="w-4 h-4 text-violet-700" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900">
            {formatCurrency(totals.savings, currency)}
          </p>
        </div>
      </div>

      {/* Formulaire d'ajout */}
      <SectionCard title="Enregistrer un mouvement">
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <p role="alert" className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
              {errorMsg}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div>
              <label htmlFor="f-type" className={labelClassName}>Type</label>
              <select
                id="f-type"
                value={type}
                onChange={(e) => setType(e.target.value as FinanceType)}
                className={inputClassName}
              >
                <option value="depense">Dépense</option>
                <option value="revenu">Revenu / Argent de poche</option>
                <option value="epargne">Mise en épargne</option>
              </select>
            </div>
            <div className="lg:col-span-2">
              <label htmlFor="f-label" className={labelClassName}>Libellé</label>
              <input
                id="f-label"
                type="text"
                required
                maxLength={120}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Ex. Abonnement bus, Repas, Bourse..."
                className={inputClassName}
              />
            </div>
            <div>
              <label htmlFor="f-amount" className={labelClassName}>Montant ({currency})</label>
              <input
                id="f-amount"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className={inputClassName}
              />
            </div>
            <div>
              <label htmlFor="f-date" className={labelClassName}>Date</label>
              <input id="f-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={inputClassName} />
            </div>
            {type === 'depense' && (
              <div>
                <label htmlFor="f-cat" className={labelClassName}>Catégorie</label>
                <select id="f-cat" value={category} onChange={(e) => setCategory(e.target.value)} className={inputClassName}>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            )}
            <div className={type === 'depense' ? 'sm:col-span-1 lg:col-span-3' : 'sm:col-span-2 lg:col-span-4'}>
              <label htmlFor="f-notes" className={labelClassName}>Précision (optionnel)</label>
              <input
                id="f-notes"
                type="text"
                maxLength={300}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex. Paiement par carte"
                className={inputClassName}
              />
            </div>
            <div>
              <button type="submit" className={`${primaryBtnClassName} w-full`}>
                <Plus className="w-4 h-4" aria-hidden="true" /> Ajouter
              </button>
            </div>
          </div>
        </form>
      </SectionCard>

      {/* Statistiques mensuelles + Historique */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SectionCard
          title="Dépenses du mois par catégorie"
          subtitle={`Total du mois : ${formatCurrency(totals.monthExpense, currency)}`}
        >
          {totals.categoryBreakdown.length === 0 ? (
            <p className="text-sm text-slate-500">Aucune dépense enregistrée ce mois-ci.</p>
          ) : (
            <div className="space-y-3.5">
              {totals.categoryBreakdown.map(([cat, val]) => {
                const pct = totals.monthExpense > 0 ? Math.round((val / totals.monthExpense) * 100) : 0;
                return (
                  <div key={cat}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-slate-800">{cat}</span>
                      <span className="font-mono-tabular text-slate-600">
                        {formatCurrency(val, currency)} ({pct} %)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full bg-violet-700" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>

        <SectionCard
          className="lg:col-span-2"
          title="Historique des opérations"
          subtitle={`${filtered.length} opération(s)`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 w-fit">
              {(
                [
                  ['tous', 'Tout'],
                  ['revenu', 'Revenus'],
                  ['depense', 'Dépenses'],
                  ['epargne', 'Épargne'],
                ] as const
              ).map(([val, text]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setFilterType(val)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    filterType === val ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {text}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-56">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher..."
                aria-label="Rechercher dans l'historique financier"
                className={`${inputClassName} pl-9`}
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title="Aucune opération enregistrée"
              description="Commencez par saisir votre argent de poche, vos revenus ou vos premières dépenses."
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {filtered.map((item) => (
                <li key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{item.label}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {item.category} · <span className="font-mono-tabular">{formatDateFr(item.date)}</span>
                      {item.notes ? ` · ${item.notes}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`font-mono-tabular text-sm font-semibold ${
                        item.type === 'revenu'
                          ? 'text-emerald-700'
                          : item.type === 'epargne'
                          ? 'text-violet-700'
                          : 'text-slate-900'
                      }`}
                    >
                      {item.type === 'revenu' ? '+' : item.type === 'depense' ? '-' : ''}
                      {formatCurrency(item.amount, currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onChange(finances.filter((x) => x.id !== item.id))}
                      aria-label="Supprimer l'opération"
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
