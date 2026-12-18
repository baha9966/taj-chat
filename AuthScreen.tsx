import { ArrowLeft, CheckCircle2, Download, Eye, EyeOff, KeyRound, Lock, MessageSquareCode, Phone, User } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ApiError,
  confirmPasswordReset,
  loginUser,
  registerUser,
  requestPasswordResetCode,
  verifyPasswordResetCode,
} from '../api/client';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { TranslationDict } from '../i18n/translations';
import type { Language, SelfUser } from '../types';
import { normalizePhone } from '../utils/phone';
import { InstallAppModal } from './InstallAppModal';
import { LegalDocsView, type LegalDocTab } from './LegalDocsView';
import { TajChatLogo } from './TajChatLogo';
import { WeatherBar } from './WeatherWidget';

interface AuthScreenProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  t: TranslationDict;
  onAuthenticated: (user: SelfUser, pendingContactUsername?: string) => void;
}

type ResetStep = 0 | 1 | 2 | 3;

export function AuthScreen({ lang, onChangeLang, t, onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [secondaryPhone, setSecondaryPhone] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [birthday, setBirthday] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Password recovery state
  const [resetStep, setResetStep] = useState<ResetStep>(0);
  const [resetPhone, setResetPhone] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [devPreviewCode, setDevPreviewCode] = useState('');
  const [legalModalTab, setLegalModalTab] = useState<LegalDocTab | null>(null);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const { isStandalone, isIOS, isAndroid, canInstallNative, promptInstall } = usePWAInstall();
  const errorAlertRef = useRef<HTMLDivElement | null>(null);

  async function handleDownloadAppClick() {
    if (canInstallNative) {
      const accepted = await promptInstall();
      if (accepted) return;
    }
    setInstallModalOpen(true);
  }

  useEffect(() => {
    if (errorMsg && errorAlertRef.current) {
      errorAlertRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [errorMsg]);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSec((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

  function mapApiError(err: unknown): string {
    if (err instanceof ApiError) {
      const mapped = (t.errors as Record<string, string>)[err.code] || t.errors.GENERIC;
      if (err.code === 'INVALID_CODE' && typeof err.attemptsLeft === 'number') {
        return `${mapped} (${t.attemptsLeftLabel} ${err.attemptsLeft})`;
      }
      if (
        (err.code === 'COOLDOWN_ACTIVE' ||
          err.code === 'RATE_LIMITED_LOGIN' ||
          err.code === 'RATE_LIMIT_EXCEEDED') &&
        typeof err.retryAfterSec === 'number'
      ) {
        return `${mapped} (${err.retryAfterSec}${t.secondsShort})`;
      }
      return mapped;
    }
    return t.errors.NETWORK_ERROR;
  }

  function openResetFlow() {
    const maybePhone = normalizePhone(username);
    setResetPhone(maybePhone || '');
    setResetCode('');
    setResetToken('');
    setNewPassword('');
    setConfirmPassword('');
    setDevPreviewCode('');
    setErrorMsg('');
    setSuccessMsg('');
    setResetStep(1);
  }

  function exitResetFlow(successText = '') {
    setResetStep(0);
    setMode('login');
    setResetCode('');
    setResetToken('');
    setNewPassword('');
    setConfirmPassword('');
    setDevPreviewCode('');
    setPassword('');
    setErrorMsg('');
    setSuccessMsg(successText);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (mode === 'register') {
      const cleanUsername = username.trim().toLowerCase().replace(/^@+/, '');
      if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
        setErrorMsg(t.errors.INVALID_USERNAME);
        return;
      }
      const cleanDisplayName = displayName.trim();
      if (cleanDisplayName.length < 1 || cleanDisplayName.length > 60) {
        setErrorMsg(t.errors.INVALID_DISPLAY_NAME);
        return;
      }
      const normalized = normalizePhone(phone);
      if (!normalized) {
        setErrorMsg(t.errors.INVALID_PHONE);
        return;
      }
      const trimmedSecondary = secondaryPhone.trim();
      const normalizedSecondary = trimmedSecondary ? normalizePhone(trimmedSecondary) : null;
      if (trimmedSecondary && !normalizedSecondary) {
        setErrorMsg(t.errors.INVALID_PHONE);
        return;
      }
      if (password.length < 6 || password.length > 128) {
        setErrorMsg(t.errors.INVALID_PASSWORD);
        return;
      }
      setLoading(true);
      try {
        const res = await registerUser({
          username: cleanUsername,
          displayName: cleanDisplayName,
          phone: normalized,
          ...(normalizedSecondary && normalizedSecondary !== normalized
            ? { secondaryPhone: normalizedSecondary }
            : {}),
          password,
          bio,
          ...(birthday.trim() ? { birthday: birthday.trim() } : {}),
        });
        onAuthenticated(res.user);
      } catch (err) {
        setErrorMsg(mapApiError(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    try {
      const res = await loginUser({ identifier: username, password });
      onAuthenticated(res.user);
    } catch (err) {
      setErrorMsg(mapApiError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestResetCode(e?: FormEvent) {
    if (e) e.preventDefault();
    setErrorMsg('');
    const normalized = normalizePhone(resetPhone);
    if (!normalized) {
      setErrorMsg(t.errors.INVALID_PHONE);
      return;
    }
    setLoading(true);
    try {
      const res = await requestPasswordResetCode(normalized);
      setResetPhone(normalized);
      setResetCode('');
      setCooldownSec(res.cooldownSec || 60);
      setDevPreviewCode(res.devPreviewCode || '');
      setResetStep(2);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'COOLDOWN_ACTIVE' && err.retryAfterSec) {
        setCooldownSec(err.retryAfterSec);
      }
      setErrorMsg(mapApiError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyResetCode(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    const cleanCode = resetCode.replace(/\D/g, '');
    if (cleanCode.length !== 6) {
      setErrorMsg(t.errors.INVALID_CODE);
      return;
    }
    setLoading(true);
    try {
      const res = await verifyPasswordResetCode(resetPhone, cleanCode);
      setResetToken(res.resetToken);
      setDevPreviewCode('');
      setResetStep(3);
    } catch (err) {
      setErrorMsg(mapApiError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmNewPassword(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    if (newPassword.length < 6 || newPassword.length > 128) {
      setErrorMsg(t.errors.INVALID_PASSWORD);
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg(t.errors.PASSWORDS_MISMATCH);
      return;
    }
    setLoading(true);
    try {
      await confirmPasswordReset(resetToken, newPassword);
      setUsername(resetPhone);
      exitResetFlow(t.passwordChangedSuccess);
    } catch (err) {
      setErrorMsg(mapApiError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full bg-[var(--tc-bg)] text-[var(--tc-text)] flex flex-col justify-between p-4 sm:p-8 relative overflow-y-auto overflow-x-hidden">
      {/* Subtle Architectural Jade & Mineral Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute -top-36 -left-24 w-[420px] h-[420px] rounded-full opacity-20 dark:opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #0F766E 0%, #059669 55%, transparent 100%)' }}
        />
        <div
          className="absolute -bottom-32 -right-24 w-[380px] h-[380px] rounded-full opacity-15 dark:opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #0284C7 0%, #0F766E 70%, transparent 100%)' }}
        />
      </div>

      {/* Top Bar: Clean Brand Wordmark + Language Switch */}
      <header className="relative z-10 w-full max-w-5xl mx-auto flex items-center justify-between gap-8 pt-1 pb-6">
        <div className="flex items-center gap-3 shrink-0">
          <TajChatLogo size={38} className="rounded-[11px] ring-1 ring-black/10 dark:ring-white/15" />
          <span className="font-display text-lg font-extrabold tracking-tight text-[var(--tc-text)] whitespace-nowrap">
            {t.appName}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-end">
          <WeatherBar lang={lang} t={t} compactPill />
          {!isStandalone && (
            <button
              type="button"
              onClick={() => void handleDownloadAppClick()}
              className="min-h-[38px] px-3 rounded-xl bg-[var(--tc-surface)] border border-[var(--tc-border)] hover:border-[var(--tc-accent-cyan)] text-xs font-semibold text-[var(--tc-accent-cyan)] flex items-center gap-1.5 cursor-pointer tc-press shrink-0"
              aria-label={t.installAppButton}
              title={t.installAppButton}
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">{t.installAppButton}</span>
            </button>
          )}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--tc-surface)] border border-[var(--tc-border)]">
            {(['ru', 'tj', 'en', 'zh'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLang(code)}
                className={`min-h-[36px] px-2.5 sm:px-3 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer tc-press ${
                  lang === code
                    ? 'tc-gradient-bg text-white tc-shadow-glow'
                    : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
                }`}
              >
                {code === 'zh' ? '中文' : code.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Main Responsive Split Container */}
      <div className="relative z-10 w-full max-w-5xl mx-auto my-auto py-2 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Desktop Editorial Brand Showcase (Left 5 cols) */}
        <section className="hidden lg:flex lg:col-span-5 flex-col justify-between rounded-[28px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-8 tc-shadow-card">
          <div>
            <TajChatLogo
              size={64}
              className="mb-6 rounded-[18px] tc-shadow-glow tc-logo-float"
            />
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--tc-text)] [text-wrap:balance] leading-[1.15]">
              {t.appName}
            </h1>
            <p className="text-sm text-[var(--tc-text-muted)] mt-3 leading-relaxed max-w-sm">
              {t.tagline}
            </p>
          </div>

          <div className="mt-8 border-t border-[var(--tc-border)] divide-y divide-[var(--tc-border)]">
            <div className="py-3.5 flex items-baseline gap-3">
              <span className="font-mono-tabular text-xs font-semibold text-[var(--tc-accent-cyan)]">01</span>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--tc-text)]">{t.chatsTab} · {t.callsTab}</div>
                <div className="text-xs text-[var(--tc-text-muted)] mt-0.5">{t.selectChatSubtitle}</div>
              </div>
            </div>
            <div className="py-3.5 flex items-baseline gap-3">
              <span className="font-mono-tabular text-xs font-semibold text-[var(--tc-accent-cyan)]">02</span>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--tc-text)]">{t.folderLocked} · {t.viewOnceToggle}</div>
                <div className="text-xs text-[var(--tc-text-muted)] mt-0.5">{t.lockedChatsHint}</div>
              </div>
            </div>
            <div className="py-3.5 flex items-baseline gap-3">
              <span className="font-mono-tabular text-xs font-semibold text-[var(--tc-accent-cyan)]">03</span>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--tc-text)]">{t.discoverTitle} · {t.contactsTab}</div>
                <div className="text-xs text-[var(--tc-text-muted)] mt-0.5">{t.noContactsSubtitle}</div>
              </div>
            </div>
          </div>
        </section>

        {/* Auth Form Card (Mobile full, Desktop Right 7 cols) */}
        <div className="lg:col-span-7 flex flex-col justify-center">
          <div className="w-full max-w-md lg:max-w-none mx-auto rounded-[28px] bg-[var(--tc-surface)] border border-[var(--tc-border)] p-6 sm:p-8 tc-shadow-card">
            <div className="flex flex-col items-center text-center mb-6 lg:hidden">
              <TajChatLogo
                size={64}
                className="mb-3.5 tc-logo-float tc-shadow-glow rounded-[18px]"
              />
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--tc-text)]">
                {t.appName}
              </h1>
              <p className="text-sm text-[var(--tc-text-muted)] mt-1.5 max-w-xs leading-relaxed">
                {t.tagline}
              </p>
            </div>

          {resetStep === 0 ? (
            <>
              {/* Mode Segmented Control */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)] mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMsg('');
                  }}
                  className={`min-h-[42px] px-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer tc-press ${
                    mode === 'login'
                      ? 'tc-gradient-bg text-white tc-shadow-glow'
                      : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
                  }`}
                >
                  {t.loginTab}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (/^[+\d\s().-]+$/.test(username.trim()) && /[0-9]{4,}/.test(username)) {
                      if (!phone.trim()) setPhone(username.trim());
                      setUsername('');
                    }
                    setMode('register');
                    setErrorMsg('');
                    setSuccessMsg('');
                  }}
                  className={`min-h-[42px] px-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer tc-press ${
                    mode === 'register'
                      ? 'tc-gradient-bg text-white tc-shadow-glow'
                      : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
                  }`}
                >
                  {t.registerTab}
                </button>
              </div>

              <div key={mode} className="tc-screen-enter">
                {successMsg && (
                  <div
                    role="status"
                    className="mb-4 flex items-center gap-2 rounded-2xl bg-emerald-500/12 border border-emerald-500/35 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-200"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500 dark:text-emerald-400" />
                    <span>{successMsg}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                      {mode === 'login' ? t.loginIdentifierLabel : t.usernameLabel}
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        autoComplete="username"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder={mode === 'login' ? t.loginIdentifierPlaceholder : t.usernamePlaceholder}
                        className="w-full min-h-[48px] pl-10 pr-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)] transition-colors"
                      />
                    </div>
                    {mode === 'register' && (
                      <p className="mt-1.5 text-[11px] text-[var(--tc-text-subtle)] leading-relaxed">
                        {t.errors.INVALID_USERNAME}
                      </p>
                    )}
                  </div>

                  {mode === 'register' && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                          {t.phoneLabel}
                        </label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="tel"
                            autoComplete="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder={t.phonePlaceholder}
                            className="w-full min-h-[48px] pl-10 pr-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)] transition-colors"
                          />
                        </div>
                        <p className="mt-1.5 text-[11px] text-[var(--tc-text-subtle)] leading-relaxed">{t.phoneHint}</p>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                          {t.secondaryPhoneLabel}
                        </label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="tel"
                            autoComplete="tel"
                            value={secondaryPhone}
                            onChange={(e) => setSecondaryPhone(e.target.value)}
                            placeholder={t.secondaryPhonePlaceholder}
                            className="w-full min-h-[48px] pl-10 pr-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)] transition-colors"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                          {t.displayNameLabel}
                        </label>
                        <input
                          type="text"
                          required
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder={t.displayNamePlaceholder}
                          className="w-full min-h-[48px] px-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)] transition-colors"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                          {t.bioLabel}
                        </label>
                        <input
                          type="text"
                          value={bio}
                          onChange={(e) => setBio(e.target.value)}
                          placeholder={t.bioPlaceholder}
                          className="w-full min-h-[48px] px-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)] transition-colors"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                          {t.birthdayLabel}
                        </label>
                        <input
                          type="date"
                          min="1900-01-01"
                          max={new Date().toISOString().slice(0, 10)}
                          value={birthday}
                          onChange={(e) => setBirthday(e.target.value)}
                          className="w-full min-h-[48px] px-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)] transition-colors"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                      {t.passwordLabel}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={t.passwordPlaceholder}
                        className="w-full min-h-[48px] pl-10 pr-12 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)] transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] cursor-pointer tc-press"
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    {mode === 'login' && (
                      <div className="mt-1.5 flex justify-end">
                        <button
                          type="button"
                          onClick={openResetFlow}
                          className="min-h-[40px] px-1 text-xs font-semibold text-[var(--tc-accent-cyan)] hover:opacity-80 transition-opacity cursor-pointer whitespace-nowrap"
                        >
                          {t.forgotPasswordLink}
                        </button>
                      </div>
                    )}
                  </div>

                  {errorMsg && (
                    <div
                      ref={errorAlertRef}
                      role="alert"
                      className="rounded-2xl bg-red-500/12 border border-red-500/35 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-200"
                    >
                      {errorMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[48px] rounded-2xl tc-gradient-bg tc-shadow-glow tc-press disabled:opacity-60 text-white text-sm font-bold whitespace-nowrap cursor-pointer"
                  >
                    {loading ? '...' : mode === 'login' ? t.loginButton : t.registerButton}
                  </button>
                </form>

                <p className="mt-5 text-xs text-[var(--tc-text-muted)] leading-relaxed text-center">
                  {t.authTip}
                </p>
              </div>
            </>
          ) : (
            /* Password Recovery Flow (Steps 1-3) */
            <div key={`reset-${resetStep}`} className="space-y-4 tc-screen-enter">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--tc-border)]">
                <button
                  type="button"
                  onClick={() => exitResetFlow()}
                  className="min-h-[44px] px-2 -ml-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] transition-colors cursor-pointer whitespace-nowrap tc-press"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{t.backToLogin}</span>
                </button>
                <span className="text-xs font-mono-tabular font-semibold text-[var(--tc-accent-cyan)]">
                  {resetStep} / 3
                </span>
              </div>

              <div>
                <h2 className="text-lg font-bold text-[var(--tc-text)] flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-[var(--tc-accent-cyan)] shrink-0" />
                  <span>{t.resetTitle}</span>
                </h2>
                {resetStep === 1 && (
                  <p className="mt-1 text-xs text-[var(--tc-text-muted)] leading-relaxed">{t.resetStep1Hint}</p>
                )}
              </div>

              {resetStep === 1 && (
                <form onSubmit={handleRequestResetCode} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                      {t.phoneLabel}
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="tel"
                        autoComplete="tel"
                        required
                        value={resetPhone}
                        onChange={(e) => setResetPhone(e.target.value)}
                        placeholder={t.phonePlaceholder}
                        className="w-full min-h-[48px] pl-10 pr-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm font-mono-tabular text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)]"
                      />
                    </div>
                  </div>

                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-2xl bg-red-500/12 border border-red-500/35 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-200"
                    >
                      {errorMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading || cooldownSec > 0}
                    className="w-full min-h-[48px] rounded-2xl tc-gradient-bg tc-shadow-glow tc-press disabled:opacity-60 text-white text-sm font-bold whitespace-nowrap cursor-pointer"
                  >
                    {loading
                      ? '...'
                      : cooldownSec > 0
                        ? `${t.resendInSeconds} ${cooldownSec}${t.secondsShort}`
                        : t.sendCodeButton}
                  </button>
                </form>
              )}

              {resetStep === 2 && (
                <form onSubmit={handleVerifyResetCode} className="space-y-4">
                  <div className="rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] px-3.5 py-2.5 text-xs text-[var(--tc-text)] leading-relaxed">
                    {t.codeSentNotice}
                  </div>

                  {devPreviewCode && (
                    <div
                      role="status"
                      className="rounded-2xl bg-emerald-500/12 border border-emerald-500/35 px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">
                          {t.devSmsPreviewTitle}
                        </div>
                        <div className="text-base font-bold font-mono-tabular tracking-widest text-[var(--tc-text)] mt-0.5">
                          {devPreviewCode}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setResetCode(devPreviewCode)}
                        className="min-h-[38px] px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-800 dark:text-emerald-100 text-xs font-semibold whitespace-nowrap cursor-pointer tc-press"
                      >
                        {devPreviewCode}
                      </button>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                      {t.smsCodeLabel}
                    </label>
                    <div className="relative">
                      <MessageSquareCode className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        required
                        value={resetCode}
                        onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder={t.smsCodePlaceholder}
                        className="w-full min-h-[48px] pl-10 pr-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-base font-mono-tabular tracking-[0.25em] text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)]"
                      />
                    </div>
                  </div>

                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-2xl bg-red-500/12 border border-red-500/35 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-200"
                    >
                      {errorMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[48px] rounded-2xl tc-gradient-bg tc-shadow-glow tc-press disabled:opacity-60 text-white text-sm font-bold whitespace-nowrap cursor-pointer"
                  >
                    {loading ? '...' : t.verifyCodeButton}
                  </button>

                  <button
                    type="button"
                    disabled={loading || cooldownSec > 0}
                    onClick={() => handleRequestResetCode()}
                    className="w-full min-h-[44px] rounded-2xl bg-[var(--tc-surface-2)] hover:opacity-90 disabled:opacity-50 text-xs font-semibold text-[var(--tc-accent-cyan)] transition-opacity whitespace-nowrap cursor-pointer tc-press"
                  >
                    {cooldownSec > 0
                      ? `${t.resendInSeconds} ${cooldownSec}${t.secondsShort}`
                      : t.resendCodeButton}
                  </button>
                </form>
              )}

              {resetStep === 3 && (
                <form onSubmit={handleConfirmNewPassword} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                      {t.newPasswordLabel}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder={t.passwordPlaceholder}
                        className="w-full min-h-[48px] pl-10 pr-12 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((prev) => !prev)}
                        className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] cursor-pointer tc-press"
                        aria-label="Toggle password visibility"
                      >
                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                      {t.confirmPasswordLabel}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder={t.passwordPlaceholder}
                        className="w-full min-h-[48px] pl-10 pr-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)]"
                      />
                    </div>
                  </div>

                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-2xl bg-red-500/12 border border-red-500/35 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-200"
                    >
                      {errorMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[48px] rounded-2xl tc-gradient-bg tc-shadow-glow tc-press disabled:opacity-60 text-white text-sm font-bold whitespace-nowrap cursor-pointer"
                  >
                    {loading ? '...' : t.saveNewPasswordButton}
                  </button>
                </form>
              )}
            </div>
          )}
          </div>

          {!isStandalone && (
            <button
              type="button"
              onClick={() => void handleDownloadAppClick()}
              className="mt-3 w-full max-w-md lg:max-w-none mx-auto min-h-[44px] px-4 rounded-2xl bg-[var(--tc-surface)] border border-[var(--tc-border)] hover:border-[var(--tc-accent-cyan)] text-xs font-bold text-[var(--tc-accent-cyan)] flex items-center justify-center gap-2 cursor-pointer tc-press tc-shadow-card"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>{t.installAppButton}</span>
            </button>
          )}
        </div>
      </div>

      <footer className="relative z-10 w-full max-w-5xl mx-auto text-center space-y-1.5 pt-4 pb-2">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs">
          <button
            type="button"
            onClick={() => setLegalModalTab('privacy')}
            className="text-[var(--tc-text-muted)] hover:text-[var(--tc-accent-cyan)] underline-offset-2 hover:underline cursor-pointer"
          >
            {t.privacyPolicyLink}
          </button>
          <span className="text-[var(--tc-text-subtle)]">·</span>
          <button
            type="button"
            onClick={() => setLegalModalTab('terms')}
            className="text-[var(--tc-text-muted)] hover:text-[var(--tc-accent-cyan)] underline-offset-2 hover:underline cursor-pointer"
          >
            {t.termsOfServiceLink}
          </button>
          <span className="text-[var(--tc-text-subtle)]">·</span>
          <button
            type="button"
            onClick={() => setLegalModalTab('delete-account')}
            className="text-[var(--tc-text-muted)] hover:text-rose-500 underline-offset-2 hover:underline cursor-pointer"
          >
            {t.deleteAccountLink}
          </button>
        </div>
        <div className="text-xs text-[var(--tc-text-subtle)]">
          Taj Chat · Русский / Тоҷикӣ / English / 中文
        </div>
      </footer>

      {legalModalTab && (
        <LegalDocsView
          mode="modal"
          initialTab={legalModalTab}
          lang={lang}
          onChangeLang={onChangeLang}
          t={t}
          currentUser={null}
          onAccountDeleted={() => {
            setSuccessMsg(t.deleteAccountSuccess);
          }}
          onClose={() => setLegalModalTab(null)}
        />
      )}
      <InstallAppModal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        t={t}
        isIOS={isIOS}
        isAndroid={isAndroid}
        canInstallNative={canInstallNative}
        onPromptInstall={promptInstall}
      />
    </div>
  );
}
