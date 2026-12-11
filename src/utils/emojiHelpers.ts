export type EmojiCategoryId =
  | 'recent'
  | 'digits'
  | 'smileys'
  | 'gestures'
  | 'hearts'
  | 'animals'
  | 'food'
  | 'travel'
  | 'objects';

export interface EmojiEntry {
  emoji: string;
  category: Exclude<EmojiCategoryId, 'recent'>;
  keywords: string;
}

export const EMOJI_CATEGORY_ORDER: EmojiCategoryId[] = [
  'recent',
  'digits',
  'smileys',
  'gestures',
  'hearts',
  'animals',
  'food',
  'travel',
  'objects',
];

export const QUICK_REACTIONS: string[] = ['❤️', '👍', '😂', '😮', '😢', '🙏'];

export const EMOJI_LIST: EmojiEntry[] = [
  // Digital Numbers & Symbols
  { emoji: '0️⃣', category: 'digits', keywords: '0 zero ноль цифра рақам' },
  { emoji: '1️⃣', category: 'digits', keywords: '1 one один цифра як' },
  { emoji: '2️⃣', category: 'digits', keywords: '2 two два цифра ду' },
  { emoji: '3️⃣', category: 'digits', keywords: '3 three три цифра се' },
  { emoji: '4️⃣', category: 'digits', keywords: '4 four четыре цифра чор' },
  { emoji: '5️⃣', category: 'digits', keywords: '5 five пять цифра панҷ' },
  { emoji: '6️⃣', category: 'digits', keywords: '6 six шесть цифра шаш' },
  { emoji: '7️⃣', category: 'digits', keywords: '7 seven семь цифра ҳафт' },
  { emoji: '8️⃣', category: 'digits', keywords: '8 eight восемь цифра ҳашт' },
  { emoji: '9️⃣', category: 'digits', keywords: '9 nine девять цифра нӯҳ' },
  { emoji: '🔟', category: 'digits', keywords: '10 ten десять цифра даҳ' },
  { emoji: '#️⃣', category: 'digits', keywords: 'hash number решетка хэштег' },
  { emoji: '*️⃣', category: 'digits', keywords: 'star asterisk звездочка' },
  { emoji: '💯', category: 'digits', keywords: '100 hundred сотка сто' },
  { emoji: '🔢', category: 'digits', keywords: '1234 numbers цифры рақамҳо' },
  { emoji: '➕', category: 'digits', keywords: 'plus add плюс' },
  { emoji: '➖', category: 'digits', keywords: 'minus subtract минус' },
  { emoji: '✖️', category: 'digits', keywords: 'multiply times умножить' },
  { emoji: '➗', category: 'digits', keywords: 'divide делить' },
  { emoji: '🟰', category: 'digits', keywords: 'equals равно' },
  { emoji: '💲', category: 'digits', keywords: 'dollar money доллар деньги пул' },
  { emoji: '💶', category: 'digits', keywords: 'euro money евро' },
  { emoji: '💷', category: 'digits', keywords: 'pound money фунт' },
  { emoji: '💱', category: 'digits', keywords: 'exchange currency обмен валюта' },
  { emoji: '⏰', category: 'digits', keywords: 'alarm clock время будильник соат' },
  { emoji: '⏱️', category: 'digits', keywords: 'stopwatch timer секундомер' },
  { emoji: '⏲️', category: 'digits', keywords: 'timer таймер' },
  { emoji: '📅', category: 'digits', keywords: 'calendar date календарь дата' },
  { emoji: '📊', category: 'digits', keywords: 'chart stats график' },
  { emoji: '📈', category: 'digits', keywords: 'up chart рост' },
  { emoji: '📉', category: 'digits', keywords: 'down chart спад' },
  { emoji: '🧮', category: 'digits', keywords: 'abacus count счеты' },
  { emoji: '⚡', category: 'digits', keywords: 'bolt fast energy молния заряд' },
  { emoji: '🔋', category: 'digits', keywords: 'battery батарея' },
  { emoji: '📶', category: 'digits', keywords: 'signal wifi network связь сеть' },
  { emoji: '🌐', category: 'digits', keywords: 'globe internet сеть интернет' },
  { emoji: '📡', category: 'digits', keywords: 'satellite signal антенна' },
  { emoji: '🎯', category: 'digits', keywords: 'target goal цель' },
  { emoji: '✔️', category: 'digits', keywords: 'check yes галочка' },
  { emoji: '❌', category: 'digits', keywords: 'cross no крестик отмена' },
  { emoji: '❓', category: 'digits', keywords: 'question вопрос' },
  { emoji: '❗', category: 'digits', keywords: 'exclamation внимание' },
  { emoji: '♾️', category: 'digits', keywords: 'infinity бесконечность' },
  { emoji: '♻️', category: 'digits', keywords: 'recycle повтор' },
  { emoji: '🆕', category: 'digits', keywords: 'new новое' },
  { emoji: '🆙', category: 'digits', keywords: 'up вверх' },
  { emoji: '🆗', category: 'digits', keywords: 'ok окей' },
  { emoji: '🆒', category: 'digits', keywords: 'cool круто' },
  { emoji: '🆓', category: 'digits', keywords: 'free бесплатно' },
  { emoji: '🆚', category: 'digits', keywords: 'vs против' },
  { emoji: '🆘', category: 'digits', keywords: 'sos help помощь' },

  // Smileys & People
  { emoji: '😀', category: 'smileys', keywords: 'grinning happy smile радость улыбка табассум' },
  { emoji: '😃', category: 'smileys', keywords: 'smile happy joy веселье ханда' },
  { emoji: '😄', category: 'smileys', keywords: 'laugh happy смех шодӣ' },
  { emoji: '😁', category: 'smileys', keywords: 'grin teeth улыбка хушҳол' },
  { emoji: '😆', category: 'smileys', keywords: 'laughing xd смешно ханда' },
  { emoji: '😅', category: 'smileys', keywords: 'sweat smile нервно' },
  { emoji: '🤣', category: 'smileys', keywords: 'rofl lol ржач ханда' },
  { emoji: '😂', category: 'smileys', keywords: 'joy tears lol слезы смех' },
  { emoji: '🙂', category: 'smileys', keywords: 'slight smile улыбка' },
  { emoji: '😉', category: 'smileys', keywords: 'wink подмигивание чашмак' },
  { emoji: '😊', category: 'smileys', keywords: 'blush cute мило стеснение' },
  { emoji: '😇', category: 'smileys', keywords: 'angel halo ангел фаришта' },
  { emoji: '🥰', category: 'smileys', keywords: 'love hearts влюблен меҳр' },
  { emoji: '😍', category: 'smileys', keywords: 'heart eyes любовь ишқ' },
  { emoji: '🤩', category: 'smileys', keywords: 'star struck wow восторг' },
  { emoji: '😘', category: 'smileys', keywords: 'kiss поцелуй бӯса' },
  { emoji: '😋', category: 'smileys', keywords: 'yum delicious вкусно бомазза' },
  { emoji: '😜', category: 'smileys', keywords: 'tongue wink шутка' },
  { emoji: '🤪', category: 'smileys', keywords: 'zany crazy дурашливый' },
  { emoji: '🤗', category: 'smileys', keywords: 'hug объятия оғӯш' },
  { emoji: '🤭', category: 'smileys', keywords: 'oops giggle хихи' },
  { emoji: '🤫', category: 'smileys', keywords: 'shh quiet тихо хомӯш' },
  { emoji: '🤔', category: 'smileys', keywords: 'think hmm думаю фикр' },
  { emoji: '😐', category: 'smileys', keywords: 'neutral мех' },
  { emoji: '😑', category: 'smileys', keywords: 'expressionless покерфейс' },
  { emoji: '😏', category: 'smileys', keywords: 'smirk ухмылка' },
  { emoji: '😒', category: 'smileys', keywords: 'unamused недоволен' },
  { emoji: '🙄', category: 'smileys', keywords: 'eye roll закатил глаза' },
  { emoji: '😌', category: 'smileys', keywords: 'relieved спокойно ором' },
  { emoji: '😔', category: 'smileys', keywords: 'pensive грусть ғамгин' },
  { emoji: '😪', category: 'smileys', keywords: 'sleepy сонный хоболуд' },
  { emoji: '😴', category: 'smileys', keywords: 'sleep zzz спать хоб' },
  { emoji: '😷', category: 'smileys', keywords: 'mask sick маска' },
  { emoji: '🤒', category: 'smileys', keywords: 'sick fever температура бемор' },
  { emoji: '🤕', category: 'smileys', keywords: 'hurt bandage ушиб' },
  { emoji: '🥳', category: 'smileys', keywords: 'party celebrate праздник ҷашн' },
  { emoji: '😎', category: 'smileys', keywords: 'cool sunglasses крутой олӣ' },
  { emoji: '🤓', category: 'smileys', keywords: 'nerd glasses умник' },
  { emoji: '🧐', category: 'smileys', keywords: 'monocle inspect' },
  { emoji: '😕', category: 'smileys', keywords: 'confused растерян' },
  { emoji: '😟', category: 'smileys', keywords: 'worried тревога' },
  { emoji: '😮', category: 'smileys', keywords: 'wow surprised ого ҳайрон' },
  { emoji: '😲', category: 'smileys', keywords: 'astonished шок' },
  { emoji: '😳', category: 'smileys', keywords: 'flushed смущение' },
  { emoji: '🥺', category: 'smileys', keywords: 'pleading puppy пожалуйста' },
  { emoji: '😢', category: 'smileys', keywords: 'cry sad плачу гиря' },
  { emoji: '😭', category: 'smileys', keywords: 'sob crying рыдаю гиря' },
  { emoji: '😱', category: 'smileys', keywords: 'scream omg ужас тарс' },
  { emoji: '😤', category: 'smileys', keywords: 'triumph hmph фыр' },
  { emoji: '😡', category: 'smileys', keywords: 'angry mad злость хашм' },
  { emoji: '🤯', category: 'smileys', keywords: 'mind blown взрыв мозга' },

  // Gestures
  { emoji: '👍', category: 'gestures', keywords: 'thumbs up like ok класс олӣ хуб' },
  { emoji: '👎', category: 'gestures', keywords: 'thumbs down dislike дизлайк' },
  { emoji: '👏', category: 'gestures', keywords: 'clap applause браво аплодисменты' },
  { emoji: '🙌', category: 'gestures', keywords: 'raise hands ура муборак' },
  { emoji: '👐', category: 'gestures', keywords: 'open hands' },
  { emoji: '🤝', category: 'gestures', keywords: 'handshake deal рукопожатие дӯстӣ' },
  { emoji: '🙏', category: 'gestures', keywords: 'please thanks pray спасибо раҳмат дуо' },
  { emoji: '✌️', category: 'gestures', keywords: 'peace victory мир сулҳ' },
  { emoji: '🤞', category: 'gestures', keywords: 'crossed fingers удачи барор' },
  { emoji: '🤟', category: 'gestures', keywords: 'love you' },
  { emoji: '🤘', category: 'gestures', keywords: 'rock' },
  { emoji: '👌', category: 'gestures', keywords: 'ok perfect отлично хуб' },
  { emoji: '🤏', category: 'gestures', keywords: 'pinch little чуть' },
  { emoji: '👋', category: 'gestures', keywords: 'wave hello bye привет салом хайр' },
  { emoji: '🤚', category: 'gestures', keywords: 'raised back hand' },
  { emoji: '✋', category: 'gestures', keywords: 'stop hand' },
  { emoji: '💪', category: 'gestures', keywords: 'muscle strong сила қувва' },
  { emoji: '🫶', category: 'gestures', keywords: 'heart hands люблю' },
  { emoji: '☝️', category: 'gestures', keywords: 'up point' },
  { emoji: '👇', category: 'gestures', keywords: 'down point' },
  { emoji: '👈', category: 'gestures', keywords: 'left point' },
  { emoji: '👉', category: 'gestures', keywords: 'right point' },
  { emoji: '🫡', category: 'gestures', keywords: 'salute есть' },
  { emoji: '🤦', category: 'gestures', keywords: 'facepalm' },

  // Hearts
  { emoji: '❤️', category: 'hearts', keywords: 'red heart love сердце любовь дил ишқ' },
  { emoji: '🩷', category: 'hearts', keywords: 'pink heart розовый' },
  { emoji: '🧡', category: 'hearts', keywords: 'orange heart' },
  { emoji: '💛', category: 'hearts', keywords: 'yellow heart' },
  { emoji: '💚', category: 'hearts', keywords: 'green heart' },
  { emoji: '💙', category: 'hearts', keywords: 'blue heart' },
  { emoji: '🩵', category: 'hearts', keywords: 'light blue heart' },
  { emoji: '💜', category: 'hearts', keywords: 'purple heart фиолетовый бунафш' },
  { emoji: '🖤', category: 'hearts', keywords: 'black heart' },
  { emoji: '🤍', category: 'hearts', keywords: 'white heart' },
  { emoji: '💔', category: 'hearts', keywords: 'broken heart' },
  { emoji: '❤️‍🔥', category: 'hearts', keywords: 'heart fire' },
  { emoji: '💕', category: 'hearts', keywords: 'two hearts' },
  { emoji: '💞', category: 'hearts', keywords: 'revolving hearts' },
  { emoji: '💓', category: 'hearts', keywords: 'beating heart' },
  { emoji: '💗', category: 'hearts', keywords: 'growing heart' },
  { emoji: '💖', category: 'hearts', keywords: 'sparkling heart' },
  { emoji: '💘', category: 'hearts', keywords: 'cupid arrow' },
  { emoji: '💝', category: 'hearts', keywords: 'gift heart' },
  { emoji: '✨', category: 'hearts', keywords: 'sparkles звезды блеск дурахш' },
  { emoji: '🔥', category: 'hearts', keywords: 'fire hot огонь оташ' },
  { emoji: '💯', category: 'hearts', keywords: '100 hundred сотка' },
  { emoji: '🌹', category: 'hearts', keywords: 'rose flower роза гул' },
  { emoji: '💐', category: 'hearts', keywords: 'bouquet букет гулдаста' },

  // Animals
  { emoji: '🐶', category: 'animals', keywords: 'dog собака саг' },
  { emoji: '🐱', category: 'animals', keywords: 'cat кот гурба' },
  { emoji: '🐭', category: 'animals', keywords: 'mouse мышь муш' },
  { emoji: '🐰', category: 'animals', keywords: 'rabbit заяц харгӯш' },
  { emoji: '🦊', category: 'animals', keywords: 'fox лиса рӯбоҳ' },
  { emoji: '🐻', category: 'animals', keywords: 'bear медведь хирс' },
  { emoji: '🐼', category: 'animals', keywords: 'panda панда' },
  { emoji: '🦁', category: 'animals', keywords: 'lion лев шер' },
  { emoji: '🐯', category: 'animals', keywords: 'tiger тигр паланг' },
  { emoji: '🐴', category: 'animals', keywords: 'horse лошадь асп' },
  { emoji: '🦅', category: 'animals', keywords: 'eagle орел уқоб' },
  { emoji: '🕊️', category: 'animals', keywords: 'dove голубь кабутар' },
  { emoji: '🦋', category: 'animals', keywords: 'butterfly бабочка шапарак' },
  { emoji: '🐝', category: 'animals', keywords: 'bee пчела занбӯр' },
  { emoji: '🐬', category: 'animals', keywords: 'dolphin дельфин' },
  { emoji: '🐢', category: 'animals', keywords: 'turtle черепаха сангпушт' },

  // Food
  { emoji: '☕', category: 'food', keywords: 'coffee tea кофе чай чой қаҳва' },
  { emoji: '🍵', category: 'food', keywords: 'green tea пиала чой' },
  { emoji: '🫖', category: 'food', keywords: 'teapot чайник чойник' },
  { emoji: '🍎', category: 'food', keywords: 'apple яблоко себ' },
  { emoji: '🍉', category: 'food', keywords: 'watermelon арбуз тарбуз' },
  { emoji: '🍇', category: 'food', keywords: 'grapes виноград ангур' },
  { emoji: '🍓', category: 'food', keywords: 'strawberry клубника қулфинай' },
  { emoji: '🍑', category: 'food', keywords: 'peach персик шафтолу' },
  { emoji: '🍕', category: 'food', keywords: 'pizza пицца' },
  { emoji: '🍔', category: 'food', keywords: 'burger бургер' },
  { emoji: '🍲', category: 'food', keywords: 'plov stew плов ош шӯрбо' },
  { emoji: '🥙', category: 'food', keywords: 'flatbread шаурма' },
  { emoji: '🥐', category: 'food', keywords: 'croissant' },
  { emoji: '🍰', category: 'food', keywords: 'cake торт кулча' },
  { emoji: '🍫', category: 'food', keywords: 'chocolate шоколад' },
  { emoji: '🍯', category: 'food', keywords: 'honey мед асал' },

  // Travel
  { emoji: '🏔️', category: 'travel', keywords: 'mountain pamir горы кӯҳ помир' },
  { emoji: '🌄', category: 'travel', keywords: 'sunrise рассвет субҳ' },
  { emoji: '🌅', category: 'travel', keywords: 'sunset закат ғуруб' },
  { emoji: '🌙', category: 'travel', keywords: 'moon ночь моҳ шаб' },
  { emoji: '☀️', category: 'travel', keywords: 'sun солнце офтоб' },
  { emoji: '⭐', category: 'travel', keywords: 'star звезда ситора' },
  { emoji: '🌈', category: 'travel', keywords: 'rainbow радуга тирукамон' },
  { emoji: '✈️', category: 'travel', keywords: 'plane flight самолет ҳавопаймо' },
  { emoji: '🚗', category: 'travel', keywords: 'car машина мошин' },
  { emoji: '🚕', category: 'travel', keywords: 'taxi такси' },
  { emoji: '🚆', category: 'travel', keywords: 'train поезд қатора' },
  { emoji: '🏠', category: 'travel', keywords: 'home house дом хона' },
  { emoji: '🕌', category: 'travel', keywords: 'mosque мечеть масҷид' },
  { emoji: '🏙️', category: 'travel', keywords: 'city душанбе город шаҳр' },
  { emoji: '🌍', category: 'travel', keywords: 'earth world мир ҷаҳон' },
  { emoji: '🇹🇯', category: 'travel', keywords: 'tajikistan flag таджикистан тоҷикистон' },

  // Objects
  { emoji: '🎉', category: 'objects', keywords: 'party confetti праздник табрик' },
  { emoji: '🎁', category: 'objects', keywords: 'gift present подарок тӯҳфа' },
  { emoji: '🎈', category: 'objects', keywords: 'balloon шарик' },
  { emoji: '🎵', category: 'objects', keywords: 'music note музыка мусиқӣ' },
  { emoji: '📸', category: 'objects', keywords: 'camera photo фото сурат' },
  { emoji: '📱', category: 'objects', keywords: 'phone mobile телефон' },
  { emoji: '💻', category: 'objects', keywords: 'laptop computer ноутбук' },
  { emoji: '⌚', category: 'objects', keywords: 'watch time часы соат' },
  { emoji: '💡', category: 'objects', keywords: 'idea bulb идея фикр' },
  { emoji: '📚', category: 'objects', keywords: 'books study книги китоб' },
  { emoji: '✏️', category: 'objects', keywords: 'pencil write карандаш' },
  { emoji: '📌', category: 'objects', keywords: 'pin закрепить' },
  { emoji: '🔔', category: 'objects', keywords: 'bell notification звонок огоҳӣ' },
  { emoji: '🔒', category: 'objects', keywords: 'lock security замок амният' },
  { emoji: '✅', category: 'objects', keywords: 'check done готово дуруст' },
  { emoji: '🏆', category: 'objects', keywords: 'trophy win победа ғолиб' },
];

const RECENT_EMOJIS_KEY = 'tajchat_recent_emojis';
const MAX_RECENT_EMOJIS = 24;

export function getRecentEmojis(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_EMOJIS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && item.length > 0);
  } catch {
    return [];
  }
}

export function recordRecentEmoji(emoji: string): string[] {
  const prev = getRecentEmojis();
  const next = [emoji, ...prev.filter((item) => item !== emoji)].slice(0, MAX_RECENT_EMOJIS);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(RECENT_EMOJIS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

const EMOJI_TOKEN_REGEX =
  /(?:[\u{1F1E6}-\u{1F1FF}]{2}|[#*0-9]\uFE0F?\u20E3|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*)/gu;

export function analyzeEmojiOnlyText(text: string): number | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const stripped = trimmed.replace(EMOJI_TOKEN_REGEX, '').replace(/\s+/g, '');
  if (stripped.length > 0) return null;

  const matches = trimmed.match(EMOJI_TOKEN_REGEX);
  if (!matches || matches.length < 1 || matches.length > 3) return null;
  return matches.length;
}

export function splitTextWithEmojis(
  text: string,
): Array<{ type: 'emoji' | 'text'; value: string }> {
  if (!text) return [];
  const segments: Array<{ type: 'emoji' | 'text'; value: string }> = [];
  const regex = new RegExp(EMOJI_TOKEN_REGEX.source, 'gu');
  let lastIndex = 0;

  for (const match of text.matchAll(regex)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      segments.push({ type: 'text', value: text.slice(lastIndex, idx) });
    }
    segments.push({ type: 'emoji', value: match[0] });
    lastIndex = idx + match[0].length;
  }

  if (lastIndex < text.length) {
    segments.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return segments;
}
