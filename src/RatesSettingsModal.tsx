import {
  Bitcoin,
  CloudSun,
  Coins,
  DollarSign,
  Euro,
  Gem,
  RefreshCw,
  Timer,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { fetchMarketRates } from '../api/client';
import type {
  GoldUnit,
  Language,
  MarketRatesData,
  TickerBaseCurrency,
  TickerItemId,
  TickerSettings,
} from '../types';
import {
  ALL_TICKER_ITEMS,
  TICKER_LABELS,
  TICKER_SETTINGS_EVENT,
  formatTickerItemValue,
  loadTickerSettings,
  saveTickerSettings,
} from '../utils/tickerSettings';

interface RatesSettingsModalProps {
  open: boolean;
  lang: Language;
  onClose: () => void;
}

export function TickerItemIcon({
  id,
  className = 'w-3.5 h-3.5',
}: {
  id: TickerItemId;
  className?: string;
}) {
  switch (id) {
    case 'weather':
      return <CloudSun className={`${className} text-sky-500`} />;
    case 'usd':
      return <DollarSign className={`${className} text-emerald-500`} />;
    case 'gold':
      return <Coins className={`${className} text-amber-500`} />;
    case 'silver':
      return <Gem className={`${className} text-slate-400`} />;
    case 'eur':
      return <Euro className={`${className} text-indigo-500`} />;
    case 'btc':
      return <Bitcoin className={`${className} text-orange-500`} />;
    case 'rub':
      return (
        <span className={`${className} inline-flex items-center justify-center font-extrabold text-[11px] leading-none text-sky-600 dark:text-sky-400`}>
          ₽
        </span>
      );
    case 'cny':
      return (
        <span className={`${className} inline-flex items-center justify-center font-extrabold text-[11px] leading-none text-rose-500`}>
          ¥
        </span>
      );
    case 'try':
      return (
        <span className={`${className} inline-flex items-center justify-center font-extrabold text-[11px] leading-none text-red-500`}>
          ₺
        </span>
      );
    default:
      return <Coins className={`${className} text-[var(--tc-accent-cyan)]`} />;
  }
}

export function RatesSettingsModal({ open, lang, onClose }: RatesSettingsModalProps) {
  const labels = TICKER_LABELS[lang];
  const [settings, setSettings] = useState<TickerSettings>(loadTickerSettings);
  const [rates, setRates] = useState<MarketRatesData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [hint, setHint] = useState(false);

  const loadRates = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetchMarketRates();
      setRates(res.rates);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setSettings(loadTickerSettings());
    void loadRates();
  }, [open, loadRates]);

  useEffect(() => {
    const onSync = (e: Event) => {
      const detail = (e as CustomEvent<TickerSettings>).detail;
      if (detail?.enabledItems) setSettings(detail);
    };
    window.addEventListener(TICKER_SETTINGS_EVENT, onSync);
    return () => window.removeEventListener(TICKER_SETTINGS_EVENT, onSync);
  }, []);

  if (!open) return null;

  function updateSettings(patch: Partial<TickerSettings>) {
    const next: TickerSettings = { ...settings, ...patch };
    setSettings(next);
    saveTickerSettings(next);
  }

  function toggleItem(id: TickerItemId) {
    const exists = settings.enabledItems.includes(id);
    if (exists) {
      if (settings.enabledItems.length <= 1) {
        setHint(true);
        window.setTimeout(() => setHint(false), 2000);
        return;
      }
      updateSettings({ enabledItems: settings.enabledItems.filter((x) => x !== id) });
    } else {
      updateSettings({ enabledItems: [...settings.enabledItems, id] });
    }
  }

  const updatedLabel = rates?.updatedAt
    ? new Date(rates.updatedAt).toLocaleTimeString(
        lang === 'ru' ? 'ru-RU' : lang === 'tj' ? 'tg-TJ' : lang === 'zh' ? 'zh-CN' : 'en-US',
        { hour: '2-digit', minute: '2-digit' },
      )
    : '';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[88vh] overflow-y-auto rounded-[24px] bg-[var(--tc-surface-elevated)] border border-[var(--tc-border)] p-5 space-y-4 tc-shadow-card tc-screen-enter"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[var(--tc-text)] truncate">
              {labels.modalTitle}
            </h2>
            <p className="text-xs text-[var(--tc-text-muted)] mt-0.5">{labels.modalSubtitle}</p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => void loadRates()}
              disabled={loading}
              aria-label="Refresh"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--tc-accent-cyan)] hover:bg-[var(--tc-surface-2)] cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--tc-text-muted)] hover:bg-[var(--tc-surface-2)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Settings Controls */}
        <div className="rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] p-3.5 space-y-3">
          {/* Base Currency */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-[var(--tc-text-muted)]">
              {labels.baseCurrencyLabel}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['TJS', 'RUB', 'USD'] as TickerBaseCurrency[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => updateSettings({ baseCurrency: code })}
                  className={`min-h-[34px] rounded-xl text-xs font-bold cursor-pointer tc-press ${
                    settings.baseCurrency === code
                      ? 'tc-gradient-bg text-white shadow-sm'
                      : 'bg-[var(--tc-surface)] border border-[var(--tc-border)] text-[var(--tc-text)]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>

          {/* Gold / Silver Unit */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-[var(--tc-text-muted)]">
              {labels.goldUnitLabel}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'gram', label: labels.unitGram },
                  { id: 'oz', label: labels.unitOz },
                ] as Array<{ id: GoldUnit; label: string }>
              ).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => updateSettings({ goldUnit: u.id })}
                  className={`min-h-[34px] rounded-xl text-xs font-semibold cursor-pointer tc-press ${
                    settings.goldUnit === u.id
                      ? 'tc-gradient-bg text-white shadow-sm'
                      : 'bg-[var(--tc-surface)] border border-[var(--tc-border)] text-[var(--tc-text)]'
                  }`}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>

          {/* Rotation Interval */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-[var(--tc-text-muted)] flex items-center gap-1">
              <Timer className="w-3 h-3 text-[var(--tc-accent-cyan)]" />
              <span>{labels.intervalLabel}</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[3, 5, 10, 15].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => updateSettings({ rotationIntervalSec: sec })}
                  className={`min-h-[32px] rounded-xl text-xs font-bold font-mono-tabular cursor-pointer tc-press ${
                    settings.rotationIntervalSec === sec
                      ? 'tc-gradient-bg text-white shadow-sm'
                      : 'bg-[var(--tc-surface)] border border-[var(--tc-border)] text-[var(--tc-text)]'
                  }`}
                >
                  {sec}
                  {labels.secShort}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Toggle Items List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[var(--tc-text-muted)]">
            <span>{labels.itemsSectionLabel}</span>
            {updatedLabel && (
              <span className="font-mono-tabular text-[var(--tc-text-subtle)]">
                {labels.updatedPrefix}: {updatedLabel}
              </span>
            )}
          </div>

          {error && !rates && (
            <div className="text-xs text-amber-600 dark:text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2">
              {labels.error}
            </div>
          )}

          {hint && (
            <div className="text-xs text-[var(--tc-accent-cyan)] font-medium">
              {labels.minOneHint}
            </div>
          )}

          <div className="rounded-2xl bg-[var(--tc-surface)] border border-[var(--tc-border)] divide-y divide-[var(--tc-border)]">
            {ALL_TICKER_ITEMS.map((id) => {
              const enabled = settings.enabledItems.includes(id);
              const val =
                id === 'weather'
                  ? ''
                  : formatTickerItemValue(id, rates, settings.baseCurrency, settings.goldUnit, lang);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleItem(id)}
                  className="w-full min-h-[46px] px-3.5 py-2 flex items-center justify-between gap-3 hover:bg-[var(--tc-surface-2)] text-left cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] flex items-center justify-center shrink-0">
                      <TickerItemIcon id={id} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--tc-text)] truncate">
                        {labels.items[id]}
                      </div>
                      {id !== 'weather' && (
                        <div className="text-[11px] font-mono-tabular text-[var(--tc-text-muted)]">
                          {val ?? (loading ? labels.loading : '—')}
                        </div>
                      )}
                    </div>
                  </div>
                  <span
                    className={`w-10 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                      enabled ? 'tc-gradient-bg justify-end' : 'bg-[var(--tc-border-strong)] justify-start'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
