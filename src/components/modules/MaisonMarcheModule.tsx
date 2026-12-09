/**
 * Modules D (Ma Maison) et E (Mon Marché).
 */

import { useMemo, useState } from 'react';
import { Check, Home, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import type { ChoreItem, CurrencyCode, MarketItem } from '../../types';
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

/* ============================================================================
   MODULE D : MA MAISON
   ============================================================================ */
interface MaisonModuleProps {
  chores: ChoreItem[];
  onChange: (next: ChoreItem[]) => void;
}

export function MaisonModule({ chores, onChange }: MaisonModuleProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ChoreItem['category']>('Ménage');
  const [frequency, setFrequency] = useState<ChoreItem['frequency']>('ponctuel');
  const [dueDate, setDueDate] = useState(getTodayIso());
  const [filterStatus, setFilterStatus] = useState<'a_faire' | 'historique'>('a_faire');
  const [errorMsg, setErrorMsg] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeText(title, 100);
    if (!clean) return setErrorMsg('Indiquez la tâche à réaliser.');
    if (!isValidDateStr(dueDate)) return setErrorMsg('Date invalide.');
    setErrorMsg('');
    onChange([
      ...chores,
      {
        id: createSafeId(),
        title: clean,
        category,
        frequency,
        dueDate,
        completed: false,
      },
    ]);
    setTitle('');
  };

  const toggleChore = (id: string) => {
    const today = getTodayIso();
    onChange(
      chores.map((c) =>
        c.id === id
          ? { ...c, completed: !c.completed, completedAt: !c.completed ? today : undefined }
          : c
      )
    );
  };

  const displayed = useMemo(
    () =>
      chores
        .filter((c) => (filterStatus === 'a_faire' ? !c.completed : c.completed))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [chores, filterStatus]
  );

  return (
    <div className="space-y-6 animate-panel-in">
      <PageHeader
        title="Ma Maison"
        subtitle="Organisez le ménage, la vaisselle, la lessive, le rangement et consultez votre suivi."
      />

      <SectionCard title="Ajouter une tâche domestique">
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div className="lg:col-span-2">
            <label htmlFor="m-title" className={labelClassName}>Tâche</label>
            <input
              id="m-title"
              type="text"
              required
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex. Faire la lessive, Nettoyer la cuisine..."
              className={inputClassName}
            />
          </div>
          <div>
            <label htmlFor="m-cat" className={labelClassName}>Catégorie</label>
            <select
              id="m-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as ChoreItem['category'])}
              className={inputClassName}
            >
              <option value="Ménage">Ménage</option>
              <option value="Vaisselle">Vaisselle</option>
              <option value="Lessive">Lessive</option>
              <option value="Rangement">Rangement</option>
              <option value="Autre">Autre</option>
            </select>
          </div>
          <div>
            <label htmlFor="m-freq" className={labelClassName}>Fréquence</label>
            <select
              id="m-freq"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as ChoreItem['frequency'])}
              className={inputClassName}
            >
              <option value="ponctuel">Ponctuelle</option>
              <option value="quotidien">Quotidienne</option>
              <option value="hebdomadaire">Hebdomadaire</option>
            </select>
          </div>
          <div>
            <label htmlFor="m-date" className={labelClassName}>Date prévue</label>
            <input id="m-date" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClassName} />
          </div>
          <div className="sm:col-span-2 lg:col-span-5 flex items-center justify-between gap-3">
            {errorMsg ? <p className="text-sm text-rose-700">{errorMsg}</p> : <span />}
            <button type="submit" className={primaryBtnClassName}>
              <Plus className="w-4 h-4" aria-hidden="true" /> Ajouter la tâche
            </button>
          </div>
        </form>
      </SectionCard>

      <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
        <button
          type="button"
          onClick={() => setFilterStatus('a_faire')}
          className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
            filterStatus === 'a_faire' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          À faire ({chores.filter((c) => !c.completed).length})
        </button>
        <button
          type="button"
          onClick={() => setFilterStatus('historique')}
          className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
            filterStatus === 'historique' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          Historique accompli ({chores.filter((c) => c.completed).length})
        </button>
      </div>

      {displayed.length === 0 ? (
        <EmptyState
          icon={Home}
          title={filterStatus === 'a_faire' ? 'Aucune tâche en attente' : 'Historique vide'}
          description="Ajoutez vos tâches domestiques pour garder votre logement ordonné sans charge mentale."
        />
      ) : (
        <SectionCard title={filterStatus === 'a_faire' ? 'Tâches planifiées' : 'Tâches effectuées'}>
          <ul className="divide-y divide-slate-100">
            {displayed.map((chore) => (
              <li key={chore.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleChore(chore.id)}
                    aria-label={chore.completed ? 'Réactiver' : 'Terminer'}
                    className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${
                      chore.completed
                        ? 'bg-violet-700 border-violet-700 text-white'
                        : 'border-slate-300 bg-white hover:border-violet-600'
                    }`}
                  >
                    {chore.completed && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <div className="min-w-0">
                    <p className={`text-sm font-medium ${chore.completed ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                      {chore.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {chore.category} · {chore.frequency} · {formatDateFr(chore.dueDate)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onChange(chores.filter((x) => x.id !== chore.id))}
                  aria-label="Supprimer"
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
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
   MODULE E : MON MARCHÉ
   ============================================================================ */
interface MarcheModuleProps {
  items: MarketItem[];
  budget: number;
  currency: CurrencyCode;
  onChange: (next: MarketItem[]) => void;
  onBudgetChange: (nextBudget: number) => void;
}

export function MarcheModule({
  items,
  budget,
  currency,
  onChange,
  onBudgetChange,
}: MarcheModuleProps) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [price, setPrice] = useState('');
  const [tab, setTab] = useState<'liste' | 'historique'>('liste');
  const [errorMsg, setErrorMsg] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeText(name, 100);
    if (!clean) return setErrorMsg('Indiquez le nom du produit.');
    setErrorMsg('');
    onChange([
      ...items,
      {
        id: createSafeId(),
        name: clean,
        quantity: sanitizeText(quantity, 30) || '1',
        estimatedPrice: validateNumber(price, 0, 100000, 0),
        bought: false,
      },
    ]);
    setName('');
    setQuantity('1');
    setPrice('');
  };

  const toggleBought = (id: string) => {
    const today = getTodayIso();
    onChange(
      items.map((it) =>
        it.id === id ? { ...it, bought: !it.bought, boughtAt: !it.bought ? today : undefined } : it
      )
    );
  };

  const pendingItems = items.filter((i) => !i.bought);
  const boughtItems = items.filter((i) => i.bought);
  const totalPending = pendingItems.reduce((acc, i) => acc + i.estimatedPrice, 0);
  const totalBought = boughtItems.reduce((acc, i) => acc + i.estimatedPrice, 0);
  const overBudget = budget > 0 && totalPending > budget;

  return (
    <div className="space-y-6 animate-panel-in">
      <PageHeader
        title="Mon Marché"
        subtitle="Liste de courses, quantités, estimation des prix, budget et historique des achats."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Total estimé à acheter</p>
          <p className={`mt-1 font-mono-tabular text-2xl font-bold ${overBudget ? 'text-rose-700' : 'text-slate-900'}`}>
            {formatCurrency(totalPending, currency)}
          </p>
          {overBudget && <p className="text-xs text-rose-700 mt-1">Dépasse le budget fixé</p>}
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5">
          <label htmlFor="mk-budget" className="block text-xs text-slate-500">
            Budget courses ({currency})
          </label>
          <input
            id="mk-budget"
            type="number"
            min="0"
            step="5"
            value={budget}
            onChange={(e) => onBudgetChange(validateNumber(e.target.value, 0, 1000000, 0))}
            className="mt-1 w-full font-mono-tabular text-xl font-bold text-slate-900 border-b border-slate-200 focus:border-violet-600 focus:outline-none py-0.5"
          />
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Produits achetés (historique)</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-slate-900">
            {formatCurrency(totalBought, currency)}
          </p>
        </div>
      </div>

      <SectionCard title="Ajouter un produit à la liste">
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div className="sm:col-span-2">
            <label htmlFor="mk-name" className={labelClassName}>Produit</label>
            <input
              id="mk-name"
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex. Riz, Lait, Cahiers..."
              className={inputClassName}
            />
          </div>
          <div>
            <label htmlFor="mk-qty" className={labelClassName}>Quantité</label>
            <input id="mk-qty" type="text" maxLength={30} value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="Ex. 2 kg" className={inputClassName} />
          </div>
          <div>
            <label htmlFor="mk-price" className={labelClassName}>Prix estimé ({currency})</label>
            <input id="mk-price" type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0.00" className={inputClassName} />
          </div>
          <div className="sm:col-span-4 flex items-center justify-between gap-3">
            {errorMsg ? <p className="text-sm text-rose-700">{errorMsg}</p> : <span />}
            <button type="submit" className={primaryBtnClassName}>
              <Plus className="w-4 h-4" aria-hidden="true" /> Ajouter à la liste
            </button>
          </div>
        </form>
      </SectionCard>

      <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
        <button
          type="button"
          onClick={() => setTab('liste')}
          className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
            tab === 'liste' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          À acheter ({pendingItems.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('historique')}
          className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
            tab === 'historique' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          Produits achetés ({boughtItems.length})
        </button>
      </div>

      {(tab === 'liste' ? pendingItems : boughtItems).length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title={tab === 'liste' ? 'Votre liste de courses est vide' : 'Aucun achat archivé'}
          description="Ajoutez vos articles avec leur quantité et prix estimé pour maîtriser votre budget."
        />
      ) : (
        <SectionCard title={tab === 'liste' ? 'Panier à acheter' : 'Historique des achats'}>
          <ul className="divide-y divide-slate-100">
            {(tab === 'liste' ? pendingItems : boughtItems).map((item) => (
              <li key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleBought(item.id)}
                    aria-label={item.bought ? 'Remettre dans la liste' : 'Marquer comme acheté'}
                    className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${
                      item.bought
                        ? 'bg-violet-700 border-violet-700 text-white'
                        : 'border-slate-300 bg-white hover:border-violet-600'
                    }`}
                  >
                    {item.bought && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <div className="min-w-0">
                    <p className={`text-sm font-medium ${item.bought ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      Quantité : {item.quantity}
                      {item.boughtAt ? ` · Acheté le ${formatDateFr(item.boughtAt)}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono-tabular text-sm font-medium text-slate-800">
                    {formatCurrency(item.estimatedPrice, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onChange(items.filter((x) => x.id !== item.id))}
                    aria-label="Supprimer le produit"
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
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
