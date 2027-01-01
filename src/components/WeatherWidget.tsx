import {
  ChevronDown,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
  Sun,
  Thermometer,
  Wind,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { fetchMarketRates, fetchWeatherForecast, searchWeatherCities } from '../api/client';
import type { TranslationDict } from '../i18n/translations';
import type {
  Language,
  MarketRatesData,
  TickerItemId,
  TickerSettings,
  WeatherCityResult,
  WeatherForecastData,
} from '../types';
import {
  SHORT_TICKER_LABEL,
  TICKER_LABELS,
  TICKER_SETTINGS_EVENT,
  formatTickerItemValue,
  loadTickerSettings,
} from '../utils/tickerSettings';
import { TickerItemIcon } from './RatesSettingsModal';

interface SavedWeatherLocation {
  lat: number;
  lon: number;
  city: string;
  country?: string;
}

const WEATHER_LOC_STORAGE_KEY = 'tajchat_weather_loc_v1';
const WEATHER_LOC_EVENT = 'tajchat:weather-location-changed';
const MARKET_RATES_CACHE_KEY = 'tajchat_market_rates_cache_v1';

function loadCachedMarketRates(): MarketRatesData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(MARKET_RATES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MarketRatesData;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.fx !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveCachedMarketRates(data: MarketRatesData): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(MARKET_RATES_CACHE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

const QUICK_CITIES: Array<{
  lat: number;
  lon: number;
  city: Record<Language, string>;
  country: Record<Language, string>;
}> = [
  {
    lat: 38.5598,
    lon: 68.787,
    city: { ru: 'Душанбе', tj: 'Душанбе', en: 'Dushanbe', zh: '杜尚别' },
    country: { ru: 'Таджикистан', tj: 'Тоҷикистон', en: 'Tajikistan', zh: '塔吉克斯坦' },
  },
  {
    lat: 40.2826,
    lon: 69.6222,
    city: { ru: 'Худжанд', tj: 'Хуҷанд', en: 'Khujand', zh: '苦盏' },
    country: { ru: 'Таджикистан', tj: 'Тоҷикистон', en: 'Tajikistan', zh: '塔吉克斯坦' },
  },
  {
    lat: 37.8364,
    lon: 68.7803,
    city: { ru: 'Бохтар', tj: 'Бохтар', en: 'Bokhtar', zh: '博赫塔尔' },
    country: { ru: 'Таджикистан', tj: 'Тоҷикистон', en: 'Tajikistan', zh: '塔吉克斯坦' },
  },
  {
    lat: 37.9146,
    lon: 69.7845,
    city: { ru: 'Куляб', tj: 'Кӯлоб', en: 'Kulob', zh: '库洛布' },
    country: { ru: 'Таджикистан', tj: 'Тоҷикистон', en: 'Tajikistan', zh: '塔吉克斯坦' },
  },
  {
    lat: 37.4897,
    lon: 71.553,
    city: { ru: 'Хорог', tj: 'Хоруғ', en: 'Khorugh', zh: '霍罗格' },
    country: { ru: 'Таджикистан', tj: 'Тоҷикистон', en: 'Tajikistan', zh: '塔吉克斯坦' },
  },
  {
    lat: 55.7558,
    lon: 37.6173,
    city: { ru: 'Москва', tj: 'Маскав', en: 'Moscow', zh: '莫斯科' },
    country: { ru: 'Россия', tj: 'Русия', en: 'Russia', zh: '俄罗斯' },
  },
  {
    lat: 59.9343,
    lon: 30.3351,
    city: { ru: 'Санкт-Петербург', tj: 'Санкт-Петербург', en: 'Saint Petersburg', zh: '圣彼得堡' },
    country: { ru: 'Россия', tj: 'Русия', en: 'Russia', zh: '俄罗斯' },
  },
  {
    lat: 41.2995,
    lon: 69.2401,
    city: { ru: 'Ташкент', tj: 'Тошканд', en: 'Tashkent', zh: '塔什干' },
    country: { ru: 'Узбекистан', tj: 'Ӯзбекистон', en: 'Uzbekistan', zh: '乌兹别克斯坦' },
  },
  {
    lat: 43.222,
    lon: 76.8512,
    city: { ru: 'Алматы', tj: 'Алмато', en: 'Almaty', zh: '阿拉木图' },
    country: { ru: 'Казахстан', tj: 'Қазоқистон', en: 'Kazakhstan', zh: '哈萨克斯坦' },
  },
  {
    lat: 42.8746,
    lon: 74.5698,
    city: { ru: 'Бишкек', tj: 'Бишкек', en: 'Bishkek', zh: '比什凯克' },
    country: { ru: 'Кыргызстан', tj: 'Қирғизистон', en: 'Kyrgyzstan', zh: '吉尔吉斯斯坦' },
  },
];

function loadSavedLocation(): SavedWeatherLocation | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(WEATHER_LOC_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedWeatherLocation;
    if (
      typeof parsed?.lat === 'number' &&
      typeof parsed?.lon === 'number' &&
      typeof parsed?.city === 'string' &&
      parsed.city.trim()
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function saveLocation(loc: SavedWeatherLocation): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(WEATHER_LOC_STORAGE_KEY, JSON.stringify(loc));
    window.dispatchEvent(new CustomEvent(WEATHER_LOC_EVENT, { detail: loc }));
  } catch {
    // ignore storage errors
  }
}

function WeatherConditionIcon({
  code,
  className = 'w-4 h-4',
}: {
  code: number;
  className?: string;
}) {
  if (code === 0) {
    return <Sun className={`${className} text-amber-500 dark:text-amber-400`} />;
  }
  if (code >= 1 && code <= 2) {
    return <CloudSun className={`${className} text-amber-500 dark:text-amber-300`} />;
  }
  if (code === 3) {
    return <Cloud className={`${className} text-slate-500 dark:text-slate-300`} />;
  }
  if (code === 45 || code === 48) {
    return <CloudFog className={`${className} text-slate-400 dark:text-slate-300`} />;
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return <CloudRain className={`${className} text-sky-500 dark:text-sky-400`} />;
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return <CloudSnow className={`${className} text-cyan-500 dark:text-cyan-300`} />;
  }
  if (code >= 95) {
    return <CloudLightning className={`${className} text-indigo-500 dark:text-indigo-400`} />;
  }
  return <CloudSun className={`${className} text-[var(--tc-accent-cyan)]`} />;
}

function formatDayName(dateStr: string, index: number, lang: Language, t: TranslationDict): string {
  if (index === 0) return t.weatherTodayLabel;
  if (index === 1) return t.weatherTomorrowLabel;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return dateStr;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  const locale =
    lang === 'ru'
      ? 'ru-RU'
      : lang === 'tj'
        ? 'tg-TJ'
        : lang === 'zh'
          ? 'zh-CN'
          : 'en-US';
  try {
    return new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(date);
  } catch {
    return dateStr;
  }
}

interface WeatherBarProps {
  lang: Language;
  t: TranslationDict;
  compactPill?: boolean;
  onOpenRatesSettings?: () => void;
}

export function WeatherBar({ lang, t, compactPill = false, onOpenRatesSettings }: WeatherBarProps) {
  const [weather, setWeather] = useState<WeatherForecastData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [savedLoc, setSavedLoc] = useState<SavedWeatherLocation | null>(loadSavedLocation);

  const [tickerSettings, setTickerSettings] = useState<TickerSettings>(loadTickerSettings);
  const [rates, setRates] = useState<MarketRatesData | null>(loadCachedMarketRates);
  const [ratesFailed, setRatesFailed] = useState(false);
  const [rateIndex, setRateIndex] = useState(0);

  const [cityQuery, setCityQuery] = useState('');
  const [searchResults, setSearchResults] = useState<WeatherCityResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchAttempted, setSearchAttempted] = useState(false);
  const [geoMessage, setGeoMessage] = useState('');
  const [geoLoading, setGeoLoading] = useState(false);

  useEffect(() => {
    const onLocSync = (e: Event) => {
      const detail = (e as CustomEvent<SavedWeatherLocation>).detail;
      if (detail?.city) {
        setSavedLoc(detail);
      }
    };
    const onTickerSync = (e: Event) => {
      const detail = (e as CustomEvent<TickerSettings>).detail;
      if (detail?.enabledItems) {
        setTickerSettings(detail);
        setRateIndex(0);
      }
    };
    window.addEventListener(WEATHER_LOC_EVENT, onLocSync);
    window.addEventListener(TICKER_SETTINGS_EVENT, onTickerSync);
    return () => {
      window.removeEventListener(WEATHER_LOC_EVENT, onLocSync);
      window.removeEventListener(TICKER_SETTINGS_EVENT, onTickerSync);
    };
  }, []);

  const enabledRates = useMemo(
    () =>
      tickerSettings.enabledItems.filter(
        (id): id is Exclude<TickerItemId, 'weather'> => id !== 'weather',
      ),
    [tickerSettings.enabledItems],
  );
  const showWeatherSlot = tickerSettings.enabledItems.includes('weather');

  const hasEnabledRates = enabledRates.length > 0;

  useEffect(() => {
    if (compactPill || !hasEnabledRates) return;
    let active = true;
    let retryTimer: number | undefined;
    let attempts = 0;

    const pull = async () => {
      try {
        const res = await fetchMarketRates();
        if (!active) return;
        const hasFx = Boolean(res?.rates?.fx && Object.keys(res.rates.fx).length > 0);
        if (res?.rates && (hasFx || res.rates.goldUsdOz || res.rates.btcUsd)) {
          setRates(res.rates);
          saveCachedMarketRates(res.rates);
          setRatesFailed(false);
          attempts = 0;
          return;
        }
        throw new Error('EMPTY_RATES');
      } catch {
        if (!active) return;
        attempts += 1;
        if (attempts <= 3) {
          retryTimer = window.setTimeout(() => void pull(), attempts * 8000);
        } else {
          setRatesFailed(true);
        }
      }
    };

    void pull();
    const timer = window.setInterval(() => void pull(), 5 * 60 * 1000);
    return () => {
      active = false;
      if (retryTimer !== undefined) window.clearTimeout(retryTimer);
      window.clearInterval(timer);
    };
  }, [compactPill, hasEnabledRates]);

  useEffect(() => {
    if (compactPill || enabledRates.length <= 1) return;
    const intervalMs = Math.max(2, tickerSettings.rotationIntervalSec || 5) * 1000;
    const timer = window.setInterval(() => {
      setRateIndex((prev) => (prev + 1) % enabledRates.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [compactPill, enabledRates.length, tickerSettings.rotationIntervalSec]);

  const activeRateId =
    enabledRates.length > 0 ? enabledRates[rateIndex % enabledRates.length] : null;
  const activeRateValue = activeRateId
    ? formatTickerItemValue(
        activeRateId,
        rates,
        tickerSettings.baseCurrency,
        tickerSettings.goldUnit,
        lang,
      )
    : null;

  const loadWeather = useCallback(
    async (loc?: SavedWeatherLocation | null) => {
      setLoading(true);
      setError(false);
      try {
        const res = await fetchWeatherForecast({
          lat: loc?.lat,
          lon: loc?.lon,
          city: loc?.city,
          lang,
        });
        setWeather(res.weather);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    },
    [lang],
  );

  useEffect(() => {
    void loadWeather(savedLoc);
    const timer = window.setInterval(() => {
      void loadWeather(savedLoc);
    }, 15 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [loadWeather, savedLoc]);

  function handleSelectCity(loc: SavedWeatherLocation) {
    saveLocation(loc);
    setSavedLoc(loc);
    setGeoMessage('');
    setSearchResults([]);
    setCityQuery('');
    setSearchAttempted(false);
  }

  async function handleCitySearch(e: FormEvent) {
    e.preventDefault();
    const q = cityQuery.trim();
    if (q.length < 2) return;
    setSearching(true);
    setSearchAttempted(true);
    setGeoMessage('');
    try {
      const res = await searchWeatherCities(q, lang);
      setSearchResults(res.results || []);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  }

  function handleUseMyLocation() {
    setGeoMessage('');
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoMessage(t.weatherGeoDenied);
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const lat = Number(pos.coords.latitude.toFixed(4));
          const lon = Number(pos.coords.longitude.toFixed(4));
          const res = await fetchWeatherForecast({ lat, lon, lang });
          setWeather(res.weather);
          const nextLoc: SavedWeatherLocation = {
            lat,
            lon,
            city: res.weather.city,
          };
          saveLocation(nextLoc);
          setSavedLoc(nextLoc);
        } catch {
          setGeoMessage(t.weatherError);
        } finally {
          setGeoLoading(false);
        }
      },
      () => {
        setGeoLoading(false);
        setGeoMessage(t.weatherGeoDenied);
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 },
    );
  }

  const todayForecast = weather?.daily?.[0];
  const tempDisplay = weather
    ? weather.temperature > 0
      ? `+${weather.temperature}°C`
      : `${weather.temperature}°C`
    : '';

  return (
    <>
      {compactPill ? (
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="min-h-[34px] px-2.5 rounded-xl bg-[var(--tc-surface)] border border-[var(--tc-border)] hover:border-[var(--tc-accent-cyan)] flex items-center gap-1.5 text-[11px] transition-colors cursor-pointer tc-press max-w-[175px] shrink-0"
          aria-label={t.weatherForecastTitle}
          title={t.weatherForecastTitle}
        >
          {weather ? (
            <>
              <WeatherConditionIcon code={weather.weatherCode} className="w-3.5 h-3.5 shrink-0" />
              <span className="font-bold font-mono-tabular text-[var(--tc-text)] shrink-0">
                {tempDisplay}
              </span>
              <span className="text-[var(--tc-text-subtle)] shrink-0">·</span>
              <span className="text-[var(--tc-text-muted)] font-medium truncate">
                {weather.city}
              </span>
              <ChevronDown className="w-3 h-3 text-[var(--tc-accent-cyan)] shrink-0" />
            </>
          ) : (
            <>
              <CloudSun className="w-3.5 h-3.5 text-[var(--tc-accent-cyan)] shrink-0" />
              <span className="text-[var(--tc-text-muted)] truncate">
                {loading ? '...' : t.weatherPickCityLabel}
              </span>
              <ChevronDown className="w-3 h-3 text-[var(--tc-accent-cyan)] shrink-0" />
            </>
          )}
        </button>
      ) : (
        <div className="w-full h-7 shrink-0 px-2 border-b border-[var(--tc-border)] bg-[var(--tc-input)]/80 flex items-center justify-between gap-2">
          {/* Weather Slot */}
          {showWeatherSlot && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className={`flex items-center gap-1 min-w-0 ${
                activeRateId ? 'flex-1 max-w-[54%]' : 'w-full justify-between'
              } h-full text-left hover:opacity-85 transition-opacity cursor-pointer`}
              aria-label={t.weatherForecastTitle}
            >
              {weather ? (
                <>
                  <div className="flex items-center gap-1 min-w-0">
                    <WeatherConditionIcon code={weather.weatherCode} className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-[11px] font-bold font-mono-tabular text-[var(--tc-text)] shrink-0">
                      {tempDisplay}
                    </span>
                    {!activeRateId && todayForecast && (
                      <span className="text-[10px] font-mono-tabular text-[var(--tc-text-subtle)] shrink-0">
                        ({todayForecast.tempMin}°/{todayForecast.tempMax}°)
                      </span>
                    )}
                    <span className="text-[10px] text-[var(--tc-text-subtle)] shrink-0">·</span>
                    <span className="text-[10.5px] font-medium text-[var(--tc-text)] truncate inline-flex items-center gap-0.5">
                      <span className="truncate">{weather.city}</span>
                      <ChevronDown className="w-2.5 h-2.5 text-[var(--tc-accent-cyan)] shrink-0" />
                    </span>
                  </div>
                  {!activeRateId && (
                    <span className="text-[10px] font-semibold text-[var(--tc-accent-cyan)] shrink-0">
                      {t.weatherUpdatedNow}
                    </span>
                  )}
                </>
              ) : loading ? (
                <div className="flex items-center gap-1 text-[10.5px] text-[var(--tc-text-muted)] truncate">
                  <CloudSun className="w-3.5 h-3.5 text-[var(--tc-accent-cyan)] shrink-0" />
                  <span className="truncate">{t.weatherLoading}</span>
                </div>
              ) : (
                <div className="flex items-center gap-1 text-[10.5px] text-[var(--tc-text-muted)] truncate">
                  <MapPin className="w-3 h-3 text-[var(--tc-accent-cyan)] shrink-0" />
                  <span className="truncate">{error ? t.weatherError : t.weatherPickCityLabel}</span>
                </div>
              )}
            </button>
          )}

          {/* Divider when both slots visible */}
          {showWeatherSlot && activeRateId && (
            <span className="w-px h-3.5 bg-[var(--tc-border-strong)] shrink-0" />
          )}

          {/* Rotating FX / Gold / Crypto Slot */}
          {activeRateId && (
            <button
              type="button"
              onClick={() => onOpenRatesSettings?.()}
              className={`h-full flex items-center gap-1.5 min-w-0 hover:opacity-85 transition-opacity cursor-pointer ${
                showWeatherSlot ? 'justify-end shrink-0 max-w-[48%]' : 'w-full justify-between'
              }`}
              aria-label={TICKER_LABELS[lang].menuTitle}
              title={TICKER_LABELS[lang].menuTitle}
            >
              <span
                key={activeRateId}
                className="flex items-center gap-1 min-w-0 tc-screen-enter"
              >
                <TickerItemIcon id={activeRateId} className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[10px] font-bold text-[var(--tc-text-muted)] shrink-0">
                  {SHORT_TICKER_LABEL[activeRateId]}
                </span>
                <span className="text-[11px] font-bold font-mono-tabular text-[var(--tc-text)] truncate">
                  {activeRateValue ?? (ratesFailed ? '—' : '...')}
                </span>
              </span>
              {enabledRates.length > 1 && !showWeatherSlot && (
                <span className="flex items-center gap-1 shrink-0">
                  {enabledRates.map((item, idx) => (
                    <span
                      key={item}
                      className={`w-1.5 h-1.5 rounded-full transition-colors ${
                        idx === rateIndex % enabledRates.length
                          ? 'bg-[var(--tc-accent-cyan)]'
                          : 'bg-[var(--tc-border-strong)]'
                      }`}
                    />
                  ))}
                </span>
              )}
            </button>
          )}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[88vh] overflow-y-auto rounded-[24px] bg-[var(--tc-surface-elevated)] border border-[var(--tc-border)] p-5 space-y-4 tc-shadow-card tc-screen-enter"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[var(--tc-text)] truncate">
                  {t.weatherForecastTitle}
                </h2>
                {weather && (
                  <p className="text-xs text-[var(--tc-text-muted)] flex items-center gap-1 mt-0.5 truncate">
                    <MapPin className="w-3.5 h-3.5 text-[var(--tc-accent-cyan)] shrink-0" />
                    <span className="truncate">
                      {weather.city}
                      {savedLoc?.country ? `, ${savedLoc.country}` : ''}
                    </span>
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => void loadWeather(savedLoc)}
                  disabled={loading}
                  aria-label={t.weatherRetry}
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--tc-accent-cyan)] hover:bg-[var(--tc-surface-2)] cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label={t.closeButton}
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-2)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {weather ? (
              <div className="rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-[var(--tc-surface)] border border-[var(--tc-border)] flex items-center justify-center shrink-0">
                      <WeatherConditionIcon code={weather.weatherCode} className="w-7 h-7" />
                    </div>
                    <div>
                      <div className="text-3xl font-extrabold font-mono-tabular text-[var(--tc-text)] leading-none">
                        {tempDisplay}
                      </div>
                      <div className="text-xs text-[var(--tc-text-muted)] mt-1">
                        {t.weatherUpdatedNow}
                      </div>
                    </div>
                  </div>
                  {todayForecast && (
                    <div className="text-right font-mono-tabular">
                      <div className="text-xs font-bold text-[var(--tc-text)]">
                        {todayForecast.tempMax > 0
                          ? `+${todayForecast.tempMax}°`
                          : `${todayForecast.tempMax}°`}{' '}
                        /{' '}
                        {todayForecast.tempMin > 0
                          ? `+${todayForecast.tempMin}°`
                          : `${todayForecast.tempMin}°`}
                      </div>
                      <div className="text-[11px] text-[var(--tc-text-muted)]">
                        {t.weatherTodayLabel}
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--tc-border)] text-xs">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Thermometer className="w-3.5 h-3.5 text-[var(--tc-accent-cyan)] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[10.5px] text-[var(--tc-text-muted)] truncate">
                        {t.weatherFeelsLike}
                      </div>
                      <div className="font-bold font-mono-tabular text-[var(--tc-text)]">
                        {weather.apparentTemperature}°
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 min-w-0">
                    <Droplets className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[10.5px] text-[var(--tc-text-muted)] truncate">
                        {t.weatherHumidity}
                      </div>
                      <div className="font-bold font-mono-tabular text-[var(--tc-text)]">
                        {weather.humidity}%
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 min-w-0">
                    <Wind className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[10.5px] text-[var(--tc-text-muted)] truncate">
                        {t.weatherWind}
                      </div>
                      <div className="font-bold font-mono-tabular text-[var(--tc-text)] truncate">
                        {weather.windSpeed} {t.weatherWindUnit}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] p-4 text-center text-xs text-[var(--tc-text-muted)]">
                {loading ? t.weatherLoading : t.weatherError}
              </div>
            )}

            {weather && weather.daily.length > 0 && (
              <div className="rounded-2xl bg-[var(--tc-surface)] border border-[var(--tc-border)] divide-y divide-[var(--tc-border)]">
                {weather.daily.slice(0, 4).map((day, idx) => (
                  <div
                    key={day.date}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <span className="font-semibold text-[var(--tc-text)] capitalize">
                      {formatDayName(day.date, idx, lang, t)}
                    </span>
                    <div className="flex items-center gap-3 shrink-0">
                      <WeatherConditionIcon code={day.weatherCode} className="w-4 h-4" />
                      <span className="font-mono-tabular font-bold text-[var(--tc-text)] w-20 text-right">
                        {day.tempMin}° / {day.tempMax > 0 ? `+${day.tempMax}°` : `${day.tempMax}°`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2.5 pt-1 border-t border-[var(--tc-border)]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  disabled={geoLoading}
                  className="min-h-[42px] px-3.5 rounded-2xl tc-gradient-bg text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer tc-press disabled:opacity-60 shrink-0"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>{geoLoading ? '...' : t.weatherMyLocationBtn}</span>
                </button>
                <form onSubmit={handleCitySearch} className="flex-1 flex items-center gap-1.5 min-w-0">
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-3.5 h-3.5 text-[var(--tc-text-subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={cityQuery}
                      onChange={(e) => setCityQuery(e.target.value)}
                      placeholder={t.weatherSearchPlaceholder}
                      className="w-full min-h-[42px] pl-8.5 pr-3 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-xs text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={searching || cityQuery.trim().length < 2}
                    className="min-h-[42px] px-3 rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-xs font-semibold text-[var(--tc-text)] cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    {searching ? '...' : 'OK'}
                  </button>
                </form>
              </div>

              {geoMessage && (
                <p className="text-xs text-amber-600 dark:text-amber-300">{geoMessage}</p>
              )}

              {searchAttempted && !searching && searchResults.length === 0 && (
                <p className="text-xs text-[var(--tc-text-muted)]">{t.weatherSearchEmpty}</p>
              )}

              {searchResults.length > 0 && (
                <div className="rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] divide-y divide-[var(--tc-border)] max-h-40 overflow-y-auto">
                  {searchResults.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() =>
                        handleSelectCity({
                          lat: c.latitude,
                          lon: c.longitude,
                          city: c.name,
                          country: c.country,
                        })
                      }
                      className="w-full min-h-[42px] px-3 py-2 text-left flex items-center justify-between gap-2 hover:bg-[var(--tc-surface-2)] text-xs cursor-pointer"
                    >
                      <span className="font-semibold text-[var(--tc-text)] truncate">{c.name}</span>
                      <span className="text-[11px] text-[var(--tc-text-muted)] truncate">
                        {c.admin1 ? `${c.admin1}, ${c.country}` : c.country}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div>
                <div className="text-[11px] font-semibold text-[var(--tc-text-muted)] mb-1.5">
                  {t.weatherQuickCitiesLabel}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_CITIES.map((qc) => {
                    const isSelected = savedLoc?.city === qc.city[lang] || weather?.city === qc.city[lang];
                    return (
                      <button
                        key={`${qc.lat}-${qc.lon}`}
                        type="button"
                        onClick={() =>
                          handleSelectCity({
                            lat: qc.lat,
                            lon: qc.lon,
                            city: qc.city[lang],
                            country: qc.country[lang],
                          })
                        }
                        className={`min-h-[34px] px-2.5 rounded-xl border text-xs font-medium cursor-pointer tc-press ${
                          isSelected
                            ? 'tc-gradient-soft border-[var(--tc-border-strong)] text-[var(--tc-accent-cyan)] font-bold'
                            : 'bg-[var(--tc-surface-2)] hover:border-[var(--tc-accent-cyan)] border-[var(--tc-border)] text-[var(--tc-text)]'
                        }`}
                      >
                        {qc.city[lang]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
