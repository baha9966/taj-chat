import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  FileCheck,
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

export type LegalDocTab = 'privacy' | 'terms' | 'offer' | 'delete-account';

const OFFER_VERSION = '2026-12-31';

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
      title: 'Taj Chat Privacy Policy (RT & International Standards)',
      updated: 'Effective Date: December 31, 2026',
      sections: [
        {
          heading: '1. General Provisions & Legal Basis',
          body: [
            'This Privacy Policy governs the collection, storage, processing, and protection of personal data of Taj Chat users in accordance with the Constitution of the Republic of Tajikistan (Article 23 on secrecy of correspondence and communications), the Law of the Republic of Tajikistan "On Personal Data Protection", the Law "On Information", the Law "On Information Protection", and the Law "On Electronic Documents".',
            'We also apply recognized international data protection principles (including GDPR and CCPA standards): lawfulness, transparency, purpose limitation, data minimization, accuracy, storage limitation, and integrity/confidentiality.',
            'By registering an account and accepting the Public Offer, you give free, specific, and informed consent to the processing of your personal data strictly to provide messaging, voice/video calls, optional AI features, and account security.',
          ],
        },
        {
          heading: '2. Personal Data We Process & No Data Sale',
          body: [
            'Account data: username, display name, optional bio, avatar, normalized phone number (for authentication, password recovery, and phone search only when permitted in privacy settings), and the timestamp and version of your accepted Public Offer.',
            'Communications & media: text messages, replies, reactions, voice messages, circular video notes, custom stickers, polls, scheduled messages, files, and location pins delivered exclusively to participants of your chosen chats.',
            'Technical & security metadata: active device session labels, masked IP hints, timestamps of last activity (for session security control), language/theme preferences, support feedback, and Web Push tokens upon explicit permission.',
            'Taj Chat NEVER sells, rents, or trades your personal data or messages to advertisers or data brokers, and does not embed third-party behavioral advertising trackers.',
          ],
        },
        {
          heading: '3. Secrecy of Correspondence & Device Permissions',
          body: [
            'Secrecy of private correspondence, audio and video calls is protected under Article 23 of the Constitution of the Republic of Tajikistan.',
            'Camera & Microphone: accessed strictly during active audio/video calls, voice or video note recording, or media/sticker capture.',
            'Location: accessed only when you explicitly choose to share a location pin inside a chat.',
            'Biometrics / Passkeys: verified locally on your device via WebAuthn/Passkey APIs; raw biometric templates never leave your device or reach Taj Chat servers.',
          ],
        },
        {
          heading: '4. AI Assistant ("Помощник") & Optional Cloud Sync',
          body: [
            'When you explicitly send a prompt to the built-in AI Assistant ("Помощник", powered by Gemini) or request an optional AI Conversation Summary or translation, only the text of that request (and recent context from that assistant chat or selected summary window) is securely transmitted over HTTPS to generate the response.',
            'Do not submit passwords, payment card numbers, government ID numbers, or highly sensitive secrets to the AI Assistant. Optional Google Cloud Sync activates only when you sign in to sync your interface preferences.',
            'Any cross-border data processing required to operate cloud messaging, push notifications, or AI responses is protected by transport encryption (TLS/HTTPS) and contractual confidentiality safeguards.',
          ],
        },
        {
          heading: '5. Security Safeguards & Breach Response',
          body: [
            'Taj Chat protects data with HTTPS/WSS transport encryption, scrypt cryptographic password hashing, strict security headers, server-side secret isolation, request rate limiting, Origin verification for cookie-authenticated changes, restricted access to system files, and user-controlled active session management.',
            'In the event of a confirmed security incident affecting personal data, Taj Chat will take immediate containment measures and notify affected users and competent authorities where required by applicable law.',
          ],
        },
        {
          heading: '6. Children’s Privacy',
          body: [
            'Taj Chat is not intended for children under the age of 13 (or under the minimum age of digital consent in your country without parental or legal guardian permission). We do not knowingly collect data from children without guardian consent. Parents or guardians may contact us to request prompt removal of a minor’s account and data.',
          ],
        },
        {
          heading: '7. Your Rights, Retention & Account Deletion',
          body: [
            'Under the Law of the Republic of Tajikistan "On Personal Data Protection" and international standards (GDPR/CCPA), you have the right to access your data, rectify inaccuracies, export/copy your chats, restrict phone-number discovery, enable disappearing messages, withdraw consent, object to optional processing, and request erasure ("right to be forgotten").',
            'Data is retained only while your account remains active or as required by law for security logs. You can permanently delete your account and personal data at any time in Profile → Legal & Account Deletion or via /delete-account.',
            `Data Protection & Privacy Contact: ${supportEmail}`,
          ],
        },
      ],
    };
  }
  if (lang === 'tj') {
    return {
      title: 'Сиёсати махфияти Taj Chat (ҶТ ва стандартҳои байналмилалӣ)',
      updated: 'Санаи эътибор: 31 декабри 2026',
      sections: [
        {
          heading: '1. Муқаррароти умумӣ ва асоси қонунӣ',
          body: [
            'Сиёсати махфияти мазкур тартиби ҷамъоварӣ, нигоҳдорӣ, коркард ва ҳифзи маълумоти шахсии корбарони Taj Chat-ро мутобиқи Конститутсияи Ҷумҳурии Тоҷикистон (моддаи 23 дар бораи махфияти муросилот ва гуфтугӯҳо), Қонуни ҶТ «Дар бораи ҳифзи маълумоти шахсӣ», Қонуни ҶТ «Дар бораи иттилоот», Қонуни ҶТ «Дар бораи ҳифзи иттилоот» ва Қонуни ҶТ «Дар бораи ҳуҷҷати электронӣ» танзим мекунад.',
            'Инчунин принсипҳои байналмилалии ҳифзи маълумот (аз ҷумла GDPR ва CCPA) татбиқ мегарданд: қонуният, шаффофият, маҳдуд кардани ҳадаф, ҳадди ақали маълумот, дақиқӣ ва амнияти баланд.',
            'Бо бақайдгирӣ ва қабули офертаи оммавӣ шумо розигии озоду огоҳонаи худро барои коркарди маълумоти шахсӣ танҳо бо мақсади пешниҳоди муошират, зангҳо, хизматрасониҳои ихтиёрии Ёрдамчии ИИ ва амнияти ҳисоб медиҳед.',
          ],
        },
        {
          heading: '2. Маълумоти коркардшаванда ва манъи фурӯши маълумот',
          body: [
            'Маълумоти ҳисоб: номи корбар, номи намоишӣ, био, аватар, рақами телефон барои воридшавӣ ва ҷустуҷӯи тамосҳо (танҳо бо иҷозати шумо), инчунин сана ва версияи қабули офертаи оммавӣ.',
            'Муошират ва медиа: паёмҳои матнӣ, овозӣ, видео-кружочекҳо, стикерҳо, аксҳо, файлҳо, пурсишҳо ва маконҳо танҳо барои расонидан ба иштирокчиёни суҳбат.',
            'Маълумоти техникӣ ва сессияҳо: номи дастгоҳ ва қисми суроғаи IP барои назорати сессияҳои фаъол, муроҷиатҳо ба дастгирӣ, танзимоти забон ва нишонаҳои Web Push бо розигии шумо.',
            'Taj Chat ҳеҷ гоҳ маълумоти шахсии шуморо ба рекламадиҳандагон ё шахсони сеюм намефурӯшад ва трекерҳои рекламавиро истифода намебарад.',
          ],
        },
        {
          heading: '3. Махфияти муросилот ва иҷозатҳои дастгоҳ',
          body: [
            'Махфияти муросилоти шахсӣ, зангҳои овозӣ ва видеоӣ тибқи моддаи 23 Конститутсияи Ҷумҳурии Тоҷикистон ҳифз мешавад.',
            'Камера ва микрофон: танҳо ҳангоми зангҳо, сабти паёмҳои овозӣ/видеоӣ ё сохтани стикер. Макон танҳо бо ирсоли бевоситаи шумо дастрас мегардад. Биометрия (Passkey) танҳо дар дастгоҳи шумо тасдиқ шуда, ба сервер фиристода намешавад.',
          ],
        },
        {
          heading: '4. Ёрдамчии ИИ («Помощник») ва интиқоли фаромарзӣ',
          body: [
            'Ҳангоми муроҷиати мустақими шумо ба Ёрдамчии ИИ («Помощник», бар асоси Gemini) ё истифодаи функсияи ихтиёрии хулосабарорӣ (AI Summary), танҳо матни дархости шумо ва контексти ҳамон суҳбат тавассути пайвасти рамзгузоришудаи HTTPS барои таҳияи ҷавоб коркард мешавад.',
            'Лутфан ба Ёрдамчии ИИ паролҳо, рақами кортҳои бонкӣ ё ҳуҷҷатҳои махфиро нафиристед. Ҳар гуна коркарди фаромарзии техникӣ бо рамзгузории TLS/HTTPS ва меъёрҳои махфият ҳифз карда мешавад.',
          ],
        },
        {
          heading: '5. Амният ва вокуниш ба ҳодисаҳо',
          body: [
            'Барои ҳифзи сайт ва маълумот рамзгузории HTTPS/WSS, хэшкунии рамзҳо (scrypt), сарлавҳаҳои амниятии браузер, маҳдудкунии шумораи дархостҳо, санҷиши пайдоиши дархостҳо (CSRF), бастани дастрасӣ ба файлҳои хидматӣ ва идоракунии сессияҳои фаъол татбиқ карда мешаванд.',
            'Дар сурати ошкор шудани ҳодисаи амниятӣ, мо фавран чораҳои бартарафсозиро меандешем ва тибқи қонунгузорӣ корбарон ва мақомоти ваколатдорро огоҳ мекунем.',
          ],
        },
        {
          heading: '6. Ҳифзи махфияти кӯдакон',
          body: [
            'Хизматрасонӣ барои кӯдакони то 13-сола (ё синни ҳадди ақали розигии рақамӣ дар кишвари шумо) бе иҷозати падару модар ё намояндаи қонунӣ пешбинӣ нашудааст. Волидон метавонанд барои нест кардани ҳисоби ноболиғ ба почтаи дастгирӣ муроҷиат кунанд.',
          ],
        },
        {
          heading: '7. Ҳуқуқҳои шумо ва нест кардани ҳисоб',
          body: [
            'Мутобиқи Қонуни ҶТ «Дар бораи ҳифзи маълумоти шахсӣ» ва стандартҳои байналмилалӣ, шумо ҳуқуқ доред маълумоти худро бинед, ислоҳ намоед, суҳбатҳоро содир кунед, ҷустуҷӯи телефонро маҳдуд созед, худнестшавии паёмҳоро фаъол кунед, розигиро бозхонед ва ҳисобро тавассути Профил ё /delete-account пурра нест кунед.',
            `Суроғаи тамос оид ба маълумоти шахсӣ: ${supportEmail}`,
          ],
        },
      ],
    };
  }
  if (lang === 'zh') {
    return {
      title: 'Taj Chat 隐私政策（塔吉克斯坦法律及国际标准）',
      updated: '生效日期：2026年12月31日',
      sections: [
        {
          heading: '1. 总则与法律依据',
          body: [
            '本隐私政策依据《塔吉克斯坦共和国宪法》（第23条通信秘密）、《个人数据保护法》、《信息法》、《信息保护法》及《电子文件法》制定，并遵循国际通用数据保护原则（包括 GDPR/CCPA 的合法性、最小必要、目的限制、透明与安全原则）。',
            '注册账户并勾选同意公开要约即表示您知情并自愿同意我们仅为提供即时通讯、音视频通话、可选 AI 助手服务及账号安全之目的处理您的个人数据。',
          ],
        },
        {
          heading: '2. 信息收集与禁止出售数据承诺',
          body: [
            '账号信息：用户名、昵称、简介、头像、手机号（用于登录与授权搜索）以及您确认同意公开要约的时间和版本号。',
            '通信与技术信息：文字/语音/圆形视频消息、文件、贴纸、位置与投票（仅向会话成员投递），以及用于会话安全管理的设备名称、脱敏 IP、语言设置和推送令牌。',
            'Taj Chat 绝不向广告商或数据经纪商出售、出租或交易您的个人数据，也不集成第三方广告追踪器。',
          ],
        },
        {
          heading: '3. 通信秘密与设备权限',
          body: [
            '您的通信与通话秘密受《塔吉克斯坦共和国宪法》第23条保护。相机和麦克风仅在通话、录制语音/视频或制作贴纸时调用；位置仅在您主动发送时获取；生物识别通过本地 WebAuthn 验证，不上传服务器。',
          ],
        },
        {
          heading: '4. AI 助手（“Помощник”）与跨境传输保护',
          body: [
            '当您主动向内置 AI 助手（基于 Gemini）提问或使用 AI 摘要/翻译功能时，仅您提交的文本及对应上下文会通过加密 HTTPS 连接传输以生成回复。请勿向 AI 助手提交密码、银行卡号或敏感证件信息。',
            '所有与云服务、消息推送或 AI 响应相关的必要数据传输均受 TLS/HTTPS 加密及保密条款保护。',
          ],
        },
        {
          heading: '5. 安全措施与未成年人保护',
          body: [
            '我们采用 HTTPS/WSS 加密、scrypt 密码哈希、浏览器安全响应头、请求频率限制、CSRF 来源校验、敏感路径屏蔽和活跃会话控制保护系统安全。如发生影响个人数据的安全事件，我们将及时处置并依法通知受影响用户。',
            '本服务不面向未获监护人同意的 13 岁以下儿童（或当地法定数字同意年龄以下未成年人）。监护人可联系客服申请删除未成年人账户。',
          ],
        },
        {
          heading: '6. 用户权利与注销删除',
          body: [
            '依据塔吉克斯坦《个人数据保护法》及国际标准，您享有查阅、更正、导出聊天记录、限制手机号查找、开启阅后即焚、撤回同意及永久注销账号的权利。您可随时通过「个人中心」或 /delete-account 永久删除账号与个人数据。',
            `隐私与数据保护联系邮箱：${supportEmail}`,
          ],
        },
      ],
    };
  }
  return {
    title: 'Политика конфиденциальности Taj Chat (законы РТ и международные стандарты)',
    updated: 'Дата вступления в силу: 31 декабря 2026 г.',
    sections: [
      {
        heading: '1. Общие положения и правовая основа',
        body: [
          'Настоящая Политика конфиденциальности регулирует порядок сбора, хранения, обработки и защиты персональных данных пользователей мессенджера Taj Chat в соответствии с Конституцией Республики Таджикистан (ст. 23 о тайне переписки и телефонных переговоров), Законом РТ «О защите персональных данных», Законом РТ «Об информации», Законом РТ «О защите информации» и Законом РТ «Об электронном документе».',
          'Политика также учитывает международные принципы защиты персональных данных (включая принципы GDPR и CCPA): законность, прозрачность, ограничение целей обработки, минимизация собираемых данных, точность, ограничение сроков хранения и конфиденциальность.',
          'Регистрируясь и принимая Публичную оферту, пользователь даёт свободное, конкретное и осознанное согласие на обработку своих персональных данных исключительно для работы мессенджера, звонков, ИИ-функций по запросу и обеспечения безопасности аккаунта.',
        ],
      },
      {
        heading: '2. Состав обрабатываемых данных и запрет продажи данных',
        body: [
          'Данные аккаунта: имя пользователя (логин), отображаемое имя, описание профиля, аватар, номер телефона (для входа, восстановления пароля и поиска контактов только при включённом разрешении в настройках приватности), а также дата, время и версия принятой Публичной оферты.',
          'Переписка и медиаконтент: текстовые и голосовые сообщения, видеосообщения («кружочки»), стикеры, опросы, отложенные сообщения, фотографии, файлы и геопозиция — обрабатываются исключительно для доставки участникам выбранных чатов.',
          'Технические и сессионные данные: сведения об активных устройствах (название браузера/устройства, маскированный IP-адрес и время активности для защиты сессий), обращения в поддержку и отзывы, настройки языка/темы и токены Web Push при вашем явном согласии.',
          'Taj Chat НИКОГДА не продаёт, не сдаёт в аренду и не передаёт персональные данные или переписку рекламным сетям и брокерам данных, а также не использует сторонние рекламные трекеры.',
        ],
      },
      {
        heading: '3. Тайна переписки и разрешения устройства',
        body: [
          'Тайна личной переписки, аудио- и видеозвонков пользователей гарантируется и охраняется статьёй 23 Конституции Республики Таджикистан.',
          'Камера и микрофон задействуются только во время звонков, записи голосовых/видеосообщений или создания стикеров.',
          'Геопозиция запрашивается исключительно при вашем прямом нажатии кнопки отправки местоположения.',
          'Биометрия (Passkey / Face ID / отпечаток пальца) проверяется локально средствами устройства через WebAuthn и никогда не передаётся на сервер.',
        ],
      },
      {
        heading: '4. ИИ-помощник («Помощник») и трансграничная защита',
        body: [
          'При вашем явном обращении к встроенному ИИ-агенту «Помощник» (на базе Gemini) либо при запуске ИИ-пересказа/перевода по зашифрованному каналу HTTPS передаётся только текст вашего запроса и необходимый контекст этого обращения для формирования ответа.',
          'Не отправляйте ИИ-помощнику пароли, номера банковских карт, паспортные данные и иные строго конфиденциальные сведения. Облачная синхронизация настроек включается только при самостоятельном входе пользователя.',
          'Любая техническая трансграничная обработка данных, необходимая для доставки уведомлений, работы облачной инфраструктуры или ИИ-ответов, осуществляется с применением шифрования TLS/HTTPS и договорных мер конфиденциальности.',
        ],
      },
      {
        heading: '5. Защита данных и реагирование на инциденты',
        body: [
          'Для защиты сайта и данных применяются: шифрование передачи (HTTPS/WSS), криптографическое хэширование паролей (scrypt), защитные заголовки браузера, серверная изоляция ключей, ограничения частоты запросов, проверка источника для защищённых cookie-операций (CSRF), блокировка доступа к служебным файлам и управление активными сессиями.',
          'При выявлении подтверждённого инцидента безопасности мы незамедлительно принимаем меры по его устранению и уведомляем затронутых пользователей и уполномоченные органы в случаях, предусмотренных применимым законодательством.',
        ],
      },
      {
        heading: '6. Защита конфиденциальности детей',
        body: [
          'Сервис не предназначен для детей младше 13 лет (или минимального возраста цифрового согласия в стране проживания) без согласия родителей или законных представителей. Мы не собираем сознательно данные несовершеннолетних без разрешения опекунов; родители могут обратиться в поддержку для незамедлительного удаления аккаунта ребёнка.',
        ],
      },
      {
        heading: '7. Права пользователя, сроки хранения и удаление аккаунта',
        body: [
          'В соответствии с Законом РТ «О защите персональных данных» и международными стандартами (GDPR/CCPA) вы имеете право на доступ к своим данным, их уточнение, экспорт переписки, ограничение поиска по номеру телефона, настройку автоудаления сообщений, отзыв согласия и полное удаление данных («право на забвение»).',
          'Данные хранятся только пока активен ваш аккаунт или в течение срока, необходимого для безопасности и требований закона. Вы можете навсегда удалить свой аккаунт и персональные данные в разделе Профиль → Правовая информация или на странице /delete-account.',
          'Передача данных государственным органам возможна исключительно по законному и мотивированному запросу в порядке, установленном законодательством Республики Таджикистан.',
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
      title: 'Taj Chat Terms of Service (RT & Global Store Rules)',
      updated: 'Effective Date: December 31, 2026',
      sections: [
        {
          heading: '1. General Provisions & Governing Law',
          body: [
            'These Terms of Service constitute a binding user agreement governed by the Civil Code of the Republic of Tajikistan, the Law "On Information", the Law "On Telecommunications", the Law "On Electronic Documents", and other applicable legislation of the Republic of Tajikistan.',
            'By creating an account, you confirm that you have legal capacity under applicable law (or act with the consent of parents or legal guardians where required).',
          ],
        },
        {
          heading: '2. Zero-Tolerance Policy, Child Safety & Acceptable Use',
          body: [
            'In compliance with the laws of the Republic of Tajikistan and international app store standards (Google Play & Apple App Store UGC policies), Taj Chat enforces ZERO TOLERANCE for objectionable content, abusive behavior, and Child Sexual Abuse Material (CSAM) or child exploitation of any kind.',
            'Spam, automated abuse, fraud, phishing, malware, threats, harassment, defamation, extremism, incitement of hatred or violence, illegal goods, copyright infringement, and distribution of legally prohibited materials are strictly prohibited.',
            'You are responsible for safeguarding your password, PIN, biometric device access, and active sessions (unrecognized sessions can be terminated in Settings), as well as for all content you publish or transmit.',
          ],
        },
        {
          heading: '3. Groups, Channels, Blocking, Reporting & Moderation',
          body: [
            'Group and channel creators/administrators manage participant permissions, posting rules, and community moderation. You may block unwanted contacts, mute or archive chats, and report violations via our support email.',
            'Taj Chat reserves the right to remove offending content and restrict, suspend, or permanently terminate accounts that violate these Terms, security rules, child safety standards, or the legislation of the Republic of Tajikistan.',
          ],
        },
        {
          heading: '4. AI Assistant Disclaimer & Limitation of Liability',
          body: [
            'Replies from the built-in AI Assistant ("Помощник") and AI summaries are generated automatically for informational purposes only and do not constitute legal, medical, financial, or official advice. Always verify important information independently.',
            'The service is provided "as is" and "as available". To the extent permitted by applicable law, Taj Chat is not liable for indirect losses, third-party telecom outages, or user-generated content.',
          ],
        },
        {
          heading: '5. Intellectual Property, Disputes & Support',
          body: [
            'Rights to the Taj Chat software, design, and brand belong to its copyright holder. Authors retain ownership of their own messages and custom stickers, granting Taj Chat only the limited technical license required to deliver and display them inside chosen chats.',
            'Disputes are subject to pre-trial settlement by sending a claim to the support email. If unresolved, disputes shall be settled by the competent courts of the Republic of Tajikistan under Tajik law.',
            `Support, Abuse Reports & Legal Inquiries: ${supportEmail}`,
          ],
        },
      ],
    };
  }
  if (lang === 'tj') {
    return {
      title: 'Шартҳои истифодаи Taj Chat (Қонунгузории ҶТ ва талаботи ҷаҳонӣ)',
      updated: 'Санаи эътибор: 31 декабри 2026',
      sections: [
        {
          heading: '1. Муқаррароти умумӣ ва қонуни татбиқшаванда',
          body: [
            'Шартҳои мазкур созишномаи корбарӣ буда, тибқи Кодекси граждании Ҷумҳурии Тоҷикистон, Қонуни ҶТ «Дар бораи иттилоот», Қонуни ҶТ «Дар бораи алоқаи барқӣ», Қонуни ҶТ «Дар бораи ҳуҷҷати электронӣ» ва дигар санадҳои меъёрии ҳуқуқии ҶТ танзим карда мешаванд.',
            'Бо бақайдгирӣ шумо тасдиқ мекунед, ки тибқи қонунгузории ҶТ қобилияти амал доред (ё бо розигии падару модар / намояндагони қонунӣ амал мекунед).',
          ],
        },
        {
          heading: '2. Таҳаммулнопазирии сифр, амнияти кӯдакон ва қоидаҳои истифода',
          body: [
            'Мутобиқи қонунгузории ҶТ ва стандартҳои байналмилалии Google Play / App Store, дар Taj Chat нисбати муҳтавои ғайриқонунӣ, озору азият ва ҳама гуна маводи истисмор ё зӯроварии кӯдакон (CSAM) сиёсати таҳаммулнопазирии сифр амал мекунад.',
            'Паҳн кардани спам, қаллобӣ, фишинг, файлҳои зараровар, таҳдиду туҳмат, даъват ба ифротгароӣ ва зӯроварӣ, вайронкунии ҳуқуқи муаллиф ва муҳтавои бо қонун манъшуда қатъиян манъ аст.',
            'Корбар барои нигоҳдории амни рамз, PIN-код, дастрасии дастгоҳ, назорати сессияҳои фаъол ва муҳтавои ирсолшаванда масъул аст.',
          ],
        },
        {
          heading: '3. Гурӯҳҳо, каналҳо, шикоят ва маҳдудкунӣ',
          body: [
            'Созандагон ва маъмурони гурӯҳу каналҳо ҳуқуқи иштирокчиёнро идора мекунанд. Корбар метавонад тамосҳои номатлубро ба рӯйхати сиёҳ ворид кунад, суҳбатҳоро бойгонӣ намояд ва оид ба вайронкуниҳо ба почтаи дастгирӣ хабар диҳад.',
            'Маъмурияти хизматрасонӣ ҳуқуқ дорад муҳтавои вайронкунандаро нест кунад ва дастрасии ҳисобҳоеро, ки талаботи амният, ҳифзи кӯдакон ё қонунгузории ҶТ-ро вайрон мекунанд, маҳдуд ё қатъ намояд.',
          ],
        },
        {
          heading: '4. Огоҳинома оид ба Ёрдамчии ИИ ва масъулият',
          body: [
            'Ҷавобҳои Ёрдамчии ИИ («Помощник») ва хулосаҳои ИИ ба таври худкор танҳо бо мақсади маълумотӣ таҳия шуда, маслиҳати расмии ҳуқуқӣ, тиббӣ ё молиявӣ намебошанд.',
            'Хизматрасонӣ дар ҳолати «чун ҳаст» пешниҳод мешавад; Taj Chat барои халалҳои шабакаҳои берунаи алоқа ва амалҳои корбарон дар доираи иҷозатдодаи қонун масъул нест.',
          ],
        },
        {
          heading: '5. Ҳалли баҳсҳо ва тамос',
          body: [
            'Ҳуқуқи барнома ва тарҳи Taj Chat ба соҳибҳуқуқ тааллуқ дорад; ҳуқуқи паёмҳо ва стикерҳои шахсӣ дар ихтиёри муаллифонашон боқӣ мемонад.',
            'Ҳама гуна баҳсҳо пеш аз муроҷиат ба суд бо роҳи ирсоли муроҷиат ба почтаи дастгирӣ баррасӣ гардида, дар сурати ҳал нашудан дар судҳои Ҷумҳурии Тоҷикистон баррасӣ мешаванд.',
            `Почтаи дастгирӣ ва шикоятҳо: ${supportEmail}`,
          ],
        },
      ],
    };
  }
  if (lang === 'zh') {
    return {
      title: 'Taj Chat 服务条款（塔吉克斯坦法律及应用商店合规）',
      updated: '生效日期：2026年12月31日',
      sections: [
        {
          heading: '1. 总则与适用法律',
          body: [
            '本服务条款受《塔吉克斯坦共和国民法典》、《信息法》、《电信法》、《电子文件法》及其他现行塔吉克斯坦共和国法律法规管辖。',
            '注册账户即表示您确认具备相应民事行为能力（或在法定监护人同意下使用）。',
          ],
        },
        {
          heading: '2. 零容忍政策、儿童安全与使用规范',
          body: [
            '依据塔吉克斯坦法律及 Google Play / Apple App Store 用户内容（UGC）合规要求，Taj Chat 对违法违规内容、骚扰滥用以及任何形式的儿童性剥削和虐待内容（CSAM）实行零容忍政策。',
            '禁止发送垃圾信息、欺诈、钓鱼、恶意程序、威胁、极端主义言论、侵权作品或任何违法内容。请妥善保管密码、PIN 码、登录设备及活跃会话。',
          ],
        },
        {
          heading: '3. 拉黑、举报、AI 提示与争议解决',
          body: [
            '您可随时拉黑不良联系人、归档会话或通过客服邮箱举报违规行为。我们有权删除违规内容并限制或封禁违规账号。',
            'AI 助手（“Помощник”）与摘要结果仅供参考，不构成法律、医疗或财务建议。本服务按“现状”提供，在法律允许范围内不对间接损失或外部通信故障承担责任。',
            '争议应先通过客服邮箱协商解决；协商不成的，提交塔吉克斯坦共和国有管辖权的法院处理。',
            `支持与举报联系邮箱：${supportEmail}`,
          ],
        },
      ],
    };
  }
  return {
    title: 'Условия использования Taj Chat (законы РТ и международные правила)',
    updated: 'Дата вступления в силу: 31 декабря 2026 г.',
    sections: [
      {
        heading: '1. Общие положения и применимое право',
        body: [
          'Настоящие Условия использования являются пользовательским соглашением, регулируемым Гражданским кодексом Республики Таджикистан, Законом РТ «Об информации», Законом РТ «Об электрической связи», Законом РТ «Об электронном документе» и иным действующим законодательством Республики Таджикистан.',
          'Создавая учётную запись и используя Taj Chat, пользователь подтверждает свою дееспособность (либо наличие согласия родителей или законных представителей в установленных законом случаях).',
        ],
      },
      {
        heading: '2. Нулевая терпимость, защита детей и правила поведения',
        body: [
          'В соответствии с законодательством Республики Таджикистан и международными правилами платформ (Google Play / Apple App Store UGC Policy) в Taj Chat действует ПОЛИТИКА НУЛЕВОЙ ТЕРПИМОСТИ к оскорбительному и противоправному контенту, травле, а также к любым материалам сексуальной эксплуатации или жестокого обращения с детьми (CSAM).',
          'Запрещаются спам, массовые рассылки, мошенничество, фишинг, вредоносное ПО, угрозы, клевета, экстремизм, разжигание вражды и насилия, нарушение авторских прав и публикация информации, запрещённой законами Республики Таджикистан.',
          'Пользователь несёт ответственность за сохранность пароля, PIN-кода, биометрического доступа, контроль активных сессий в настройках профиля, а также за законность передаваемой информации.',
        ],
      },
      {
        heading: '3. Группы, каналы, блокировка, жалобы и модерация',
        body: [
          'Создатели и администраторы групп и каналов управляют правами участников и порядком публикаций. Каждый пользователь может заблокировать нежелательные контакты, архивировать чаты и направить жалобу на нарушение в службу поддержки.',
          'Администрация Taj Chat вправе удалять запрещённые материалы и ограничивать или навсегда блокировать доступ к учётным записям при нарушении данных Условий, правил безопасности детей или законодательства Республики Таджикистан.',
        ],
      },
      {
        heading: '4. Отказ от гарантий и ИИ-помощник',
        body: [
          'Ответы встроенного ИИ-агента «Помощник» и ИИ-пересказы формируются автоматически исключительно в справочно-информационных целях и не являются официальной юридической, медицинской или финансовой консультацией.',
          'Сервис предоставляется по принципу «как есть» («as is»). В пределах, допускаемых применимым правом, администрация Taj Chat не несёт ответственности за сбои сторонних операторов связи, косвенные убытки и содержание пользовательских сообщений.',
        ],
      },
      {
        heading: '5. Интеллектуальная собственность и разрешение споров',
        body: [
          'Права на программное обеспечение, дизайн и бренд Taj Chat принадлежат его правообладателю; права на собственные сообщения и стикеры сохраняются за их авторами в пределах технической лицензии, необходимой для работы сервиса.',
          'Все споры подлежат обязательному досудебному урегулированию путём направления претензии в службу поддержки, а при недостижении согласия разрешаются в компетентных судах Республики Таджикистан.',
          `Служба поддержки, жалобы и юридические обращения: ${supportEmail}`,
        ],
      },
    ],
  };
}

function getOfferContent(lang: Language, supportEmail: string): {
  title: string;
  updated: string;
  sections: DocSection[];
} {
  if (lang === 'en') {
    return {
      title: 'Taj Chat Public Offer Agreement',
      updated: `Version ${OFFER_VERSION} · Effective December 31, 2026`,
      sections: [
        {
          heading: '1. Status of Public Offer',
          body: [
            'This document is an official Public Offer under Articles 469 and 472 of the Civil Code of the Republic of Tajikistan (and equivalent international electronic-contract norms) addressed to any legally capable individual (hereinafter — the "User") to conclude a gratuitous user service agreement with the Taj Chat service operator (hereinafter — the "Operator").',
          ],
        },
        {
          heading: '2. Acceptance Procedure (Electronic Consent)',
          body: [
            'Full and unconditional acceptance of this Public Offer is performed electronically by checking the consent box and completing registration in Taj Chat (via phone/password or SMS verification code).',
            'Upon registration, the server records the exact acceptance date/time and the Offer version identifier as electronic proof of agreement under the Law of the Republic of Tajikistan "On Electronic Documents". If you do not agree with any clause, do not complete registration or use the service.',
          ],
        },
        {
          heading: '3. Subject of the Agreement',
          body: [
            'The Operator grants the User free, non-exclusive access to the Taj Chat messaging platform: private chats, groups, channels, voice/video calls, media & sticker sharing, contact management, security controls, and the optional built-in AI Assistant ("Помощник").',
            'Mobile data, internet connection, and any carrier fees are borne solely by the User. Additional paid features, if introduced in the future, will require separate explicit user consent.',
          ],
        },
        {
          heading: '4. Rights, Obligations & AI Disclaimer',
          body: [
            'The Operator undertakes to maintain service availability, safeguard personal data pursuant to the Privacy Policy, and provide account deletion tools (/delete-account).',
            'The User undertakes to provide accurate registration data, keep credentials secure, comply with the Terms of Service and applicable laws of the Republic of Tajikistan, and respect zero-tolerance rules against illegal content and child exploitation.',
            'Responses of the AI Assistant ("Помощник") are informational only and cannot replace qualified legal, medical, financial, or emergency advice.',
          ],
        },
        {
          heading: '5. Liability, Amendments, Termination & Jurisdiction',
          body: [
            'The service is provided "as is". The Operator is not liable for force majeure events, telecom/internet failures, unauthorized device access caused by user negligence, or actions of other users.',
            'The Operator may update this Offer by publishing a new version inside Taj Chat. Continued use after notice constitutes acceptance of the updated version. The User may terminate this agreement at any time by permanently deleting their account in Profile or at /delete-account.',
            'Pre-trial disputes are submitted to the support email below and reviewed within 30 calendar days. Unresolved disputes are governed by the laws of the Republic of Tajikistan and settled in its competent courts.',
            `Operator Support & Legal Contact: ${supportEmail}`,
          ],
        },
      ],
    };
  }
  if (lang === 'tj') {
    return {
      title: 'Офертаи оммавии Taj Chat',
      updated: `Версияи ${OFFER_VERSION} · Аз 31 декабри 2026`,
      sections: [
        {
          heading: '1. Мақоми офертаи оммавӣ',
          body: [
            'Ҳуҷҷати мазкур пешниҳоди расмӣ (офертаи оммавӣ) тибқи моддаҳои 469 ва 472 Кодекси граждании Ҷумҳурии Тоҷикистон буда, барои бастани шартномаи ройгони истифодаи хизматрасонии Taj Chat ба ҳар шахси қобили амал (минбаъд — «Корбар») равона шудааст.',
          ],
        },
        {
          heading: '2. Тартиби қабули оферта (аксепти электронӣ)',
          body: [
            'Қабули пурра ва бечунучарои офертаи мазкур тавассути гузоштани аломати розигӣ (✓) ва анҷом додани бақайдгирӣ дар Taj Chat (бо телефон/рамз ё коди SMS) анҷом дода мешавад.',
            'Сервер сана, вақт ва версияи офертаи қабулшударо тибқи Қонуни ҶТ «Дар бораи ҳуҷҷати электронӣ» ҳамчун тасдиқи электронӣ сабт мекунад. Дар сурати розӣ набудан ба шарте, бақайдгириро анҷом надиҳед.',
          ],
        },
        {
          heading: '3. Мавзӯи шартнома',
          body: [
            'Оператор ба Корбар дастрасии ройгони ғайриистисноиро ба имкониятҳои Taj Chat (суҳбатҳои шахсӣ, гурӯҳҳо, каналҳо, зангҳои овозӣ/видеоӣ, мубодилаи файл ва стикерҳо, танзимоти амният ва Ёрдамчии ИИ «Помощник») пешниҳод мекунад.',
            'Ҳаққи интернет ва хизматрасониҳои оператори алоқа ба зиммаи Корбар аст. Дар сурати илова шудани хизматрасониҳои пулакӣ дар оянда, барои онҳо розигии алоҳидаи Корбар талаб карда мешавад.',
          ],
        },
        {
          heading: '4. Ҳуқуқ, уҳдадориҳо ва огоҳӣ оид ба ИИ',
          body: [
            'Оператор уҳдадор аст амнияти маълумотро мувофиқи Сиёсати махфият ҳифз кунад ва имконияти нест кардани ҳисобро (/delete-account) фароҳам созад.',
            'Корбар уҳдадор аст Шартҳои истифода ва қонунгузории ҶТ-ро риоя намояд, паролу дастгоҳро эҳтиёт кунад ва қоидаи таҳаммулнопазирии сифрро нисбати муҳтавои манъшуда ва зӯроварии кӯдакон вайрон накунад.',
            'Ҷавобҳои Ёрдамчии ИИ («Помощник») танҳо маълумотӣ буда, маслиҳати ҳуқуқӣ, тиббӣ ё молиявӣ ба ҳисоб намераванд.',
          ],
        },
        {
          heading: '5. Масъулият, тағйирот, қатъкунӣ ва ҳалли баҳсҳо',
          body: [
            'Хизматрасонӣ дар ҳолати «чун ҳаст» пешниҳод мешавад. Оператор барои ҳолатҳои форс-мажор, қатъи интернети операторҳои алоқа ва амалҳои шахсони сеюм масъул нест.',
            'Корбар метавонад ҳар вақт шартномаро тавассути нест кардани ҳисоб дар Профил ё /delete-account қатъ намояд. Баҳсҳо пеш аз суд дар муҳлати то 30 рӯзи тақвимӣ тавассути почтаи дастгирӣ баррасӣ гардида, дар сурати ҳал нашудан дар судҳои Ҷумҳурии Тоҷикистон ҳал карда мешаванд.',
            `Почтаи дастгирӣ ва муроҷиатҳои расмӣ: ${supportEmail}`,
          ],
        },
      ],
    };
  }
  if (lang === 'zh') {
    return {
      title: 'Taj Chat 公开要约协议',
      updated: `版本 ${OFFER_VERSION} · 生效日期：2026年12月31日`,
      sections: [
        {
          heading: '1. 公开要约效力',
          body: [
            '本文件依据《塔吉克斯坦共和国民法典》第469条及第472条（及通用电子合同规则）构成向所有具备民事行为能力的个人发出的正式公开要约，用于订立 Taj Chat 免费通讯服务协议。',
          ],
        },
        {
          heading: '2. 电子承诺（接受方式）',
          body: [
            '用户在注册时勾选同意框并完成注册（手机号/密码或短信验证码登录），即构成对本公开要约的完全且无条件接受。依据塔吉克斯坦《电子文件法》，系统将在服务器记录您的同意时间与要约版本号作为电子凭证。',
          ],
        },
        {
          heading: '3. 服务范围与用户义务',
          body: [
            '运营方免费向用户提供 Taj Chat 即时通讯、群组/频道、音视频通话、文件与贴纸发送、安全会话管理及可选 AI 助手（“Помощник”）功能。网络流量费由用户自行承担；如未来推出付费服务，将另行征求明确同意。',
            '用户应遵守服务条款及塔吉克斯坦共和国法律，妥善保管账号凭据。AI 助手回复仅供参考，不构成专业法律、医疗或财务建议。',
          ],
        },
        {
          heading: '4. 责任限制、协议变更与争议解决',
          body: [
            '服务按“现状”提供，运营方不对不可抗力、外部通信中断或用户自身保管不善造成的损失承担责任。用户可随时通过「个人中心」或 /delete-account 永久注销账号并终止本协议。',
            '争议应先通过客服邮箱提出并在 30 个日历日内协商解决；协商不成的，由塔吉克斯坦共和国有管辖权的法院依塔吉克斯坦法律裁决。',
            `运营支持与法律联系邮箱：${supportEmail}`,
          ],
        },
      ],
    };
  }
  return {
    title: 'Публичная оферта Taj Chat',
    updated: `Редакция ${OFFER_VERSION} · от 31 декабря 2026 г.`,
    sections: [
      {
        heading: '1. Общие положения и статус оферты',
        body: [
          'Настоящий документ является официальным предложением (публичной офертой) в соответствии со статьями 469 и 472 Гражданского кодекса Республики Таджикистан (а также общепринятыми нормами об электронных договорах) о заключении безвозмездного пользовательского соглашения на использование мессенджера Taj Chat с любым дееспособным физическим лицом (далее — «Пользователь»).',
        ],
      },
      {
        heading: '2. Акцепт оферты (электронное согласие)',
        body: [
          'Полным и безоговорочным акцептом (принятием) настоящей Публичной оферты является проставление отметки согласия (галочки) и завершение регистрации в Taj Chat (стандартная регистрация или регистрация по SMS-коду).',
          'В соответствии с Законом Республики Таджикистан «Об электронном документе» сервер Taj Chat фиксирует точную дату, время и номер редакции принятой оферты в качестве юридически значимого подтверждения согласия Пользователя. Если вы не согласны с любым условием, не завершайте регистрацию.',
        ],
      },
      {
        heading: '3. Предмет соглашения',
        body: [
          'Оператор предоставляет Пользователю бесплатный неисключительный доступ к функционалу мессенджера Taj Chat: личные и групповые чаты, каналы, аудио- и видеозвонки, обмен файлами, голосовыми и видеосообщениями, стикеры, настройки безопасности и встроенный ИИ-помощник («Помощник»).',
          'Оплата интернет-трафика и услуг мобильной связи осуществляется Пользователем самостоятельно. В случае появления в будущем дополнительных платных сервисов они будут подключаться исключительно по отдельному явному согласию Пользователя.',
        ],
      },
      {
        heading: '4. Права, обязанности сторон и оговорка об ИИ',
        body: [
          'Оператор обязуется поддерживать работу сервиса, обеспечивать защиту персональных данных согласно Политике конфиденциальности и предоставлять механизм самостоятельного удаления аккаунта (/delete-account).',
          'Пользователь обязуется соблюдать Условия использования и законодательство Республики Таджикистан, бережно хранить данные входа, не допускать мошенничества, спама, экстремизма и любых материалов, угрожающих безопасности детей.',
          'Ответы встроенного ИИ-агента «Помощник» носят исключительно справочно-информационный характер и не заменяют квалифицированную юридическую, медицинскую, финансовую или экстренную помощь.',
        ],
      },
      {
        heading: '5. Ответственность, изменение оферты и расторжение',
        body: [
          'Сервис предоставляется по принципу «как есть» («as is»). Оператор не несёт ответственности за обстоятельства непреодолимой силы (форс-мажор), сбои интернет-провайдеров и операторов связи, несанкционированный доступ к устройству Пользователя по его вине, а также за действия третьих лиц.',
          'Оператор вправе обновлять редакцию Публичной оферты путём публикации новой версии в Taj Chat. Пользователь вправе в любой момент расторгнуть настоящее соглашение, навсегда удалив свой аккаунт в разделе Профиль или на странице /delete-account.',
        ],
      },
      {
        heading: '6. Разрешение споров и контакты',
        body: [
          'Все претензии и споры подлежат обязательному досудебному урегулированию путём направления обращения на электронный адрес поддержки со сроком рассмотрения до 30 календарных дней. При недостижении согласия спор разрешается в компетентных судах Республики Таджикистан по законодательству Республики Таджикистан.',
          `Официальная почта поддержки и правовых обращений: ${supportEmail}`,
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
  const offerDoc = getOfferContent(lang, supportEmail);

  const activeTextDoc =
    tab === 'privacy' ? privacyDoc : tab === 'terms' ? termsDoc : tab === 'offer' ? offerDoc : null;

  const publicUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/${
          tab === 'privacy'
            ? 'privacy'
            : tab === 'terms'
              ? 'terms'
              : tab === 'offer'
                ? 'offer'
                : 'delete-account'
        }`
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
              {activeTextDoc ? activeTextDoc.title : t.deleteAccountTitle}
            </h1>
            <p className="text-[11px] text-[var(--tc-text-muted)] truncate">
              {activeTextDoc ? activeTextDoc.updated : t.appName}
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
          onClick={() => setTab('offer')}
          className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer tc-press ${
            tab === 'offer'
              ? 'tc-gradient-bg text-white tc-shadow-glow'
              : 'bg-[var(--tc-surface)] border border-[var(--tc-border)] text-[var(--tc-text-muted)] hover:text-[var(--tc-text)]'
          }`}
        >
          <FileCheck className="w-3.5 h-3.5" />
          <span>{t.offerLink}</span>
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

        {activeTextDoc && (
          <div className="space-y-4">
            {activeTextDoc.sections.map((sec) => (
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
