import type {
  GoldUnit,
  Language,
  MarketRatesData,
  TickerBaseCurrency,
  TickerItemId,
  TickerSettings,
} from '../types';

export const TICKER_SETTINGS_STORAGE_KEY = 'tajchat_ticker_settings_v1';
export const TICKER_SETTINGS_EVENT = 'tajchat:ticker-settings-changed';

export const ALL_TICKER_ITEMS: TickerItemId[] = [
  'weather',
  'usd',
  'gold',
  'eur',
  'rub',
  'cny',
  'silver',
  'btc',
  'uzs',
  'kzt',
  'kgs',
  'try',
];

export const RATE_TICKER_ITEMS: Exclude<TickerItemId, 'weather'>[] = [
  'usd',
  'gold',
  'eur',
  'rub',
  'cny',
  'silver',
  'btc',
  'uzs',
  'kzt',
  'kgs',
  'try',
];

export const DEFAULT_TICKER_SETTINGS: TickerSettings = {
  enabledItems: ['weather', 'usd', 'gold'],
  rotationIntervalSec: 5,
  baseCurrency: 'TJS',
  goldUnit: 'gram',
};

const VALID_IDS = new Set<string>(ALL_TICKER_ITEMS);
const VALID_BASES = new Set<string>(['TJS', 'RUB', 'USD']);
const VALID_UNITS = new Set<string>(['gram', 'oz']);
const VALID_INTERVALS = [3, 5, 10, 15];

export function loadTickerSettings(): TickerSettings {
  if (typeof window === 'undefined') return DEFAULT_TICKER_SETTINGS;
  try {
    const raw = localStorage.getItem(TICKER_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_TICKER_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<TickerSettings>;
    const enabledItems = Array.isArray(parsed.enabledItems)
      ? parsed.enabledItems.filter((id): id is TickerItemId => typeof id === 'string' && VALID_IDS.has(id))
      : [];
    const baseCurrency: TickerBaseCurrency =
      typeof parsed.baseCurrency === 'string' && VALID_BASES.has(parsed.baseCurrency)
        ? (parsed.baseCurrency as TickerBaseCurrency)
        : 'TJS';
    const goldUnit: GoldUnit =
      typeof parsed.goldUnit === 'string' && VALID_UNITS.has(parsed.goldUnit)
        ? (parsed.goldUnit as GoldUnit)
        : 'gram';
    const rotationIntervalSec =
      typeof parsed.rotationIntervalSec === 'number' &&
      VALID_INTERVALS.includes(parsed.rotationIntervalSec)
        ? parsed.rotationIntervalSec
        : 5;
    return {
      enabledItems: enabledItems.length > 0 ? Array.from(new Set(enabledItems)) : DEFAULT_TICKER_SETTINGS.enabledItems,
      rotationIntervalSec,
      baseCurrency,
      goldUnit,
    };
  } catch {
    return DEFAULT_TICKER_SETTINGS;
  }
}

export function saveTickerSettings(next: TickerSettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(TICKER_SETTINGS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(TICKER_SETTINGS_EVENT, { detail: next }));
  } catch {
    // ignore storage errors
  }
}

export const TICKER_LABELS: Record<
  Language,
  {
    menuTitle: string;
    modalTitle: string;
    modalSubtitle: string;
    baseCurrencyLabel: string;
    goldUnitLabel: string;
    unitGram: string;
    unitOz: string;
    intervalLabel: string;
    secShort: string;
    itemsSectionLabel: string;
    loading: string;
    error: string;
    updatedPrefix: string;
    minOneHint: string;
    items: Record<TickerItemId, string>;
  }
> = {
  ru: {
    menuTitle: 'Курсы и золото',
    modalTitle: 'Информер: курсы и золото',
    modalSubtitle: 'Настройте, что показывать и менять в верхней строке',
    baseCurrencyLabel: 'Валюта расчёта',
    goldUnitLabel: 'Единица металлов',
    unitGram: 'За грамм (г)',
    unitOz: 'За унцию (oz)',
    intervalLabel: 'Смена каждые',
    secShort: 'с',
    itemsSectionLabel: 'Показывать в строке',
    loading: 'Загрузка курсов...',
    error: 'Не удалось обновить курсы',
    updatedPrefix: 'Обновлено',
    minOneHint: 'Оставьте включённым хотя бы один пункт',
    items: {
      weather: 'Погода',
      usd: 'Доллар США (USD)',
      gold: 'Золото (XAU)',
      eur: 'Евро (EUR)',
      rub: 'Российский рубль (RUB)',
      cny: 'Китайский юань (CNY)',
      silver: 'Серебро (XAG)',
      btc: 'Биткоин (BTC)',
      uzs: 'Узбекский сум (UZS)',
      kzt: 'Казахстанский тенге (KZT)',
      kgs: 'Кыргызский сом (KGS)',
      try: 'Турецкая лира (TRY)',
    },
  },
  tj: {
    menuTitle: 'Қурб ва тилло',
    modalTitle: 'Информер: қурб ва тилло',
    modalSubtitle: 'Танзим кунед, ки дар сатри боло чӣ нишон дода шавад',
    baseCurrencyLabel: 'Асъори ҳисоб',
    goldUnitLabel: 'Воҳиди металлҳо',
    unitGram: 'Барои 1 грамм (г)',
    unitOz: 'Барои унсия (oz)',
    intervalLabel: 'Ивазшавӣ ҳар',
    secShort: 'с',
    itemsSectionLabel: 'Дар сатр нишон додан',
    loading: 'Боргирии қурбҳо...',
    error: 'Қурбҳо нав нашуданд',
    updatedPrefix: 'Навшуда',
    minOneHint: 'Ҳадди ақал як банд бояд фаъол бошад',
    items: {
      weather: 'Обу ҳаво',
      usd: 'Доллари ИМА (USD)',
      gold: 'Тилло (XAU)',
      eur: 'Евро (EUR)',
      rub: 'Рубли русӣ (RUB)',
      cny: 'Юани Чин (CNY)',
      silver: 'Нуқра (XAG)',
      btc: 'Биткоин (BTC)',
      uzs: 'Сӯми Ӯзбекистон (UZS)',
      kzt: 'Тенгеи Қазоқистон (KZT)',
      kgs: 'Соми Қирғизистон (KGS)',
      try: 'Лираи Туркия (TRY)',
    },
  },
  en: {
    menuTitle: 'Rates & Gold',
    modalTitle: 'Ticker: Rates & Gold',
    modalSubtitle: 'Choose which items rotate in the top status bar',
    baseCurrencyLabel: 'Base currency',
    goldUnitLabel: 'Metals unit',
    unitGram: 'Per gram (g)',
    unitOz: 'Per ounce (oz)',
    intervalLabel: 'Rotate every',
    secShort: 's',
    itemsSectionLabel: 'Show in bar',
    loading: 'Loading rates...',
    error: 'Could not update rates',
    updatedPrefix: 'Updated',
    minOneHint: 'Keep at least one item enabled',
    items: {
      weather: 'Weather',
      usd: 'US Dollar (USD)',
      gold: 'Gold (XAU)',
      eur: 'Euro (EUR)',
      rub: 'Russian Ruble (RUB)',
      cny: 'Chinese Yuan (CNY)',
      silver: 'Silver (XAG)',
      btc: 'Bitcoin (BTC)',
      uzs: 'Uzbek Som (UZS)',
      kzt: 'Kazakh Tenge (KZT)',
      kgs: 'Kyrgyz Som (KGS)',
      try: 'Turkish Lira (TRY)',
    },
  },
  zh: {
    menuTitle: '汇率与黄金',
    modalTitle: '顶栏资讯：汇率与黄金',
    modalSubtitle: '设置顶部状态栏轮播显示的项目',
    baseCurrencyLabel: '计价货币',
    goldUnitLabel: '贵金属单位',
    unitGram: '每克 (g)',
    unitOz: '每盎司 (oz)',
    intervalLabel: '切换间隔',
    secShort: '秒',
    itemsSectionLabel: '显示项目',
    loading: '正在加载汇率...',
    error: '无法更新汇率',
    updatedPrefix: '更新时间',
    minOneHint: '请至少保留一项开启',
    items: {
      weather: '天气',
      usd: '美元 (USD)',
      gold: '黄金 (XAU)',
      eur: '欧元 (EUR)',
      rub: '俄罗斯卢布 (RUB)',
      cny: '人民币 (CNY)',
      silver: '白银 (XAG)',
      btc: '比特币 (BTC)',
      uzs: '乌兹别克苏姆 (UZS)',
      kzt: '哈萨克坚戈 (KZT)',
      kgs: '吉尔吉斯索姆 (KGS)',
      try: '土耳其里拉 (TRY)',
    },
  },
};

export const SHORT_TICKER_LABEL: Record<Exclude<TickerItemId, 'weather'>, string> = {
  usd: 'USD',
  gold: 'XAU',
  eur: 'EUR',
  rub: 'RUB',
  cny: 'CNY',
  silver: 'XAG',
  btc: 'BTC',
  uzs: 'UZS',
  kzt: 'KZT',
  kgs: 'KGS',
  try: 'TRY',
};

function fmtNum(val: number, maxFrac = 2): string {
  if (!Number.isFinite(val)) return '—';
  if (val >= 1000) return val.toLocaleString('en-US', { maximumFractionDigits: 0 });
  if (val >= 10) return val.toFixed(maxFrac);
  if (val >= 1) return val.toFixed(Math.max(2, maxFrac));
  return val.toFixed(4);
}

/**
 * Formats a live ticker item into a crisp display string for the bar and settings modal.
 */
export function formatTickerItemValue(
  id: Exclude<TickerItemId, 'weather'>,
  rates: MarketRatesData | null,
  base: TickerBaseCurrency,
  goldUnit: GoldUnit,
  lang: Language,
): string | null {
  if (!rates) return null;
  const fx = rates.fx || {};
  const usdToBase = base === 'USD' ? 1 : fx[base] || null;
  const gramSuffix = lang === 'zh' ? '/克' : lang === 'en' ? '/g' : '/г';
  const ozSuffix = lang === 'zh' ? '/盎司' : '/oz';

  if (id === 'gold') {
    const usdPrice = goldUnit === 'gram' ? rates.goldUsdGram : rates.goldUsdOz;
    if (!usdPrice) return null;
    if (base === 'USD' || !usdToBase) {
      return `$${fmtNum(usdPrice, 2)}${goldUnit === 'gram' ? gramSuffix : ozSuffix}`;
    }
    return `${fmtNum(usdPrice * usdToBase, 0)} ${base}${goldUnit === 'gram' ? gramSuffix : ozSuffix}`;
  }

  if (id === 'silver') {
    const usdPrice = goldUnit === 'gram' ? rates.silverUsdGram : rates.silverUsdOz;
    if (!usdPrice) return null;
    if (base === 'USD' || !usdToBase) {
      return `$${fmtNum(usdPrice, 2)}${goldUnit === 'gram' ? gramSuffix : ozSuffix}`;
    }
    return `${fmtNum(usdPrice * usdToBase, 1)} ${base}${goldUnit === 'gram' ? gramSuffix : ozSuffix}`;
  }

  if (id === 'btc') {
    if (!rates.btcUsd) return null;
    return `$${fmtNum(rates.btcUsd, 0)}`;
  }

  if (id === 'usd') {
    if (base === 'USD') {
      const tjs = fx.TJS;
      return tjs ? `${fmtNum(tjs, 2)} TJS` : null;
    }
    return usdToBase ? `${fmtNum(usdToBase, 2)} ${base}` : null;
  }

  const code = id.toUpperCase() as keyof MarketRatesData['fx'];
  const usdToCode = fx[code];
  if (!usdToCode) return null;

  if (base === 'USD') {
    if (code === 'EUR') return `$${fmtNum(1 / usdToCode, 3)}`;
    return `${fmtNum(usdToCode, usdToCode >= 100 ? 0 : 2)} ${code}`;
  }

  if (base === code) {
    return usdToBase ? `1$=${fmtNum(usdToBase, 2)}` : null;
  }

  if (!usdToBase) return null;
  const oneCodeInBase = usdToBase / usdToCode;
  if (oneCodeInBase < 0.05) {
    return `100=${fmtNum(oneCodeInBase * 100, 2)} ${base}`;
  }
  return `${fmtNum(oneCodeInBase, oneCodeInBase < 1 ? 3 : 2)} ${base}`;
}
