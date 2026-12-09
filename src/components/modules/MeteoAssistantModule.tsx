/**
 * Modules L (Ma Météo via Open-Meteo sans clé API) et M (Mon Assistant local à règles simples).
 */

import { useMemo, useState } from 'react';
import { Cloud, CloudRain, CloudSun, Compass, RefreshCw, Search, Sun, WifiOff } from 'lucide-react';
import type { AppState, ModuleId, WeatherCache } from '../../types';
import { computeDailySummary, generateLocalRecommendations } from '../../utils/assistant';
import { sanitizeText } from '../../utils/security';
import { formatCurrency, formatDateFr, formatDuration } from '../../utils/storage';
import {
  EmptyState,
  inputClassName,
  PageHeader,
  primaryBtnClassName,
  SectionCard,
} from '../ui/CommonUI';

/* ============================================================================
   MODULE L : MA MÉTÉO (Open-Meteo HTTPS sans clé API)
   ============================================================================ */
interface MeteoModuleProps {
  weatherCache: WeatherCache | null;
  savedCity: string;
  onUpdateWeather: (cache: WeatherCache, cityName: string) => void;
}

function getWeatherDescription(code: number): { label: string; kind: 'sun' | 'cloud' | 'rain' } {
  if (code === 0) return { label: 'Ciel dégagé', kind: 'sun' };
  if (code <= 3) return { label: 'Partiellement nuageux', kind: 'cloud' };
  if (code <= 48) return { label: 'Brouillard ou nuages bas', kind: 'cloud' };
  if (code <= 67) return { label: 'Pluie', kind: 'rain' };
  if (code <= 77) return { label: 'Neige', kind: 'cloud' };
  if (code <= 82) return { label: 'Averses', kind: 'rain' };
  return { label: 'Orage ou temps perturbé', kind: 'rain' };
}

export function MeteoModule({ weatherCache, savedCity, onUpdateWeather }: MeteoModuleProps) {
  const [cityInput, setCityInput] = useState(savedCity);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchCityWeather = async (rawCity: string) => {
    const cleanCity = sanitizeText(rawCity, 60);
    if (!cleanCity) {
      setErrorMsg('Saisissez le nom d’une ville pour consulter la météo.');
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setErrorMsg('Vous semblez hors ligne. Connexion Internet requise pour actualiser la météo.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        cleanCity
      )}&count=1&language=fr&format=json`;
      const geoRes = await fetch(geoUrl);
      if (!geoRes.ok) throw new Error('network');
      const geoJson = (await geoRes.json()) as {
        results?: Array<{ name: string; country?: string; latitude: number; longitude: number }>;
      };

      const place = geoJson.results?.[0];
      if (!place) {
        setErrorMsg(`Ville « ${cleanCity} » introuvable. Vérifiez l’orthographe.`);
        setLoading(false);
        return;
      }

      const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`;
      const weatherRes = await fetch(forecastUrl);
      if (!weatherRes.ok) throw new Error('network');
      const wJson = (await weatherRes.json()) as {
        current: {
          temperature_2m: number;
          apparent_temperature: number;
          weather_code: number;
          wind_speed_10m: number;
        };
        daily: {
          time: string[];
          temperature_2m_max: number[];
          temperature_2m_min: number[];
          weather_code: number[];
        };
      };

      const cache: WeatherCache = {
        city: place.name,
        country: place.country ?? '',
        latitude: place.latitude,
        longitude: place.longitude,
        currentTemp: Math.round(wJson.current.temperature_2m),
        apparentTemp: Math.round(wJson.current.apparent_temperature),
        windSpeed: Math.round(wJson.current.wind_speed_10m),
        weatherCode: wJson.current.weather_code,
        fetchedAt: new Date().toISOString(),
        daily: wJson.daily.time.map((date, idx) => ({
          date,
          tempMax: Math.round(wJson.daily.temperature_2m_max[idx]),
          tempMin: Math.round(wJson.daily.temperature_2m_min[idx]),
          weatherCode: wJson.daily.weather_code[idx],
        })),
      };

      onUpdateWeather(cache, place.name);
    } catch {
      setErrorMsg(
        'Impossible de joindre le service Open-Meteo pour le moment (hors ligne ou réseau bloqué).'
      );
    } finally {
      setLoading(false);
    }
  };

  const renderIcon = (kind: 'sun' | 'cloud' | 'rain') => {
    if (kind === 'sun') return <Sun className="w-6 h-6 text-amber-500" aria-hidden="true" />;
    if (kind === 'rain') return <CloudRain className="w-6 h-6 text-violet-600" aria-hidden="true" />;
    return <Cloud className="w-6 h-6 text-slate-500" aria-hidden="true" />;
  };

  return (
    <div className="space-y-6 animate-panel-in">
      <PageHeader
        title="Ma Météo"
        subtitle="Prévisions locales via Open-Meteo (sans clé API). Dernier relevé conservé hors ligne."
      />

      <SectionCard title="Rechercher votre ville">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void fetchCityWeather(cityInput);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              maxLength={60}
              value={cityInput}
              onChange={(e) => setCityInput(e.target.value)}
              placeholder="Ex. Paris, Lyon, Abidjan, Dakar, Montréal..."
              aria-label="Nom de la ville"
              className={`${inputClassName} pl-10`}
            />
          </div>
          <button type="submit" disabled={loading} className={primaryBtnClassName}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            {loading ? 'Chargement...' : 'Actualiser la météo'}
          </button>
        </form>

        {errorMsg && (
          <div role="alert" className="mt-4 flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900">
            <WifiOff className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}
      </SectionCard>

      {!weatherCache ? (
        <EmptyState
          icon={CloudSun}
          title="Aucune ville configurée"
          description="Saisissez le nom de votre ville ci-dessus pour obtenir les prévisions météo sur 5 jours."
        />
      ) : (
        <div className="space-y-6">
          <section className="rounded-2xl bg-[#0B1120] text-white p-6 sm:p-8 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-violet-300 font-medium">
                {weatherCache.city}
                {weatherCache.country ? `, ${weatherCache.country}` : ''}
              </p>
              <p className="mt-1 font-mono-tabular text-5xl font-bold">{weatherCache.currentTemp}°C</p>
              <p className="mt-1 text-sm text-slate-300">
                {getWeatherDescription(weatherCache.weatherCode).label} · Ressenti{' '}
                <span className="font-mono-tabular">{weatherCache.apparentTemp}°C</span> · Vent{' '}
                <span className="font-mono-tabular">{weatherCache.windSpeed} km/h</span>
              </p>
            </div>
            <div className="text-xs text-slate-400">
              Dernière mise à jour :{' '}
              <span className="font-mono-tabular">
                {new Date(weatherCache.fetchedAt).toLocaleString('fr-FR', {
                  day: '2-digit',
                  month: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          </section>

          <SectionCard title="Prévisions sur 5 jours">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {weatherCache.daily.map((day) => {
                const desc = getWeatherDescription(day.weatherCode);
                return (
                  <div key={day.date} className="rounded-xl border border-slate-200 p-4 flex flex-col items-center text-center">
                    <p className="text-xs font-medium text-slate-700 capitalize">{formatDateFr(day.date)}</p>
                    <div className="my-3">{renderIcon(desc.kind)}</div>
                    <p className="text-xs text-slate-500 mb-2">{desc.label}</p>
                    <p className="font-mono-tabular text-sm font-semibold text-slate-900">
                      {day.tempMax}° <span className="text-slate-400 font-normal">/ {day.tempMin}°</span>
                    </p>
                  </div>
                );
              })}
            </div>
          </SectionCard>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   MODULE M : MON ASSISTANT (Règles locales simples, sans IA externe)
   ============================================================================ */
interface AssistantModuleProps {
  state: AppState;
  onNavigate: (module: ModuleId) => void;
}

export function AssistantModule({ state, onNavigate }: AssistantModuleProps) {
  const recommendations = useMemo(() => generateLocalRecommendations(state), [state]);
  const summary = useMemo(() => computeDailySummary(state), [state]);
  const { currency } = state.settings;

  return (
    <div className="space-y-6 animate-panel-in">
      <PageHeader
        title="Mon Assistant"
        subtitle="Suggestions calculées localement à partir de règles simples (aucune IA externe, 100 % privé)."
      />

      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex items-start gap-3 text-xs text-slate-600">
        <Compass className="w-4 h-4 text-violet-700 mt-0.5 shrink-0" aria-hidden="true" />
        <p>
          <strong>Transparence :</strong> Cet assistant fonctionne entièrement sur votre appareil grâce à des
          règles mathématiques et logiques simples (calcul de solde, détection d’échéances proches, bilan
          d’étude). Aucune donnée n’est envoyée à une intelligence artificielle.
        </p>
      </div>

      {/* Résumé chiffré du jour */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Activités prévues aujourd’hui</p>
          <p className="mt-1 font-mono-tabular text-xl font-bold text-slate-900">
            {summary.todayCoursesCount + summary.todayEventsCount + summary.todayAppointmentsCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Devoirs urgents / en retard</p>
          <p className="mt-1 font-mono-tabular text-xl font-bold text-slate-900">
            {summary.urgentHomeworkCount + summary.overdueHomeworkCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Solde actuel</p>
          <p className="mt-1 font-mono-tabular text-xl font-bold text-slate-900">
            {formatCurrency(summary.balance, currency)}
          </p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Temps travaillé ce jour</p>
          <p className="mt-1 font-mono-tabular text-xl font-bold text-slate-900">
            {formatDuration(summary.studyMinutesToday)}
          </p>
        </div>
      </div>

      <SectionCard title="Recommandations du jour" subtitle={`${recommendations.length} analyse(s) générée(s)`}>
        <ul className="divide-y divide-slate-100">
          {recommendations.map((rec) => (
            <li key={rec.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-violet-700">
                  {rec.level === 'prioritaire'
                    ? 'À traiter en priorité'
                    : rec.level === 'positif'
                    ? 'Point positif'
                    : 'Information planning'}
                </p>
                <h3 className="text-sm font-semibold text-slate-900">{rec.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{rec.message}</p>
              </div>
              {rec.targetModule && rec.actionLabel && (
                <button
                  type="button"
                  onClick={() => onNavigate(rec.targetModule!)}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {rec.actionLabel}
                </button>
              )}
            </li>
          ))}
        </ul>
      </SectionCard>
    </div>
  );
}
