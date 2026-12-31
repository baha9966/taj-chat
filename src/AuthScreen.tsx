import { ArrowLeft, CheckCircle2, Download, Eye, EyeOff, KeyRound, Lock, MessageSquareCode, Phone } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ApiError,
  completePhoneSignup,
  confirmPasswordReset,
  loginUser,
  registerUser,
  requestPasswordResetCode,
  requestPhoneLoginCode,
  verifyPasswordResetCode,
  verifyPhoneLoginCode,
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
  const [mode, setMode] = useState<'phone-otp' | 'password' | 'register'>('phone-otp');
  const [otpStep, setOtpStep] = useState<'phone' | 'code' | 'name'>('phone');
  const [phone, setPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpCooldownSec, setOtpCooldownSec] = useState(0);
  const [otpDevCode, setOtpDevCode] = useState('');
  const [signupTicket, setSignupTicket] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [smsNotConfigured, setSmsNotConfigured] = useState(false);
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
  const [acceptedOffer, setAcceptedOffer] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const { isStandalone, isIOS, isAndroid, canInstallNative, promptInstall } = usePWAInstall();
  const errorAlertRef = useRef<HTMLDivElement | null>(null);
  const submitInFlightRef = useRef(false);

  const handleDownloadAppClick = async () => {
    if (canInstallNative) {
      const accepted = await promptInstall();
      if (accepted) return;
    }
    setInstallModalOpen(true);
  };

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

  useEffect(() => {
    if (otpCooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setOtpCooldownSec((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpCooldownSec]);

  const copy =
    lang === 'tj'
      ? {
          title: 'Вуруд бо рақами телефон',
          subtitle: 'Бе логин ва бе парол — танҳо рақам ва коди тасдиқ.',
          sendCode: 'Гирифтани код',
          codeLabel: 'Коди 6-рақама аз SMS',
          codeHint: 'Кодро ба рақами зерин фиристодем:',
          changePhone: 'Иваз кардани рақам',
          resendCode: 'Дубора фиристодан',
          resendIn: 'Дубора баъд аз',
          verifyLogin: 'Ворид шудан',
          nameTitle: 'Номи шумо',
          nameSubtitle: 'Ин рақам нав аст. Танҳо номи худро нависед.',
          startChat: 'Оғози гуфтугӯ',
          usePasswordFallback: 'Вуруд бо рақам ва парол',
          usePhoneOtp: 'Вуруд танҳо бо рақам (бе парол)',
          smsNotConfigured:
            'SMS-шлюз дар сервер ҳанӯз танзим нашудааст. Бо рақам ва парол ворид шавед ё калиди SMS-ро илова кунед.',
          devCodeLabel: 'Коди санҷишӣ (dev):',
        }
      : lang === 'en'
        ? {
            title: 'Sign in with phone number',
            subtitle: 'No username and no password — just your phone number and a one-time code.',
            sendCode: 'Get code',
            codeLabel: '6-digit verification code',
            codeHint: 'We sent a code to:',
            changePhone: 'Change number',
            resendCode: 'Resend code',
            resendIn: 'Resend in',
            verifyLogin: 'Continue',
            nameTitle: 'Your name',
            nameSubtitle: 'This phone number is new. Just enter your display name.',
            startChat: 'Start chatting',
            usePasswordFallback: 'Sign in with phone and password',
            usePhoneOtp: 'Sign in with phone number only',
            smsNotConfigured:
              'SMS gateway is not configured on this server yet. Please sign in with your phone and password or configure an SMS provider.',
            devCodeLabel: 'Test code (dev):',
          }
        : lang === 'zh'
          ? {
              title: '手机号验证码登录',
              subtitle: '无需用户名和密码，只需输入手机号和验证码。',
              sendCode: '获取验证码',
              codeLabel: '6位验证码',
              codeHint: '验证码已发送至：',
              changePhone: '更换号码',
              resendCode: '重新发送',
              resendIn: '重新发送倒计时',
              verifyLogin: '登录',
              nameTitle: '您的名字',
              nameSubtitle: '该手机号为新账号，请输入昵称即可开始使用。',
              startChat: '开始聊天',
              usePasswordFallback: '使用手机号和密码登录',
              usePhoneOtp: '仅用手机号验证码登录',
              smsNotConfigured: '服务器尚未配置短信通道，请使用手机号和密码登录，或先配置短信服务。',
              devCodeLabel: '测试验证码 (dev)：',
            }
          : {
              title: 'Вход по номеру телефона',
              subtitle: 'Без логина и без пароля — просто введите номер и код подтверждения.',
              sendCode: 'Получить код',
              codeLabel: '6-значный код из SMS',
              codeHint: 'Код отправлен на номер:',
              changePhone: 'Изменить номер',
              resendCode: 'Отправить снова',
              resendIn: 'Повторно через',
              verifyLogin: 'Войти',
              nameTitle: 'Ваше имя',
              nameSubtitle: 'Этот номер новый — просто укажите имя, чтобы начать общение.',
              startChat: 'Начать общение',
              usePasswordFallback: 'Войти по номеру и паролю',
              usePhoneOtp: 'Войти только по номеру (без пароля)',
              smsNotConfigured:
                'SMS-шлюз на сервере ещё не настроен. Войдите по номеру и паролю или добавьте ключ SMS-провайдера.',
              devCodeLabel: 'Код для проверки (dev):',
            };

  function mapApiError(err: unknown): string {
    if (err instanceof ApiError) {
      if (err.code === 'SMS_NOT_CONFIGURED') {
        setSmsNotConfigured(true);
        return copy.smsNotConfigured;
      }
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
    const maybePhone = normalizePhone(phone);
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
    setMode('phone-otp');
    setOtpStep('phone');
    setResetCode('');
    setResetToken('');
    setNewPassword('');
    setConfirmPassword('');
    setDevPreviewCode('');
    setPassword('');
    setErrorMsg('');
    setSuccessMsg(successText);
  }

  async function handleRequestPhoneCode(e?: FormEvent) {
    if (e) e.preventDefault();
    if (submitInFlightRef.current) return;
    setErrorMsg('');
    setSuccessMsg('');
    setSmsNotConfigured(false);

    const normalized = normalizePhone(phone);
    if (!normalized) {
      setErrorMsg(t.errors.INVALID_PHONE);
      return;
    }

    submitInFlightRef.current = true;
    setLoading(true);
    try {
      const res = await requestPhoneLoginCode(normalized);
      setPhone(normalized);
      setOtpCode('');
      setOtpCooldownSec(res.cooldownSec || 60);
      setOtpDevCode(res.devPreviewCode || '');
      setOtpStep('code');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'COOLDOWN_ACTIVE' && err.retryAfterSec) {
        setOtpCooldownSec(err.retryAfterSec);
      }
      setErrorMsg(mapApiError(err));
    } finally {
      submitInFlightRef.current = false;
      setLoading(false);
    }
  }

  async function handleVerifyPhoneCode(e: FormEvent) {
    e.preventDefault();
    if (submitInFlightRef.current) return;
    setErrorMsg('');
    setSuccessMsg('');

    const normalized = normalizePhone(phone);
    const cleanCode = otpCode.replace(/\D/g, '');
    if (!normalized) {
      setErrorMsg(t.errors.INVALID_PHONE);
      return;
    }
    if (cleanCode.length !== 6) {
      setErrorMsg(t.errors.INVALID_CODE);
      return;
    }

    submitInFlightRef.current = true;
    setLoading(true);
    try {
      const res = await verifyPhoneLoginCode(normalized, cleanCode);
      if ('needsProfile' in res && res.needsProfile) {
        setSignupTicket(res.signupTicket);
        setDisplayName('');
        setOtpStep('name');
        return;
      }
      if ('user' in res && res.user) {
        onAuthenticated(res.user);
      }
    } catch (err) {
      setErrorMsg(mapApiError(err));
    } finally {
      submitInFlightRef.current = false;
      setLoading(false);
    }
  }

  async function handleCompletePhoneSignup(e: FormEvent) {
    e.preventDefault();
    if (submitInFlightRef.current) return;
    setErrorMsg('');
    const cleanName = displayName.trim();
    if (cleanName.length < 1 || cleanName.length > 60) {
      setErrorMsg(t.errors.INVALID_DISPLAY_NAME);
      return;
    }
    if (!acceptedOffer) {
      setErrorMsg(t.errors.OFFER_REQUIRED);
      return;
    }

    submitInFlightRef.current = true;
    setLoading(true);
    try {
      const res = await completePhoneSignup({
        signupTicket,
        displayName: cleanName,
        acceptedOffer: true,
      });
      onAuthenticated(res.user);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'CODE_EXPIRED') {
        setOtpStep('phone');
        setSignupTicket('');
      }
      setErrorMsg(mapApiError(err));
    } finally {
      submitInFlightRef.current = false;
      setLoading(false);
    }
  }

  async function handleRegisterSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitInFlightRef.current) return;
    setErrorMsg('');
    setSuccessMsg('');

    const normalized = normalizePhone(phone);
    if (!normalized) {
      setErrorMsg(t.errors.INVALID_PHONE);
      return;
    }
    const cleanDisplayName = displayName.trim();
    if (cleanDisplayName.length < 1 || cleanDisplayName.length > 60) {
      setErrorMsg(t.errors.INVALID_DISPLAY_NAME);
      return;
    }
    if (password.length < 6 || password.length > 128) {
      setErrorMsg(t.errors.INVALID_PASSWORD);
      return;
    }
    if (!acceptedOffer) {
      setErrorMsg(t.errors.OFFER_REQUIRED);
      return;
    }

    submitInFlightRef.current = true;
    setLoading(true);
    try {
      const res = await registerUser({
        displayName: cleanDisplayName,
        phone: normalized,
        password,
        acceptedOffer: true,
      });
      onAuthenticated(res.user);
    } catch (err) {
      setErrorMsg(mapApiError(err));
    } finally {
      submitInFlightRef.current = false;
      setLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitInFlightRef.current) return;
    setErrorMsg('');
    setSuccessMsg('');

    const normalized = normalizePhone(phone);
    if (!normalized) {
      setErrorMsg(t.errors.INVALID_PHONE);
      return;
    }
    if (!password) {
      setErrorMsg(t.errors.MISSING_CREDENTIALS);
      return;
    }

    submitInFlightRef.current = true;
    setLoading(true);
    try {
      const res = await loginUser({ identifier: normalized, password });
      onAuthenticated(res.user);
    } catch (err) {
      setErrorMsg(mapApiError(err));
    } finally {
      submitInFlightRef.current = false;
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
      setPhone(resetPhone);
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
              className="min-h-[36px] px-3 rounded-xl bg-[var(--tc-surface)] border border-[var(--tc-border)] hover:border-[var(--tc-accent-cyan)] text-xs font-semibold text-[var(--tc-accent-cyan)] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tc-press"
              title={t.installAppButton}
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{t.installAppButton}</span>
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
            <div key={`${mode}-${otpStep}`} className="tc-screen-enter space-y-5">
              {/* Top Segmented Tabs: Login / Register */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)]">
                <button
                  type="button"
                  onClick={() => {
                    setMode('phone-otp');
                    setOtpStep('phone');
                    setErrorMsg('');
                    setSuccessMsg('');
                    setSmsNotConfigured(false);
                  }}
                  className={`min-h-[42px] px-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer tc-press ${
                    mode !== 'register'
                      ? 'tc-gradient-bg text-white tc-shadow-glow'
                      : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
                  }`}
                >
                  {t.loginTab}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMsg('');
                    setSuccessMsg('');
                    setSmsNotConfigured(false);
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

              <div className="space-y-1">
                <h2 className="font-display text-xl font-extrabold text-[var(--tc-text)]">
                  {mode === 'register'
                    ? t.registerTab
                    : mode === 'phone-otp' && otpStep === 'name'
                      ? copy.nameTitle
                      : copy.title}
                </h2>
                <p className="text-xs text-[var(--tc-text-muted)] leading-relaxed">
                  {mode === 'register'
                    ? t.phoneHint
                    : mode === 'phone-otp' && otpStep === 'name'
                      ? copy.nameSubtitle
                      : copy.subtitle}
                </p>
              </div>

              {successMsg && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-2xl bg-emerald-500/12 border border-emerald-500/35 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-200"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500 dark:text-emerald-400" />
                  <span>{successMsg}</span>
                </div>
              )}

              {mode === 'phone-otp' && otpStep === 'phone' && (
                <form onSubmit={handleRequestPhoneCode} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                      {t.phoneLabel}
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        required
                        autoFocus
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={t.phonePlaceholder}
                        className="w-full min-h-[50px] pl-10 pr-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-base font-medium text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)] transition-colors"
                      />
                    </div>
                  </div>

                  {errorMsg && (
                    <div
                      ref={errorAlertRef}
                      role="alert"
                      className="rounded-2xl bg-red-500/12 border border-red-500/35 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-200 space-y-2"
                    >
                      <p>{errorMsg}</p>
                      {smsNotConfigured && (
                        <button
                          type="button"
                          onClick={() => {
                            setMode('password');
                            setErrorMsg('');
                            setSmsNotConfigured(false);
                          }}
                          className="text-xs font-bold underline underline-offset-2 text-[var(--tc-accent-cyan)] cursor-pointer"
                        >
                          {copy.usePasswordFallback}
                        </button>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[50px] rounded-2xl tc-gradient-bg tc-shadow-glow tc-press disabled:opacity-60 text-white text-sm font-bold whitespace-nowrap cursor-pointer"
                  >
                    {loading ? '...' : copy.sendCode}
                  </button>
                </form>
              )}

              {mode === 'phone-otp' && otpStep === 'code' && (
                <form onSubmit={handleVerifyPhoneCode} className="space-y-4">
                  <div className="flex items-center justify-between gap-2 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] px-3.5 py-2.5">
                    <div className="min-w-0">
                      <div className="text-[11px] text-[var(--tc-text-subtle)]">{copy.codeHint}</div>
                      <div className="text-sm font-bold font-mono-tabular text-[var(--tc-text)] truncate">
                        {phone}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpStep('phone');
                        setOtpCode('');
                        setOtpDevCode('');
                        setErrorMsg('');
                      }}
                      className="text-xs font-semibold text-[var(--tc-accent-cyan)] hover:opacity-80 shrink-0 cursor-pointer"
                    >
                      {copy.changePhone}
                    </button>
                  </div>

                  {otpDevCode && (
                    <div className="rounded-2xl tc-gradient-soft border border-[var(--tc-border-strong)] px-3.5 py-2.5 text-xs text-[var(--tc-text)] flex items-center justify-between gap-2">
                      <span>{copy.devCodeLabel}</span>
                      <span className="font-mono-tabular font-extrabold tracking-widest text-sm text-[var(--tc-accent-cyan)]">
                        {otpDevCode}
                      </span>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                      {copy.codeLabel}
                    </label>
                    <div className="relative">
                      <MessageSquareCode className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        required
                        autoFocus
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="000000"
                        className="w-full min-h-[50px] pl-10 pr-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-lg font-bold font-mono-tabular tracking-[0.28em] text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)] transition-colors"
                      />
                    </div>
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
                    className="w-full min-h-[50px] rounded-2xl tc-gradient-bg tc-shadow-glow tc-press disabled:opacity-60 text-white text-sm font-bold whitespace-nowrap cursor-pointer"
                  >
                    {loading ? '...' : copy.verifyLogin}
                  </button>

                  <div className="text-center">
                    <button
                      type="button"
                      disabled={otpCooldownSec > 0 || loading}
                      onClick={() => void handleRequestPhoneCode()}
                      className="text-xs font-semibold text-[var(--tc-accent-cyan)] disabled:text-[var(--tc-text-subtle)] cursor-pointer disabled:cursor-default"
                    >
                      {otpCooldownSec > 0
                        ? `${copy.resendIn} ${otpCooldownSec}${t.secondsShort}`
                        : copy.resendCode}
                    </button>
                  </div>
                </form>
              )}

              {mode === 'phone-otp' && otpStep === 'name' && (
                <form onSubmit={handleCompletePhoneSignup} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                      {t.displayNameLabel}
                    </label>
                    <input
                      type="text"
                      required
                      autoFocus
                      maxLength={60}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={t.displayNamePlaceholder}
                      className="w-full min-h-[50px] px-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)] transition-colors"
                    />
                  </div>

                  <div className="flex items-start gap-2.5 rounded-2xl bg-[var(--tc-surface-2)]/55 border border-[var(--tc-border)] p-3 text-xs text-[var(--tc-text-muted)] leading-relaxed">
                    <input
                      id="tc-offer-otp"
                      type="checkbox"
                      checked={acceptedOffer}
                      onChange={(e) => {
                        setAcceptedOffer(e.target.checked);
                        if (e.target.checked && errorMsg === t.errors.OFFER_REQUIRED) {
                          setErrorMsg('');
                        }
                      }}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[var(--tc-accent-cyan)] cursor-pointer"
                    />
                    <div className="min-w-0">
                      <label htmlFor="tc-offer-otp" className="cursor-pointer select-none">
                        {lang === 'tj'
                          ? 'Ман бо '
                          : lang === 'en'
                            ? 'I accept the '
                            : lang === 'zh'
                              ? '我同意'
                              : 'Я принимаю '}
                      </label>
                      <button
                        type="button"
                        onClick={() => setLegalModalTab('offer')}
                        className="font-semibold text-[var(--tc-accent-cyan)] underline underline-offset-2 hover:opacity-80 cursor-pointer"
                      >
                        {t.offerLink}
                      </button>
                      <span>{lang === 'zh' ? '、' : ', '}</span>
                      <button
                        type="button"
                        onClick={() => setLegalModalTab('terms')}
                        className="font-semibold text-[var(--tc-accent-cyan)] underline underline-offset-2 hover:opacity-80 cursor-pointer"
                      >
                        {t.termsOfServiceLink}
                      </button>
                      <span>
                        {lang === 'tj'
                          ? ' ва '
                          : lang === 'en'
                            ? ' and '
                            : lang === 'zh'
                              ? '及'
                              : ' и '}
                      </span>
                      <button
                        type="button"
                        onClick={() => setLegalModalTab('privacy')}
                        className="font-semibold text-[var(--tc-accent-cyan)] underline underline-offset-2 hover:opacity-80 cursor-pointer"
                      >
                        {t.privacyPolicyLink}
                      </button>
                      {lang === 'tj' ? ' розиам.' : lang === 'zh' ? '。' : '.'}
                    </div>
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
                    className="w-full min-h-[50px] rounded-2xl tc-gradient-bg tc-shadow-glow tc-press disabled:opacity-60 text-white text-sm font-bold whitespace-nowrap cursor-pointer"
                  >
                    {loading ? '...' : copy.startChat}
                  </button>
                </form>
              )}

              {mode === 'password' && (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                      {t.phoneLabel}
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={t.phonePlaceholder}
                        className="w-full min-h-[48px] pl-10 pr-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)] transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                      {t.passwordLabel}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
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

                    <div className="mt-1.5 flex justify-end">
                      <button
                        type="button"
                        onClick={openResetFlow}
                        className="min-h-[40px] px-1 text-xs font-semibold text-[var(--tc-accent-cyan)] hover:opacity-80 transition-opacity cursor-pointer whitespace-nowrap"
                      >
                        {t.forgotPasswordLink}
                      </button>
                    </div>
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
                    {loading ? '...' : t.loginButton}
                  </button>
                </form>
              )}

              {mode === 'register' && (
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                      {t.phoneLabel}
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        required
                        autoFocus
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={t.phonePlaceholder}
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
                      maxLength={60}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={t.displayNamePlaceholder}
                      className="w-full min-h-[48px] px-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] placeholder:text-[var(--tc-text-subtle)] focus:outline-none focus:border-[var(--tc-accent-cyan)] focus:ring-2 focus:ring-[var(--tc-accent-cyan-soft)] transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                      {t.passwordLabel}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        minLength={6}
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
                  </div>

                  <div className="flex items-start gap-2.5 rounded-2xl bg-[var(--tc-surface-2)]/55 border border-[var(--tc-border)] p-3 text-xs text-[var(--tc-text-muted)] leading-relaxed">
                    <input
                      id="tc-offer-register"
                      type="checkbox"
                      checked={acceptedOffer}
                      onChange={(e) => {
                        setAcceptedOffer(e.target.checked);
                        if (e.target.checked && errorMsg === t.errors.OFFER_REQUIRED) {
                          setErrorMsg('');
                        }
                      }}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[var(--tc-accent-cyan)] cursor-pointer"
                    />
                    <div className="min-w-0">
                      <label htmlFor="tc-offer-register" className="cursor-pointer select-none">
                        {lang === 'tj'
                          ? 'Ман бо '
                          : lang === 'en'
                            ? 'I accept the '
                            : lang === 'zh'
                              ? '我同意'
                              : 'Я принимаю '}
                      </label>
                      <button
                        type="button"
                        onClick={() => setLegalModalTab('offer')}
                        className="font-semibold text-[var(--tc-accent-cyan)] underline underline-offset-2 hover:opacity-80 cursor-pointer"
                      >
                        {t.offerLink}
                      </button>
                      <span>{lang === 'zh' ? '、' : ', '}</span>
                      <button
                        type="button"
                        onClick={() => setLegalModalTab('terms')}
                        className="font-semibold text-[var(--tc-accent-cyan)] underline underline-offset-2 hover:opacity-80 cursor-pointer"
                      >
                        {t.termsOfServiceLink}
                      </button>
                      <span>
                        {lang === 'tj'
                          ? ' ва '
                          : lang === 'en'
                            ? ' and '
                            : lang === 'zh'
                              ? '及'
                              : ' и '}
                      </span>
                      <button
                        type="button"
                        onClick={() => setLegalModalTab('privacy')}
                        className="font-semibold text-[var(--tc-accent-cyan)] underline underline-offset-2 hover:opacity-80 cursor-pointer"
                      >
                        {t.privacyPolicyLink}
                      </button>
                      {lang === 'tj' ? ' розиам.' : lang === 'zh' ? '。' : '.'}
                    </div>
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
                    {loading ? '...' : t.registerButton}
                  </button>
                </form>
              )}

              {mode !== 'register' && (
                <div className="pt-2 border-t border-[var(--tc-border)] text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setMode((prev) => (prev === 'phone-otp' ? 'password' : 'phone-otp'));
                      setOtpStep('phone');
                      setErrorMsg('');
                      setSuccessMsg('');
                    }}
                    className="min-h-[38px] px-2 text-xs font-semibold text-[var(--tc-text-muted)] hover:text-[var(--tc-accent-cyan)] transition-colors cursor-pointer"
                  >
                    {mode === 'phone-otp' ? copy.usePasswordFallback : copy.usePhoneOtp}
                  </button>
                </div>
              )}
            </div>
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
          {!isStandalone && (
            <div className="pt-4 mt-4 border-t border-[var(--tc-border)]">
              <button
                type="button"
                onClick={() => void handleDownloadAppClick()}
                className="w-full min-h-[44px] rounded-2xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] hover:border-[var(--tc-accent-cyan)] text-xs font-bold text-[var(--tc-accent-cyan)] flex items-center justify-center gap-2 cursor-pointer tc-press"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>{t.installAppButton}</span>
              </button>
            </div>
          )}
          </div>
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
            onClick={() => setLegalModalTab('offer')}
            className="text-[var(--tc-text-muted)] hover:text-[var(--tc-accent-cyan)] underline-offset-2 hover:underline cursor-pointer"
          >
            {t.offerLink}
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
