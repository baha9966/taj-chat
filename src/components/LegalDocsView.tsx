import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  FileText,
  Lock,
  ShieldCheck,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  ApiError,
  deleteMyAccount,
  fetchReleaseConfig,
  loginUser,
  setAuthToken,
} from '../api/client';
import type { TranslationDict } from '../i18n/translations';
import type { Language, SelfUser } from '../types';
import { clearSavedPin } from './PinLockModal';
import { TajChatLogo } from './TajChatLogo';
import { clearSavedPasskey } from '../utils/webauthn';

export type LegalDocTab = 'privacy' | 'terms' | 'delete-account';

interface LegalDocsViewProps {
  mode: 'page' | 'modal';
  initialTab?: LegalDocTab;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  t: TranslationDict;
  currentUser: SelfUser | null;
  onAccountDeleted: () => void;
  onClose: () => void;
}

interface DocSection {
  heading: string;
  body: string[];
}

function getPrivacyContent(lang: Language, supportEmail: string): {
  title: string;
  updated: string;
  sections: DocSection[];
} {
  if (lang === 'en') {
    return {
      title: 'Taj Chat Privacy Policy (Republic of Tajikistan)',
      updated: 'Effective Date: December 7, 2026',
      sections: [
        {
          heading: '1. General Provisions & Legal Basis',
          body: [
            'This Privacy Policy governs the processing and protection of personal data of Taj Chat users in accordance with the Constitution of the Republic of Tajikistan (Article 23 on secrecy of correspondence and communications), the Law of the Republic of Tajikistan "On Personal Data Protection", the Law of the Republic of Tajikistan "On Information", and the Law of the Republic of Tajikistan "On Information Protection".',
            'By registering an account and using Taj Chat, you provide free, informed consent to the processing of your personal data strictly for the purposes of messaging, voice/video calls, and account security.',
          ],
        },
        {
          heading: '2. Personal Data We Process',
          body: [
            'Account data: username, display name, optional bio, avatar, and normalized phone number used for authentication, password recovery, and phone-number contact discovery (only when enabled in privacy settings).',
            'Communications & media: text messages, replies, reactions, voice messages, circular video notes, custom stickers, polls, scheduled messages, files, and geolocation pins delivered exclusively to participants of your chosen chats.',
            'Technical & session metadata: active device session labels, masked IP hints, timestamps of last activity (for session security management), language/appearance settings, feedback submissions, and Web Push tokens upon your explicit permission.',
          ],
        },
        {
          heading: '3. Secrecy of Correspondence & Device Permissions',
          body: [
            'Secrecy of private correspondence, voice and video calls is protected in accordance with Article 23 of the Constitution of the Republic of Tajikistan.',
            'Camera & Microphone: accessed strictly during active audio/video calls, voice or video note recording, or media/sticker capture.',
            'Location: accessed only when you explicitly choose to share a location pin in a chat.',
            'Biometrics / Passkeys: verified locally on your device via WebAuthn/Passkey APIs; raw biometric templates are never sent to Taj Chat servers.',
          ],
        },
        {
          heading: '4. Protection, Optional Cloud Sync & AI Summary',
          body: [
            'Taj Chat applies transport encryption (HTTPS/WSS), cryptographic password hashing, rate limiting, and active session controls allowing you to terminate other sessions at any time.',
            'Optional AI Conversation Summary processes only the recent or unread messages you explicitly choose to summarize. Optional Google Cloud Sync activates only when you sign in to sync your UI preferences.',
            'Disclosure of data to third parties is not permitted except as directly required to deliver communications or upon lawful request of authorized state bodies of the Republic of Tajikistan in the manner prescribed by law.',
          ],
        },
        {
          heading: '5. Data Subject Rights & Deletion (RT Law)',
          body: [
            'Under the Law of the Republic of Tajikistan "On Personal Data Protection", you have the right to access your data, rectify inaccuracies, restrict contact search visibility, configure disappearing message timers, withdraw consent, and demand deletion.',
            'You can permanently delete your account and personal data at any time in Profile → Legal & Account Deletion or via /delete-account.',
            `Privacy & Data Protection Contact: ${supportEmail}`,
          ],
        },
      ],
    };
  }
  if (lang === 'tj') {
    return {
      title: 'Сиёсати махфияти Taj Chat (Ҷумҳурии Тоҷикистон)',
      updated: 'Санаи эътибор: 7 декабри 2026',
      sections: [
        {
          heading: '1. Муқаррароти умумӣ ва асоси қонунӣ',
          body: [
            'Сиёсати махфияти мазкур тартиби коркард ва ҳифзи маълумоти шахсии корбарони Taj Chat-ро мутобиқи Конститутсияи Ҷумҳурии Тоҷикистон (моддаи 23 дар бораи махфияти муросилот ва гуфтугӯҳо), Қонуни Ҷумҳурии Тоҷикистон «Дар бораи ҳифзи маълумоти шахсӣ», Қонуни Ҷумҳурии Тоҷикистон «Дар бораи иттилоот» ва Қонуни Ҷумҳурии Тоҷикистон «Дар бораи ҳифзи иттилоот» танзим мекунад.',
            'Бо бақайдгирӣ ва истифодаи барнома шумо розигии огоҳонаи худро барои коркарди маълумоти шахсӣ танҳо бо мақсади пешниҳоди хизматрасонии муошират ва амнияти ҳисоб медиҳед.',
          ],
        },
        {
          heading: '2. Кадом маълумот коркард мешавад',
          body: [
            'Маълумоти ҳисоб: номи корбар, номи намоишӣ, био, аватар ва рақами телефон барои воридшавӣ, барқароркунии рамз ва ҷустуҷӯи тамосҳо (танҳо бо иҷозати шумо дар танзимоти махфият).',
            'Муошират ва медиа: паёмҳои матнӣ, паёмҳои овозӣ, видео-кружочекҳо, стикерҳои шахсӣ, аксҳо, файлҳо, пурсишҳо ва маконҳо танҳо барои расонидан ба иштирокчиёни суҳбат.',
            'Маълумоти техникӣ ва сессияҳо: номи дастгоҳ ва қисми суроғаи IP барои идоракунии сессияҳои фаъол, муроҷиатҳо ба дастгирӣ, танзимоти забон ва нишонаҳои Web Push бо розигии шумо.',
          ],
        },
        {
          heading: '3. Махфияти муросилот ва иҷозатҳои дастгоҳ',
          body: [
            'Махфияти муросилоти шахсӣ, зангҳои овозӣ ва видеоӣ тибқи моддаи 23 Конститутсияи Ҷумҳурии Тоҷикистон ҳифз карда мешавад.',
            'Камера ва микрофон: танҳо ҳангоми зангҳо, сабти паёмҳои овозӣ/видеоӣ ё сохтани стикер истифода мешаванд.',
            'Макон ва биометрия: макон танҳо бо ирсоли бевоситаи шумо дастрас мегардад; биометрия (Passkey) танҳо дар дастгоҳи шумо коркард шуда, ба сервер фиристода намешавад.',
          ],
        },
        {
          heading: '4. Ҳифзи маълумот ва пешниҳод ба мақомоти ваколатдор',
          body: [
            'Барои ҳифзи маълумот рамзгузории интиқол (HTTPS/WSS), хэшкунии рамзҳо ва имконияти қатъи дигар сессияҳои фаъол дар танзимот истифода мешавад.',
            'Пешниҳоди маълумот ба шахсони сеюм манъ аст, ба истиснои ҳолатҳое, ки бевосита қонунгузории Ҷумҳурии Тоҷикистон бо тартиби муқаррарнамудаи қонун пешбинӣ намудааст.',
          ],
        },
        {
          heading: '5. Ҳуқуқҳои субъекти маълумот ва нест кардани ҳисоб',
          body: [
            'Мутобиқи Қонуни ҶТ «Дар бораи ҳифзи маълумоти шахсӣ», шумо ҳуқуқ доред маълумоти худро бинед, ислоҳ кунед, худнестшавии паёмҳоро фаъол созед ва ҳисоби худро тавассути Профил ё /delete-account пурра нест намоед.',
            `Суроғаи тамос оид ба маълумоти шахсӣ: ${supportEmail}`,
          ],
        },
      ],
    };
  }
  if (lang === 'zh') {
    return {
      title: 'Taj Chat 隐私政策（塔吉克斯坦共和国法律）',
      updated: '生效日期：2026年12月7日',
      sections: [
        {
          heading: '1. 总则与法律依据',
          body: [
            '本隐私政策依据《塔吉克斯坦共和国宪法》（第23条关于通信秘密的规定）、《塔吉克斯坦共和国个人数据保护法》、《塔吉克斯坦共和国信息法》及《信息保护法》制定。',
            '注册并使用 Taj Chat 即表示您知情并同意我们仅为提供即时通讯、音视频通话及账号安全保障之目的处理您的个人数据。',
          ],
        },
        {
          heading: '2. 收集的信息范围',
          body: [
            '账号信息：用户名、昵称、简介、头像及手机号，用于登录验证、找回密码和手机号查找（仅在您开启隐私权限时生效）。',
            '通信内容：文字消息、语音消息、圆形视频消息、自定义贴纸、图片、文件、位置和投票，仅向指定会话成员投递。',
            '会话与技术信息：活跃设备名称与脱敏 IP 提示（用于设备会话管理）、语言与主题偏好、意见反馈记录及您授权开启的推送令牌。',
          ],
        },
        {
          heading: '3. 通信秘密与设备权限',
          body: [
            '您的通信与通话秘密受《塔吉克斯坦共和国宪法》第23条保护。相机和麦克风仅在通话、录制语音/视频消息或制作贴纸时调用；位置仅在您主动发送时获取；生物识别通过本地 WebAuthn 验证，不上传原始生物特征。',
          ],
        },
        {
          heading: '4. 数据安全与注销权利',
          body: [
            '我们采用传输加密（HTTPS/WSS）、密码哈希与活跃会话管理机制。除塔吉克斯坦共和国法律明确规定的法定情形外，不会向第三方披露用户数据。',
            '根据《个人数据保护法》，您可随时查阅、更正个人数据，或在「个人中心」及 /delete-account 页面永久注销账号。',
            `隐私与数据保护联系邮箱：${supportEmail}`,
          ],
        },
      ],
    };
  }
  return {
    title: 'Политика конфиденциальности Taj Chat (Законодательство Республики Таджикистан)',
    updated: 'Дата вступления в силу: 7 декабря 2026 г.',
    sections: [
      {
        heading: '1. Общие положения и правовая основа',
        body: [
          'Настоящая Политика конфиденциальности регулирует порядок сбора, хранения, обработки и защиты персональных данных пользователей мессенджера Taj Chat в соответствии с Конституцией Республики Таджикистан (ст. 23 о тайне переписки и телефонных переговоров), Законом Республики Таджикистан «О защите персональных данных», Законом Республики Таджикистан «Об информации» и Законом Республики Таджикистан «О защите информации».',
          'Регистрируясь и используя Taj Chat, пользователь даёт свободное и осознанное согласие на обработку своих персональных данных исключительно для предоставления функционала обмена сообщениями, звонков и обеспечения безопасности учётной записи.',
        ],
      },
      {
        heading: '2. Состав обрабатываемых данных',
        body: [
          'Данные аккаунта: имя пользователя (логин), отображаемое имя, описание профиля, аватар и номер телефона — используются для аутентификации, восстановления пароля и поиска контактов (только при включённом разрешении в настройках приватности).',
          'Переписка и медиаконтент: текстовые сообщения, голосовые сообщения, видеосообщения («кружочки»), пользовательские стикеры, опросы, отложенные сообщения, фотографии, документы и геопозиция — обрабатываются исключительно для доставки участникам выбранных чатов.',
          'Технические и сессионные данные: сведения об активных устройствах (наименование браузера/устройства, маскированный IP-адрес и время активности для контроля сессий), обращения в службу поддержки и отзывы, настройки интерфейса и токены Web Push-уведомлений при вашем явном согласии.',
        ],
      },
      {
        heading: '3. Тайна переписки и разрешения устройства',
        body: [
          'Тайна личной переписки, аудио- и видеозвонков пользователей гарантируется и охраняется в соответствии со статьёй 23 Конституции Республики Таджикистан.',
          'Камера и микрофон задействуются только во время совершения/приёма звонков, записи голосовых и видеосообщений («кружочков») либо при создании стикеров.',
          'Геопозиция запрашивается исключительно по вашему прямому нажатию кнопки отправки местоположения.',
          'Биометрия (Passkey / Face ID / отпечаток пальца) проверяется локально средствами устройства через WebAuthn и никогда не передаётся на сервер.',
        ],
      },
      {
        heading: '4. Защита, хранение и передача данных',
        body: [
          'Для защиты данных применяются шифрование передачи (HTTPS/WSS), криптографическое хэширование паролей, ограничения частоты запросов и управление активными сессиями (вы можете завершить любую или все остальные сессии в настройках).',
          'Дополнительная функция ИИ-пересказа (AI Summary) обрабатывает только явно выбранные вами фрагменты последних или непрочитанных сообщений. Облачная синхронизация настроек включается только при самостоятельном входе пользователя.',
          'Передача персональных данных третьим лицам не допускается, за исключением случаев и порядка, прямо установленных законодательством Республики Таджикистан по законному запросу уполномоченных государственных органов.',
        ],
      },
      {
        heading: '5. Права субъекта персональных данных и удаление аккаунта',
        body: [
          'В соответствии с Законом Республики Таджикистан «О защите персональных данных» вы имеете право на доступ к своим данным, их уточнение и изменение, ограничение поиска по номеру телефона, настройку автоудаления сообщений, отзыв согласия и полное удаление данных.',
          'Вы можете в любой момент навсегда удалить свой аккаунт и связанные данные в разделе Профиль → Правовая информация или на странице /delete-account.',
          `Контакты по вопросам защиты персональных данных и конфиденциальности: ${supportEmail}`,
        ],
      },
    ],
  };
}

function getTermsContent(lang: Language, supportEmail: string): {
  title: string;
  updated: string;
  sections: DocSection[];
} {
  if (lang === 'en') {
    return {
      title: 'Taj Chat Terms of Service (Republic of Tajikistan)',
      updated: 'Effective Date: December 7, 2026',
      sections: [
        {
          heading: '1. General Provisions & Governing Law',
          body: [
            'These Terms of Service constitute a user agreement governed by the Civil Code of the Republic of Tajikistan, the Law of the Republic of Tajikistan "On Information", the Law "On Telecommunications", and other applicable legislation of the Republic of Tajikistan.',
            'By creating an account, you confirm that you have legal capacity under the laws of the Republic of Tajikistan (or act with the consent of parents or legal guardians where required).',
          ],
        },
        {
          heading: '2. Account Security & Acceptable Use',
          body: [
            'You are responsible for safeguarding your password, PIN, biometric device access, and active sessions (unrecognized sessions can be terminated in Settings), as well as for all content you publish or transmit.',
            'Users must comply with the legislation of the Republic of Tajikistan. Spam, automated abuse, fraud, malware, threats, defamation, extremism, incitement of hatred, copyright infringement, and distribution of legally prohibited materials are strictly prohibited.',
          ],
        },
        {
          heading: '3. Groups, Channels, Blocking & Moderation',
          body: [
            'Group and channel creators/administrators manage participant permissions, posting rules, and community moderation. You may block unwanted contacts and archive chats at any time.',
            'Taj Chat reserves the right to restrict or suspend accounts that violate security rules or the legislation of the Republic of Tajikistan.',
          ],
        },
        {
          heading: '4. Dispute Resolution & Support',
          body: [
            'All disputes arising from the use of Taj Chat are subject to pre-trial settlement by sending a claim to the support address. If unresolved, disputes shall be settled by the competent courts of the Republic of Tajikistan in accordance with Tajik law.',
            `Support & Legal Inquiries: ${supportEmail}`,
          ],
        },
      ],
    };
  }
  if (lang === 'tj') {
    return {
      title: 'Шартҳои истифодаи Taj Chat (Қонунгузории Ҷумҳурии Тоҷикистон)',
      updated: 'Санаи эътибор: 7 декабри 2026',
      sections: [
        {
          heading: '1. Муқаррароти умумӣ ва қонуни татбиқшаванда',
          body: [
            'Шартҳои мазкур созишномаи корбарӣ буда, тибқи Кодекси граждании Ҷумҳурии Тоҷикистон, Қонуни Ҷумҳурии Тоҷикистон «Дар бораи иттилоот», Қонуни Ҷумҳурии Тоҷикистон «Дар бораи алоқаи барқӣ» ва дигар санадҳои меъёрии ҳуқуқии Ҷумҳурии Тоҷикистон танзим карда мешаванд.',
            'Бо бақайдгирӣ шумо тасдиқ мекунед, ки тибқи қонунгузории Ҷумҳурии Тоҷикистон қобилияти пурраи амал доред (ё бо розигии падару модар / намояндагони қонунӣ амал мекунед).',
          ],
        },
        {
          heading: '2. Амнияти ҳисоб ва қоидаҳои истифода',
          body: [
            'Корбар барои нигоҳдории амни рамз, PIN-код, дастрасии дастгоҳ, назорати сессияҳои фаъол дар танзимот ва муҳтавои ирсолшаванда масъул аст.',
            'Риояи қонунгузории Ҷумҳурии Тоҷикистон ҳатмист. Паҳн кардани спам, қаллобӣ, файлҳои зараровар, таҳдиду туҳмат, даъват ба ифротгароӣ, вайронкунии ҳуқуқи муаллиф ва муҳтавои бо қонун манъшуда қатъиян манъ аст.',
          ],
        },
        {
          heading: '3. Гурӯҳҳо, каналҳо ва маҳдудкунӣ',
          body: [
            'Созандагон ва маъмурони гурӯҳу каналҳо ҳуқуқи иштирокчиёнро идора мекунанд. Корбар метавонад тамосҳои номатлубро ба рӯйхати сиёҳ ворид кунад ё суҳбатҳоро бойгонӣ намояд.',
            'Маъмурияти хизматрасонӣ ҳуқуқ дорад дастрасии ҳисобҳоеро, ки талаботи амният ё қонунгузории Ҷумҳурии Тоҷикистонро вайрон мекунанд, маҳдуд созад.',
          ],
        },
        {
          heading: '4. Ҳалли баҳсҳо ва тамос',
          body: [
            'Ҳама гуна баҳсҳо пеш аз муроҷиат ба суд бо роҳи музокира ва ирсоли муроҷиат ба почтаи дастгирӣ баррасӣ гардида, дар сурати ҳал нашудан дар судҳои Ҷумҳурии Тоҷикистон тибқи қонунгузории амалкунанда баррасӣ мешаванд.',
            `Почтаи дастгирӣ ва муроҷиатҳо: ${supportEmail}`,
          ],
        },
      ],
    };
  }
  if (lang === 'zh') {
    return {
      title: 'Taj Chat 服务条款（塔吉克斯坦共和国法律）',
      updated: '生效日期：2026年12月7日',
      sections: [
        {
          heading: '1. 总则与适用法律',
          body: [
            '本服务条款受《塔吉克斯坦共和国民法典》、《塔吉克斯坦共和国信息法》、《电信法》及其他现行塔吉克斯坦共和国法律法规管辖。',
            '注册账户即表示您确认根据塔吉克斯坦法律具备相应民事行为能力（或在法定监护人同意下使用）。',
          ],
        },
        {
          heading: '2. 账号安全与使用规范',
          body: [
            '您需妥善保管密码、PIN 码、登录设备及活跃会话（可在设置中随时终止异常会话），并对您发送和发布的内容承担责任。',
            '禁止发送垃圾信息、欺诈内容、恶意程序、侵权作品或任何违反塔吉克斯坦共和国法律的非法信息。',
          ],
        },
        {
          heading: '3. 争议解决与联系支持',
          body: [
            '因使用本服务产生的争议应先通过客服邮箱协商解决；协商不成的，提交塔吉克斯坦共和国有管辖权的法院依法处理。',
            `支持与法律事务联系邮箱：${supportEmail}`,
          ],
        },
      ],
    };
  }
  return {
    title: 'Условия использования Taj Chat (Законодательство Республики Таджикистан)',
    updated: 'Дата вступления в силу: 7 декабря 2026 г.',
    sections: [
      {
        heading: '1. Общие положения и применимое право',
        body: [
          'Настоящие Условия использования являются пользовательским соглашением, регулируемым Гражданским кодексом Республики Таджикистан, Законом Республики Таджикистан «Об информации», Законом Республики Таджикистан «Об электрической связи» и иным действующим законодательством Республики Таджикистан.',
          'Создавая учётную запись и используя Taj Chat, пользователь подтверждает свою дееспособность согласно законодательству Республики Таджикистан (либо наличие согласия родителей или законных представителей в установленных законом случаях).',
        ],
      },
      {
        heading: '2. Безопасность аккаунта и правила поведения',
        body: [
          'Пользователь несёт ответственность за сохранность пароля, PIN-кода, биометрического доступа, контроль активных сессий в настройках профиля, а также за законность и содержание передаваемой информации.',
          'Пользователи обязаны соблюдать законодательство Республики Таджикистан. Запрещаются спам, массовые несанкционированные рассылки, мошенничество, распространение вредоносного ПО, угроз, клеветы, материалов экстремистского характера, нарушение авторских прав и публикация информации, запрещённой законами Республики Таджикистан.',
        ],
      },
      {
        heading: '3. Группы, каналы, чёрный список и модерация',
        body: [
          'Создатели и администраторы групп и каналов управляют правами участников и порядком публикаций в своих сообществах. Каждый пользователь может заблокировать нежелательные контакты и архивировать чаты.',
          'Администрация Taj Chat вправе ограничить доступ к учётной записи при выявлении нарушений правил безопасности или требований законодательства Республики Таджикистан.',
        ],
      },
      {
        heading: '4. Интеллектуальная собственность и разрешение споров',
        body: [
          'Права на программное обеспечение и интерфейс Taj Chat принадлежат его правообладателю; права на собственные сообщения и пользовательские стикеры сохраняются за их авторами в пределах лицензии, необходимой для работы сервиса.',
          'Все споры, возникающие при использовании сервиса, подлежат обязательному досудебному урегулированию путём направления обращения в службу поддержки, а при недостижении согласия разрешаются в судах Республики Таджикистан в соответствии с законодательством Республики Таджикистан.',
          `Служба поддержки и юридические обращения: ${supportEmail}`,
        ],
      },
    ],
  };
}

export function LegalDocsView({
  mode,
  initialTab = 'privacy',
  lang,
  onChangeLang,
  t,
  currentUser,
  onAccountDeleted,
  onClose,
}: LegalDocsViewProps) {
  const [tab, setTab] = useState<LegalDocTab>(initialTab);
  const [supportEmail, setSupportEmail] = useState('support@tajchat.app');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [deletedSuccess, setDeletedSuccess] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    setTab(initialTab);
    setErrorMsg('');
    setPassword('');
    setConfirmChecked(false);
  }, [initialTab]);

  useEffect(() => {
    let active = true;
    void fetchReleaseConfig()
      .then((cfg) => {
        if (active && cfg.supportEmail) {
          setSupportEmail(cfg.supportEmail);
        }
      })
      .catch(() => {
        // Fallback email already set
      });
    return () => {
      active = false;
    };
  }, []);

  const privacyDoc = getPrivacyContent(lang, supportEmail);
  const termsDoc = getTermsContent(lang, supportEmail);

  const publicUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/${tab === 'privacy' ? 'privacy' : tab === 'terms' ? 'terms' : 'delete-account'}`
      : '';

  async function handleCopyUrl() {
    if (!publicUrl || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  async function handleDeleteSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting || !confirmChecked) return;
    setErrorMsg('');

    if (!password) {
      setErrorMsg(t.errors.MISSING_CREDENTIALS);
      return;
    }

    setSubmitting(true);
    try {
      let targetUserId = currentUser?.id || '';
      if (!currentUser) {
        if (!identifier.trim()) {
          setErrorMsg(t.errors.MISSING_CREDENTIALS);
          setSubmitting(false);
          return;
        }
        const loginRes = await loginUser({ identifier: identifier.trim(), password });
        targetUserId = loginRes.user.id;
      }

      await deleteMyAccount(password);
      if (targetUserId) {
        clearSavedPin(targetUserId);
        clearSavedPasskey(targetUserId);
      }
      setAuthToken(null);
      setDeletedSuccess(true);
      setPassword('');
      onAccountDeleted();
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg((t.errors as Record<string, string>)[err.code] || t.errors.GENERIC);
      } else {
        setErrorMsg(t.errors.NETWORK_ERROR);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const content = (
    <div
      className={
        mode === 'page'
          ? 'w-full max-w-2xl mx-auto rounded-[28px] bg-[var(--tc-surface)] border border-[var(--tc-border)] tc-shadow-card overflow-hidden flex flex-col'
          : 'w-full sm:max-w-2xl bg-[var(--tc-surface-elevated)] border-t sm:border border-[var(--tc-border)] rounded-t-[28px] sm:rounded-[28px] max-h-[90vh] flex flex-col overflow-hidden tc-shadow-card tc-screen-enter'
      }
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-[var(--tc-border)] flex items-center justify-between gap-3 bg-[var(--tc-surface)]">
        <div className="flex items-center gap-2.5 min-w-0">
          {mode === 'page' ? (
            <button
              type="button"
              onClick={onClose}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-[var(--tc-surface-2)] text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] cursor-pointer tc-press shrink-0"
              aria-label={t.backToAppButton}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <TajChatLogo size={32} className="shrink-0 rounded-xl" />
          )}
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-extrabold text-[var(--tc-text)] truncate">
              {tab === 'privacy'
                ? privacyDoc.title
                : tab === 'terms'
                  ? termsDoc.title
                  : t.deleteAccountTitle}
            </h1>
            <p className="text-[11px] text-[var(--tc-text-muted)] truncate">
              {tab === 'delete-account'
                ? t.appName
                : tab === 'privacy'
                  ? privacyDoc.updated
                  : termsDoc.updated}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-0.5 p-0.5 rounded-xl bg-[var(--tc-input)] border border-[var(--tc-border)]">
            {(['ru', 'tj', 'en', 'zh'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLang(code)}
                className={`min-h-[30px] px-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                  lang === code
                    ? 'tc-gradient-bg text-white'
                    : 'text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
                }`}
              >
                {code === 'zh' ? '中文' : code.toUpperCase()}
              </button>
            ))}
          </div>

          {mode === 'modal' && (
            <button
              type="button"
              onClick={onClose}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[var(--tc-text-muted)] hover:text-[var(--tc-text)] hover:bg-[var(--tc-surface-2)] cursor-pointer tc-press"
              aria-label={t.closeButton}
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="px-4 py-2.5 border-b border-[var(--tc-border)] bg-[var(--tc-surface-2)]/50 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('privacy')}
          className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer tc-press ${
            tab === 'privacy'
              ? 'tc-gradient-bg text-white tc-shadow-glow'
              : 'bg-[var(--tc-surface)] border border-[var(--tc-border)] text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{t.privacyPolicyLink}</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('terms')}
          className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer tc-press ${
            tab === 'terms'
              ? 'tc-gradient-bg text-white tc-shadow-glow'
              : 'bg-[var(--tc-surface)] border border-[var(--tc-border)] text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>{t.termsOfServiceLink}</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('delete-account')}
          className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer tc-press ${
            tab === 'delete-account'
              ? 'bg-red-600 text-white shadow-sm'
              : 'bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-300 hover:bg-red-500/15'
          }`}
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>{t.deleteAccountLink}</span>
        </button>
      </div>

      {/* Body */}
      <div className="p-5 overflow-y-auto space-y-5 text-sm leading-relaxed">
        {publicUrl && (
          <div className="rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] px-3.5 py-2.5 flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono text-[var(--tc-text-muted)] truncate">
              {publicUrl}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyUrl()}
              className="shrink-0 min-h-[30px] px-2.5 rounded-xl bg-[var(--tc-surface)] border border-[var(--tc-border)] text-[11px] font-semibold text-[var(--tc-text)] hover:border-[var(--tc-accent-cyan)] flex items-center gap-1 cursor-pointer tc-press"
            >
              <Copy className="w-3 h-3" />
              <span>{copiedUrl ? 'OK' : t.copyPublicUrlButton}</span>
            </button>
          </div>
        )}

        {(tab === 'privacy' || tab === 'terms') && (
          <div className="space-y-4">
            {(tab === 'privacy' ? privacyDoc.sections : termsDoc.sections).map((sec) => (
              <section
                key={sec.heading}
                className="rounded-2xl bg-[var(--tc-surface-2)]/55 border border-[var(--tc-border)] p-4 space-y-2"
              >
                <h2 className="text-sm font-bold text-[var(--tc-text)]">{sec.heading}</h2>
                {sec.body.map((line, idx) => (
                  <p key={idx} className="text-xs text-[var(--tc-text-muted)] leading-relaxed">
                    {line}
                  </p>
                ))}
              </section>
            ))}
          </div>
        )}

        {tab === 'delete-account' && (
          <div className="space-y-4">
            {deletedSuccess ? (
              <div className="rounded-2xl bg-emerald-500/12 border border-emerald-500/35 p-5 text-center space-y-3">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                <p className="text-sm font-bold text-[var(--tc-text)]">{t.deleteAccountSuccess}</p>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[42px] px-5 rounded-2xl tc-gradient-bg text-white text-xs font-bold cursor-pointer tc-press"
                >
                  {t.backToAppButton}
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => void handleDeleteSubmit(e)} className="space-y-4">
                <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-4 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                  <div className="space-y-1.5">
                    <div className="text-sm font-bold text-red-700 dark:text-red-200">
                      {t.deleteAccountTitle}
                    </div>
                    <p className="text-xs text-[var(--tc-text-muted)] leading-relaxed">
                      {t.deleteAccountHint}
                    </p>
                  </div>
                </div>

                {!currentUser && (
                  <div>
                    <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                      {t.loginIdentifierLabel}
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        required
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder={t.loginIdentifierPlaceholder}
                        className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] focus:outline-none focus:border-red-500"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[var(--tc-text-muted)] mb-1.5">
                    {t.deleteAccountPasswordPlaceholder}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[var(--tc-text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t.deleteAccountPasswordPlaceholder}
                      className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl bg-[var(--tc-input)] border border-[var(--tc-border)] text-sm text-[var(--tc-text)] focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2.5 text-xs text-[var(--tc-text-muted)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={confirmChecked}
                    onChange={(e) => setConfirmChecked(e.target.checked)}
                    className="mt-0.5 rounded accent-red-600"
                  />
                  <span>{t.deleteAccountConfirmHint}</span>
                </label>

                {errorMsg && (
                  <div className="rounded-2xl bg-red-500/12 border border-red-500/35 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-200">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || !confirmChecked || !password}
                  className="w-full min-h-[48px] rounded-2xl bg-red-600 hover:bg-red-700 disabled:opacity-45 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer tc-press"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{submitting ? '...' : t.deleteAccountButton}</span>
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      {mode === 'page' && (
        <div className="px-5 py-3 border-t border-[var(--tc-border)] bg-[var(--tc-surface)] flex items-center justify-between gap-2">
          <span className="text-xs text-[var(--tc-text-subtle)]">Taj Chat · {supportEmail}</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-4 rounded-xl bg-[var(--tc-surface-2)] border border-[var(--tc-border)] text-xs font-semibold text-[var(--tc-text)] hover:border-[var(--tc-accent-cyan)] cursor-pointer tc-press"
          >
            {t.backToAppButton}
          </button>
        </div>
      )}
    </div>
  );

  if (mode === 'page') {
    return (
      <div className="min-h-[100dvh] w-full bg-[var(--tc-bg)] text-[var(--tc-text)] p-3 sm:p-6 flex items-start sm:items-center justify-center overflow-y-auto">
        {content}
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div className="w-full sm:max-w-2xl" onClick={(e) => e.stopPropagation()}>
        {content}
      </div>
    </div>
  );
}
