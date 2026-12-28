export type EmojiCategoryId =
  | 'recent'
  | 'smileys'
  | 'gestures'
  | 'hearts'
  | 'animals'
  | 'food'
  | 'travel'
  | 'objects'
  | 'digits';

export type EmojiSkinTone = '' | '🏻' | '🏼' | '🏽' | '🏾' | '🏿';

export const SKIN_TONE_OPTIONS: Array<{ tone: EmojiSkinTone; preview: string; label: string }> = [
  { tone: '', preview: '✋', label: 'Default' },
  { tone: '🏻', preview: '✋🏻', label: 'Light' },
  { tone: '🏼', preview: '✋🏼', label: 'Medium Light' },
  { tone: '🏽', preview: '✋🏽', label: 'Medium' },
  { tone: '🏾', preview: '✋🏾', label: 'Medium Dark' },
  { tone: '🏿', preview: '✋🏿', label: 'Dark' },
];

export interface EmojiEntry {
  emoji: string;
  category: Exclude<EmojiCategoryId, 'recent'>;
  keywords: string;
  supportsSkinTone?: boolean;
}

export const EMOJI_CATEGORY_ORDER: EmojiCategoryId[] = [
  'recent',
  'smileys',
  'gestures',
  'hearts',
  'animals',
  'food',
  'travel',
  'objects',
  'digits',
];

export const QUICK_REACTIONS: string[] = ['❤️', '👍', '😂', '🔥', '😮', '😢', '🙏'];

export const CELEBRATION_BURST_EMOJIS = new Set<string>([
  '❤️',
  '💖',
  '❤️‍🔥',
  '🎉',
  '🥳',
  '🔥',
  '🎂',
  '💐',
  '🌹',
  '💯',
  '🏆',
  '🤩',
  '🫶',
  '✨',
  '👏',
  '🥂',
]);

export const EMOJI_LIST: EmojiEntry[] = [
  // Smileys & Expressions (Rich iPhone Collection)
  { emoji: '😀', category: 'smileys', keywords: 'grinning happy smile радость улыбка табассум' },
  { emoji: '😃', category: 'smileys', keywords: 'smile happy joy веселье ханда' },
  { emoji: '😄', category: 'smileys', keywords: 'laugh happy смех шодӣ' },
  { emoji: '😁', category: 'smileys', keywords: 'grin teeth улыбка хушҳол' },
  { emoji: '😆', category: 'smileys', keywords: 'laughing xd смешно ханда' },
  { emoji: '😅', category: 'smileys', keywords: 'sweat smile нервно' },
  { emoji: '🤣', category: 'smileys', keywords: 'rofl lol ржач ханда хаха' },
  { emoji: '😂', category: 'smileys', keywords: 'joy tears lol слезы смех хаха' },
  { emoji: '🙂', category: 'smileys', keywords: 'slight smile улыбка' },
  { emoji: '🙃', category: 'smileys', keywords: 'upside down вверх ногами сарказм' },
  { emoji: '🫠', category: 'smileys', keywords: 'melting таю жара мило' },
  { emoji: '😉', category: 'smileys', keywords: 'wink подмигивание чашмак' },
  { emoji: '😊', category: 'smileys', keywords: 'blush cute мило стеснение' },
  { emoji: '😇', category: 'smileys', keywords: 'angel halo ангел фаришта' },
  { emoji: '🥰', category: 'smileys', keywords: 'love hearts влюблен меҳр люблю' },
  { emoji: '😍', category: 'smileys', keywords: 'heart eyes любовь ишқ люблю' },
  { emoji: '🤩', category: 'smileys', keywords: 'star struck wow восторг супер зур' },
  { emoji: '😘', category: 'smileys', keywords: 'kiss поцелуй бӯса чмок' },
  { emoji: '😗', category: 'smileys', keywords: 'kissing поцелуй' },
  { emoji: '☺️', category: 'smileys', keywords: 'relaxed blush тепло уют' },
  { emoji: '😚', category: 'smileys', keywords: 'kiss closed eyes' },
  { emoji: '😙', category: 'smileys', keywords: 'kiss smile' },
  { emoji: '🥲', category: 'smileys', keywords: 'smiling tear тронуло' },
  { emoji: '🥹', category: 'smileys', keywords: 'holding back tears touched милота до слез' },
  { emoji: '😋', category: 'smileys', keywords: 'yum delicious вкусно бомазза' },
  { emoji: '😛', category: 'smileys', keywords: 'tongue язык' },
  { emoji: '😜', category: 'smileys', keywords: 'tongue wink шутка' },
  { emoji: '🤪', category: 'smileys', keywords: 'zany crazy дурашливый' },
  { emoji: '😝', category: 'smileys', keywords: 'squinting tongue' },
  { emoji: '🤑', category: 'smileys', keywords: 'money mouth деньги богач пул' },
  { emoji: '🤗', category: 'smileys', keywords: 'hug объятия оғӯш обнимаю' },
  { emoji: '🤭', category: 'smileys', keywords: 'oops giggle хихи' },
  { emoji: '🫢', category: 'smileys', keywords: 'gasp ой' },
  { emoji: '🫣', category: 'smileys', keywords: 'peeking shy подглядываю' },
  { emoji: '🤫', category: 'smileys', keywords: 'shh quiet тихо хомӯш секрет' },
  { emoji: '🤔', category: 'smileys', keywords: 'think hmm думаю фикр' },
  { emoji: '🫡', category: 'smileys', keywords: 'salute есть так точно' },
  { emoji: '🤐', category: 'smileys', keywords: 'zipper mouth молчу' },
  { emoji: '🤨', category: 'smileys', keywords: 'raised eyebrow сомнение' },
  { emoji: '😐', category: 'smileys', keywords: 'neutral мех' },
  { emoji: '😑', category: 'smileys', keywords: 'expressionless покерфейс' },
  { emoji: '😶', category: 'smileys', keywords: 'no mouth без слов' },
  { emoji: '🫥', category: 'smileys', keywords: 'dotted line невидимка' },
  { emoji: '😏', category: 'smileys', keywords: 'smirk ухмылка' },
  { emoji: '😒', category: 'smileys', keywords: 'unamused недоволен' },
  { emoji: '🙄', category: 'smileys', keywords: 'eye roll закатил глаза' },
  { emoji: '😬', category: 'smileys', keywords: 'grimace неловко' },
  { emoji: '😮‍💨', category: 'smileys', keywords: 'exhale фух выдох' },
  { emoji: '🤥', category: 'smileys', keywords: 'lying врун' },
  { emoji: '😌', category: 'smileys', keywords: 'relieved спокойно ором' },
  { emoji: '😔', category: 'smileys', keywords: 'pensive грусть ғамгин' },
  { emoji: '😪', category: 'smileys', keywords: 'sleepy сонный хоболуд' },
  { emoji: '🤤', category: 'smileys', keywords: 'drool слюнки вкусно' },
  { emoji: '😴', category: 'smileys', keywords: 'sleep zzz спать хоб ночь' },
  { emoji: '😷', category: 'smileys', keywords: 'mask sick маска' },
  { emoji: '🤒', category: 'smileys', keywords: 'sick fever температура бемор' },
  { emoji: '🤕', category: 'smileys', keywords: 'hurt bandage ушиб' },
  { emoji: '🤢', category: 'smileys', keywords: 'nausea тошнота' },
  { emoji: '🤧', category: 'smileys', keywords: 'sneeze апчхи' },
  { emoji: '🥵', category: 'smileys', keywords: 'hot жарко гарм' },
  { emoji: '🥶', category: 'smileys', keywords: 'cold холодно хунук' },
  { emoji: '🥴', category: 'smileys', keywords: 'woozy пьяный' },
  { emoji: '😵', category: 'smileys', keywords: 'dizzy кружится' },
  { emoji: '😵‍💫', category: 'smileys', keywords: 'spiral гипноз' },
  { emoji: '🤯', category: 'smileys', keywords: 'mind blown взрыв мозга вау' },
  { emoji: '🤠', category: 'smileys', keywords: 'cowboy ковбой' },
  { emoji: '🥳', category: 'smileys', keywords: 'party celebrate праздник ҷашн поздравляю день рождения' },
  { emoji: '🥸', category: 'smileys', keywords: 'disguise очки усы' },
  { emoji: '😎', category: 'smileys', keywords: 'cool sunglasses крутой олӣ супер' },
  { emoji: '🤓', category: 'smileys', keywords: 'nerd glasses умник' },
  { emoji: '🧐', category: 'smileys', keywords: 'monocle inspect' },
  { emoji: '😕', category: 'smileys', keywords: 'confused растерян' },
  { emoji: '🫤', category: 'smileys', keywords: 'diagonal mouth так себе' },
  { emoji: '😟', category: 'smileys', keywords: 'worried тревога' },
  { emoji: '🙁', category: 'smileys', keywords: 'frown грустно' },
  { emoji: '😮', category: 'smileys', keywords: 'wow surprised ого ҳайрон' },
  { emoji: '😯', category: 'smileys', keywords: 'hushed ого' },
  { emoji: '😲', category: 'smileys', keywords: 'astonished шок' },
  { emoji: '😳', category: 'smileys', keywords: 'flushed смущение' },
  { emoji: '🥺', category: 'smileys', keywords: 'pleading puppy пожалуйста' },
  { emoji: '😦', category: 'smileys', keywords: 'frowning open' },
  { emoji: '😧', category: 'smileys', keywords: 'anguished' },
  { emoji: '😨', category: 'smileys', keywords: 'fearful страх' },
  { emoji: '😰', category: 'smileys', keywords: 'anxious sweat волнение' },
  { emoji: '😥', category: 'smileys', keywords: 'sad relieved' },
  { emoji: '😢', category: 'smileys', keywords: 'cry sad плачу гиря' },
  { emoji: '😭', category: 'smileys', keywords: 'sob crying рыдаю гиря' },
  { emoji: '😱', category: 'smileys', keywords: 'scream omg ужас тарс' },
  { emoji: '😖', category: 'smileys', keywords: 'confounded' },
  { emoji: '😣', category: 'smileys', keywords: 'persevere терплю' },
  { emoji: '😞', category: 'smileys', keywords: 'disappointed разочарован' },
  { emoji: '😓', category: 'smileys', keywords: 'downcast sweat' },
  { emoji: '😩', category: 'smileys', keywords: 'weary устал' },
  { emoji: '😫', category: 'smileys', keywords: 'tired усталость' },
  { emoji: '🥱', category: 'smileys', keywords: 'yawn зеваю спать' },
  { emoji: '😤', category: 'smileys', keywords: 'triumph hmph фыр' },
  { emoji: '😡', category: 'smileys', keywords: 'angry mad злость хашм' },
  { emoji: '😠', category: 'smileys', keywords: 'angry злой' },
  { emoji: '🤬', category: 'smileys', keywords: 'cursing мат ругань' },
  { emoji: '😈', category: 'smileys', keywords: 'devil smile хитрец' },
  { emoji: '👿', category: 'smileys', keywords: 'devil angry' },
  { emoji: '💀', category: 'smileys', keywords: 'skull смех до смерти' },
  { emoji: '💩', category: 'smileys', keywords: 'poop какашка прикол' },
  { emoji: '🤡', category: 'smileys', keywords: 'clown клоун' },
  { emoji: '👻', category: 'smileys', keywords: 'ghost призрак' },
  { emoji: '👽', category: 'smileys', keywords: 'alien нло' },
  { emoji: '🤖', category: 'smileys', keywords: 'robot робот ии' },
  { emoji: '😺', category: 'smileys', keywords: 'cat smile кот' },
  { emoji: '😸', category: 'smileys', keywords: 'cat grin кот' },
  { emoji: '😹', category: 'smileys', keywords: 'cat joy кот смех' },
  { emoji: '😻', category: 'smileys', keywords: 'cat heart любовь' },
  { emoji: '🫂', category: 'smileys', keywords: 'hug people объятия поддержка' },

  // Gestures & People (with skin-tone support)
  { emoji: '👍', category: 'gestures', keywords: 'thumbs up like ok класс олӣ хуб ок', supportsSkinTone: true },
  { emoji: '👎', category: 'gestures', keywords: 'thumbs down dislike дизлайк', supportsSkinTone: true },
  { emoji: '👏', category: 'gestures', keywords: 'clap applause браво аплодисменты', supportsSkinTone: true },
  { emoji: '🙌', category: 'gestures', keywords: 'raise hands ура муборак', supportsSkinTone: true },
  { emoji: '🫶', category: 'gestures', keywords: 'heart hands люблю сердце', supportsSkinTone: true },
  { emoji: '👐', category: 'gestures', keywords: 'open hands', supportsSkinTone: true },
  { emoji: '🤲', category: 'gestures', keywords: 'palms up дуо молитва', supportsSkinTone: true },
  { emoji: '🤝', category: 'gestures', keywords: 'handshake deal рукопожатие дӯстӣ договорились' },
  { emoji: '🙏', category: 'gestures', keywords: 'please thanks pray спасибо раҳмат рахмат дуо', supportsSkinTone: true },
  { emoji: '✍️', category: 'gestures', keywords: 'write пишу', supportsSkinTone: true },
  { emoji: '💅', category: 'gestures', keywords: 'nail polish маникюр красота', supportsSkinTone: true },
  { emoji: '🤳', category: 'gestures', keywords: 'selfie селфи', supportsSkinTone: true },
  { emoji: '💪', category: 'gestures', keywords: 'muscle strong сила қувва мощь', supportsSkinTone: true },
  { emoji: '✌️', category: 'gestures', keywords: 'peace victory мир сулҳ', supportsSkinTone: true },
  { emoji: '🤞', category: 'gestures', keywords: 'crossed fingers удачи барор', supportsSkinTone: true },
  { emoji: '🫰', category: 'gestures', keywords: 'finger heart мини сердце', supportsSkinTone: true },
  { emoji: '🤟', category: 'gestures', keywords: 'love you', supportsSkinTone: true },
  { emoji: '🤘', category: 'gestures', keywords: 'rock', supportsSkinTone: true },
  { emoji: '🤙', category: 'gestures', keywords: 'call me позвони алло', supportsSkinTone: true },
  { emoji: '👌', category: 'gestures', keywords: 'ok perfect отлично хуб ок', supportsSkinTone: true },
  { emoji: '🤌', category: 'gestures', keywords: 'pinched fingers идеально шедевр', supportsSkinTone: true },
  { emoji: '🤏', category: 'gestures', keywords: 'pinch little чуть', supportsSkinTone: true },
  { emoji: '👋', category: 'gestures', keywords: 'wave hello bye привет салом хайр', supportsSkinTone: true },
  { emoji: '🤚', category: 'gestures', keywords: 'raised back hand', supportsSkinTone: true },
  { emoji: '🖐️', category: 'gestures', keywords: 'hand five пять', supportsSkinTone: true },
  { emoji: '✋', category: 'gestures', keywords: 'stop hand салом', supportsSkinTone: true },
  { emoji: '🖖', category: 'gestures', keywords: 'vulcan salute' },
  { emoji: '🫱', category: 'gestures', keywords: 'rightwards hand', supportsSkinTone: true },
  { emoji: '🫲', category: 'gestures', keywords: 'leftwards hand', supportsSkinTone: true },
  { emoji: '☝️', category: 'gestures', keywords: 'up point внимание', supportsSkinTone: true },
  { emoji: '👆', category: 'gestures', keywords: 'backhand up вверх', supportsSkinTone: true },
  { emoji: '👇', category: 'gestures', keywords: 'down point вниз', supportsSkinTone: true },
  { emoji: '👈', category: 'gestures', keywords: 'left point влево', supportsSkinTone: true },
  { emoji: '👉', category: 'gestures', keywords: 'right point вправо', supportsSkinTone: true },
  { emoji: '👊', category: 'gestures', keywords: 'fist bump брат кулак', supportsSkinTone: true },
  { emoji: '✊', category: 'gestures', keywords: 'raised fist победа', supportsSkinTone: true },
  { emoji: '🤛', category: 'gestures', keywords: 'left fist', supportsSkinTone: true },
  { emoji: '🤜', category: 'gestures', keywords: 'right fist', supportsSkinTone: true },
  { emoji: '🤦', category: 'gestures', keywords: 'facepalm фейспалм', supportsSkinTone: true },
  { emoji: '🤷', category: 'gestures', keywords: 'shrug не знаю хз', supportsSkinTone: true },
  { emoji: '🙋', category: 'gestures', keywords: 'raising hand я тут', supportsSkinTone: true },
  { emoji: '🙇', category: 'gestures', keywords: 'bow поклон', supportsSkinTone: true },
  { emoji: '💃', category: 'gestures', keywords: 'dance танец праздник', supportsSkinTone: true },
  { emoji: '🕺', category: 'gestures', keywords: 'man dancing танец', supportsSkinTone: true },
  { emoji: '🏃', category: 'gestures', keywords: 'running бегу спешу', supportsSkinTone: true },
  { emoji: '🚶', category: 'gestures', keywords: 'walking иду', supportsSkinTone: true },
  { emoji: '👑', category: 'gestures', keywords: 'crown king queen корона' },
  { emoji: '👼', category: 'gestures', keywords: 'baby angel ангел', supportsSkinTone: true },

  // Hearts, Love & Celebration
  { emoji: '❤️', category: 'hearts', keywords: 'red heart love сердце любовь дил ишқ люблю' },
  { emoji: '🩷', category: 'hearts', keywords: 'pink heart розовый любовь' },
  { emoji: '🧡', category: 'hearts', keywords: 'orange heart оранжевое сердце' },
  { emoji: '💛', category: 'hearts', keywords: 'yellow heart желтое сердце' },
  { emoji: '💚', category: 'hearts', keywords: 'green heart зеленое сердце' },
  { emoji: '💙', category: 'hearts', keywords: 'blue heart синее сердце' },
  { emoji: '🩵', category: 'hearts', keywords: 'light blue heart голубое' },
  { emoji: '💜', category: 'hearts', keywords: 'purple heart фиолетовый бунафш' },
  { emoji: '🤎', category: 'hearts', keywords: 'brown heart' },
  { emoji: '🖤', category: 'hearts', keywords: 'black heart черное' },
  { emoji: '🩶', category: 'hearts', keywords: 'grey heart' },
  { emoji: '🤍', category: 'hearts', keywords: 'white heart чистое' },
  { emoji: '💔', category: 'hearts', keywords: 'broken heart разбитое сердце' },
  { emoji: '❤️‍🔥', category: 'hearts', keywords: 'heart fire огонь любовь' },
  { emoji: '❤️‍🩹', category: 'hearts', keywords: 'mending heart заживление' },
  { emoji: '❣️', category: 'hearts', keywords: 'heart exclamation' },
  { emoji: '💕', category: 'hearts', keywords: 'two hearts два сердца' },
  { emoji: '💞', category: 'hearts', keywords: 'revolving hearts' },
  { emoji: '💓', category: 'hearts', keywords: 'beating heart' },
  { emoji: '💗', category: 'hearts', keywords: 'growing heart' },
  { emoji: '💖', category: 'hearts', keywords: 'sparkling heart' },
  { emoji: '💘', category: 'hearts', keywords: 'cupid arrow' },
  { emoji: '💝', category: 'hearts', keywords: 'gift heart подарок' },
  { emoji: '💟', category: 'hearts', keywords: 'heart decoration' },
  { emoji: '💋', category: 'hearts', keywords: 'kiss mark поцелуй губы чмок' },
  { emoji: '💌', category: 'hearts', keywords: 'love letter письмо' },
  { emoji: '💍', category: 'hearts', keywords: 'ring wedding кольцо свадьба туй' },
  { emoji: '💐', category: 'hearts', keywords: 'bouquet букет гулдаста поздравляю' },
  { emoji: '🌹', category: 'hearts', keywords: 'rose flower роза гул' },
  { emoji: '🌷', category: 'hearts', keywords: 'tulip тюльпан лола весна' },
  { emoji: '🌺', category: 'hearts', keywords: 'hibiscus цветок' },
  { emoji: '🌸', category: 'hearts', keywords: 'cherry blossom сакура весна' },
  { emoji: '🌻', category: 'hearts', keywords: 'sunflower подсолнух' },
  { emoji: '✨', category: 'hearts', keywords: 'sparkles звезды блеск дурахш магия' },
  { emoji: '🔥', category: 'hearts', keywords: 'fire hot огонь оташ топ' },
  { emoji: '💥', category: 'hearts', keywords: 'boom взрыв бомба' },
  { emoji: '💫', category: 'hearts', keywords: 'dizzy star комета' },
  { emoji: '💯', category: 'hearts', keywords: '100 hundred сотка' },
  { emoji: '🎉', category: 'hearts', keywords: 'party праздник салют ура поздравляю' },
  { emoji: '🎊', category: 'hearts', keywords: 'confetti конфетти' },
  { emoji: '🎈', category: 'hearts', keywords: 'balloon шарик праздник' },
  { emoji: '🎁', category: 'hearts', keywords: 'gift подарок тӯҳфа' },
  { emoji: '🎀', category: 'hearts', keywords: 'ribbon бант' },
  { emoji: '🎆', category: 'hearts', keywords: 'fireworks фейерверк салют' },
  { emoji: '🎇', category: 'hearts', keywords: 'sparkler бенгальский огонь' },

  // Animals & Nature
  { emoji: '🐶', category: 'animals', keywords: 'dog собака саг' },
  { emoji: '🐱', category: 'animals', keywords: 'cat кот гурба' },
  { emoji: '🐭', category: 'animals', keywords: 'mouse мышь муш' },
  { emoji: '🐹', category: 'animals', keywords: 'hamster хомяк' },
  { emoji: '🐰', category: 'animals', keywords: 'rabbit заяц харгӯш' },
  { emoji: '🦊', category: 'animals', keywords: 'fox лиса рӯбоҳ' },
  { emoji: '🐻', category: 'animals', keywords: 'bear медведь хирс' },
  { emoji: '🐼', category: 'animals', keywords: 'panda панда' },
  { emoji: '🐻‍❄️', category: 'animals', keywords: 'polar bear белый медведь' },
  { emoji: '🐨', category: 'animals', keywords: 'koala коала' },
  { emoji: '🐯', category: 'animals', keywords: 'tiger тигр паланг' },
  { emoji: '🦁', category: 'animals', keywords: 'lion лев шер' },
  { emoji: '🐮', category: 'animals', keywords: 'cow корова гов' },
  { emoji: '🐷', category: 'animals', keywords: 'pig свинка' },
  { emoji: '🐸', category: 'animals', keywords: 'frog лягушка' },
  { emoji: '🐵', category: 'animals', keywords: 'monkey обезьяна маймун' },
  { emoji: '🙈', category: 'animals', keywords: 'see no evil ой не смотрю' },
  { emoji: '🙉', category: 'animals', keywords: 'hear no evil не слышу' },
  { emoji: '🙊', category: 'animals', keywords: 'speak no evil молчу' },
  { emoji: '🐔', category: 'animals', keywords: 'chicken курица мурғ' },
  { emoji: '🐧', category: 'animals', keywords: 'penguin пингвин' },
  { emoji: '🐦', category: 'animals', keywords: 'bird птица паранда' },
  { emoji: '🦅', category: 'animals', keywords: 'eagle орел уқоб' },
  { emoji: '🕊️', category: 'animals', keywords: 'dove голубь кабутар' },
  { emoji: '🦉', category: 'animals', keywords: 'owl сова бум' },
  { emoji: '🐺', category: 'animals', keywords: 'wolf волк гург' },
  { emoji: '🐴', category: 'animals', keywords: 'horse лошадь асп' },
  { emoji: '🦄', category: 'animals', keywords: 'unicorn единорог' },
  { emoji: '🐝', category: 'animals', keywords: 'bee пчела занбӯр' },
  { emoji: '🦋', category: 'animals', keywords: 'butterfly бабочка шапарак' },
  { emoji: '🐞', category: 'animals', keywords: 'ladybug божья коровка' },
  { emoji: '🐢', category: 'animals', keywords: 'turtle черепаха сангпушт' },
  { emoji: '🐍', category: 'animals', keywords: 'snake змея мор' },
  { emoji: '🐬', category: 'animals', keywords: 'dolphin дельфин' },
  { emoji: '🐳', category: 'animals', keywords: 'whale кит' },
  { emoji: '🦈', category: 'animals', keywords: 'shark акула' },
  { emoji: '🐙', category: 'animals', keywords: 'octopus осьминог' },
  { emoji: '🌴', category: 'animals', keywords: 'palm пальма отдых' },
  { emoji: '🌲', category: 'animals', keywords: 'pine tree ёлка арча' },
  { emoji: '🍀', category: 'animals', keywords: 'clover клевер удача' },

  // Food & Drinks
  { emoji: '☕', category: 'food', keywords: 'coffee tea кофе чай чой қаҳва' },
  { emoji: '🍵', category: 'food', keywords: 'green tea пиала чой чай' },
  { emoji: '🫖', category: 'food', keywords: 'teapot чайник чойник чай' },
  { emoji: '🧋', category: 'food', keywords: 'boba tea напиток' },
  { emoji: '🥤', category: 'food', keywords: 'cup drink напиток' },
  { emoji: '🧃', category: 'food', keywords: 'juice сок шарбат' },
  { emoji: '🥂', category: 'food', keywords: 'toast cheers тост праздник ура' },
  { emoji: '🍾', category: 'food', keywords: 'champagne шампанское праздник' },
  { emoji: '🍏', category: 'food', keywords: 'green apple яблоко' },
  { emoji: '🍎', category: 'food', keywords: 'apple яблоко себ' },
  { emoji: '🍐', category: 'food', keywords: 'pear груша нок' },
  { emoji: '🍊', category: 'food', keywords: 'orange мандарин апельсин' },
  { emoji: '🍋', category: 'food', keywords: 'lemon лимон' },
  { emoji: '🍌', category: 'food', keywords: 'banana банан' },
  { emoji: '🍉', category: 'food', keywords: 'watermelon арбуз тарбуз' },
  { emoji: '🍈', category: 'food', keywords: 'melon дыня харбуза' },
  { emoji: '🍇', category: 'food', keywords: 'grapes виноград ангур' },
  { emoji: '🍓', category: 'food', keywords: 'strawberry клубника қулфинай' },
  { emoji: '🍒', category: 'food', keywords: 'cherry вишня гелос' },
  { emoji: '🍑', category: 'food', keywords: 'peach персик шафтолу' },
  { emoji: '🥭', category: 'food', keywords: 'mango манго' },
  { emoji: '🍍', category: 'food', keywords: 'pineapple ананас' },
  { emoji: '🍅', category: 'food', keywords: 'tomato помидор' },
  { emoji: '🥐', category: 'food', keywords: 'croissant круассан' },
  { emoji: '🥖', category: 'food', keywords: 'bread хлеб нон' },
  { emoji: '🫓', category: 'food', keywords: 'flatbread лепешка нон чапоти' },
  { emoji: '🧀', category: 'food', keywords: 'cheese сыр панир' },
  { emoji: '🍗', category: 'food', keywords: 'chicken leg мясо курица' },
  { emoji: '🥩', category: 'food', keywords: 'meat steak мясо стейк гушт' },
  { emoji: '🍖', category: 'food', keywords: 'meat bone мясо' },
  { emoji: '🍕', category: 'food', keywords: 'pizza пицца' },
  { emoji: '🍔', category: 'food', keywords: 'burger бургер' },
  { emoji: '🍟', category: 'food', keywords: 'fries картошка фри' },
  { emoji: '🌭', category: 'food', keywords: 'hotdog хотдог' },
  { emoji: '🥙', category: 'food', keywords: 'flatbread шаурма донер' },
  { emoji: '🍲', category: 'food', keywords: 'plov stew плов ош шӯрбо' },
  { emoji: '🥗', category: 'food', keywords: 'salad салат' },
  { emoji: '🥟', category: 'food', keywords: 'dumpling манты пельмени самбуса' },
  { emoji: '🍣', category: 'food', keywords: 'sushi суши роллы' },
  { emoji: '🍦', category: 'food', keywords: 'ice cream мороженое яхмос' },
  { emoji: '🍩', category: 'food', keywords: 'donut пончик' },
  { emoji: '🍪', category: 'food', keywords: 'cookie печенье' },
  { emoji: '🎂', category: 'food', keywords: 'birthday cake торт день рождения' },
  { emoji: '🍰', category: 'food', keywords: 'cake торт кулча' },
  { emoji: '🍫', category: 'food', keywords: 'chocolate шоколад' },
  { emoji: '🍬', category: 'food', keywords: 'candy конфета қанд' },
  { emoji: '🍯', category: 'food', keywords: 'honey мед асал' },

  // Travel, Places, Weather & Flags
  { emoji: '🏔️', category: 'travel', keywords: 'mountain pamir горы кӯҳ помир' },
  { emoji: '⛰️', category: 'travel', keywords: 'mountain гора кӯҳ' },
  { emoji: '🌄', category: 'travel', keywords: 'sunrise рассвет субҳ доброе утро' },
  { emoji: '🌅', category: 'travel', keywords: 'sunset закат ғуруб' },
  { emoji: '🌃', category: 'travel', keywords: 'night city ночной город' },
  { emoji: '🌙', category: 'travel', keywords: 'moon ночь моҳ шаб спокойной ночи' },
  { emoji: '☀️', category: 'travel', keywords: 'sun солнце офтоб утро' },
  { emoji: '🌤️', category: 'travel', keywords: 'partly sunny погода' },
  { emoji: '🌧️', category: 'travel', keywords: 'rain дождь борон' },
  { emoji: '❄️', category: 'travel', keywords: 'snow снег барф' },
  { emoji: '⭐', category: 'travel', keywords: 'star звезда ситора' },
  { emoji: '🌟', category: 'travel', keywords: 'glowing star звезда' },
  { emoji: '🌈', category: 'travel', keywords: 'rainbow радуга тирукамон' },
  { emoji: '✈️', category: 'travel', keywords: 'plane flight самолет ҳавопаймо' },
  { emoji: '🚀', category: 'travel', keywords: 'rocket ракета погнали' },
  { emoji: '🚗', category: 'travel', keywords: 'car машина мошин еду' },
  { emoji: '🚕', category: 'travel', keywords: 'taxi такси' },
  { emoji: '🚙', category: 'travel', keywords: 'suv джип машина' },
  { emoji: '🚌', category: 'travel', keywords: 'bus автобус' },
  { emoji: '🚆', category: 'travel', keywords: 'train поезд қатора' },
  { emoji: '🚲', category: 'travel', keywords: 'bike велосипед' },
  { emoji: '🛵', category: 'travel', keywords: 'scooter мопед доставка' },
  { emoji: '🏠', category: 'travel', keywords: 'home house дом хона' },
  { emoji: '🏢', category: 'travel', keywords: 'office здание офис' },
  { emoji: '🕌', category: 'travel', keywords: 'mosque мечеть масҷид ид' },
  { emoji: '🏙️', category: 'travel', keywords: 'city душанбе город шаҳр' },
  { emoji: '🏖️', category: 'travel', keywords: 'beach пляж море' },
  { emoji: '🗺️', category: 'travel', keywords: 'map карта локация' },
  { emoji: '🧭', category: 'travel', keywords: 'compass компас' },
  { emoji: '🌍', category: 'travel', keywords: 'earth world мир ҷаҳон' },
  { emoji: '🇹🇯', category: 'travel', keywords: 'tajikistan flag таджикистан тоҷикистон душанбе' },
  { emoji: '🇷🇺', category: 'travel', keywords: 'russia россия москва' },
  { emoji: '🇺🇿', category: 'travel', keywords: 'uzbekistan узбекистан' },
  { emoji: '🇰🇿', category: 'travel', keywords: 'kazakhstan казахстан' },
  { emoji: '🇰🇬', category: 'travel', keywords: 'kyrgyzstan кыргызстан' },
  { emoji: '🇹🇷', category: 'travel', keywords: 'turkey турция' },
  { emoji: '🇦🇪', category: 'travel', keywords: 'uae dubai дубай эмираты' },
  { emoji: '🇨🇳', category: 'travel', keywords: 'china китай' },
  { emoji: '🇺🇸', category: 'travel', keywords: 'usa сша америка' },
  { emoji: '🇩🇪', category: 'travel', keywords: 'germany германия' },
  { emoji: '🇬🇧', category: 'travel', keywords: 'uk великобритания лондон' },

  // Objects, Sport, Business & Music
  { emoji: '🎉', category: 'objects', keywords: 'party confetti праздник табрик поздравляю ура' },
  { emoji: '🎁', category: 'objects', keywords: 'gift present подарок тӯҳфа' },
  { emoji: '🎈', category: 'objects', keywords: 'balloon шарик праздник' },
  { emoji: '🪩', category: 'objects', keywords: 'disco party туса' },
  { emoji: '🧿', category: 'objects', keywords: 'nazar amulet оберег чашм' },
  { emoji: '🎵', category: 'objects', keywords: 'music note музыка мусиқӣ' },
  { emoji: '🎶', category: 'objects', keywords: 'music notes музыка' },
  { emoji: '🎧', category: 'objects', keywords: 'headphones наушники музыка' },
  { emoji: '🎤', category: 'objects', keywords: 'mic микрофон песня' },
  { emoji: '🎸', category: 'objects', keywords: 'guitar гитара' },
  { emoji: '⚽', category: 'objects', keywords: 'soccer football футбол гол' },
  { emoji: '🏀', category: 'objects', keywords: 'basketball баскетбол' },
  { emoji: '🥊', category: 'objects', keywords: 'boxing бокс мма' },
  { emoji: '🏋️', category: 'objects', keywords: 'gym тренировка зал' },
  { emoji: '🥇', category: 'objects', keywords: 'gold medal золото 1 место' },
  { emoji: '🏆', category: 'objects', keywords: 'trophy win победа ғолиб чемпион' },
  { emoji: '🎮', category: 'objects', keywords: 'game игра геймер' },
  { emoji: '📸', category: 'objects', keywords: 'camera photo фото сурат' },
  { emoji: '🎥', category: 'objects', keywords: 'movie camera видео' },
  { emoji: '📱', category: 'objects', keywords: 'phone mobile телефон' },
  { emoji: '📲', category: 'objects', keywords: 'phone call звонок ало' },
  { emoji: '💻', category: 'objects', keywords: 'laptop computer ноутбук работа' },
  { emoji: '⌚', category: 'objects', keywords: 'watch time часы соат' },
  { emoji: '💡', category: 'objects', keywords: 'idea bulb идея фикр' },
  { emoji: '📚', category: 'objects', keywords: 'books study книги китоб' },
  { emoji: '✏️', category: 'objects', keywords: 'pencil write карандаш' },
  { emoji: '📌', category: 'objects', keywords: 'pin закрепить' },
  { emoji: '📎', category: 'objects', keywords: 'paperclip скрепка файл' },
  { emoji: '💼', category: 'objects', keywords: 'briefcase бизнес работа дело' },
  { emoji: '💰', category: 'objects', keywords: 'money bag деньги пул' },
  { emoji: '💵', category: 'objects', keywords: 'dollar cash деньги доллар' },
  { emoji: '💳', category: 'objects', keywords: 'credit card карта оплата' },
  { emoji: '💎', category: 'objects', keywords: 'diamond gem алмаз супер вип' },
  { emoji: '👑', category: 'objects', keywords: 'crown vip корона легенда' },
  { emoji: '🔑', category: 'objects', keywords: 'key ключ калид' },
  { emoji: '🔔', category: 'objects', keywords: 'bell notification звонок огоҳӣ' },
  { emoji: '🔒', category: 'objects', keywords: 'lock security замок амният секрет' },
  { emoji: '🔓', category: 'objects', keywords: 'unlock открыто' },
  { emoji: '🛡️', category: 'objects', keywords: 'shield защита' },
  { emoji: '✅', category: 'objects', keywords: 'check done готово дуруст ок' },

  // Digits & Symbols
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
];

const RECENT_EMOJIS_KEY = 'tajchat_recent_emojis';
const SKIN_TONE_KEY = 'tajchat_emoji_skin_tone';
const MAX_RECENT_EMOJIS = 32;

export function getSavedEmojiSkinTone(): EmojiSkinTone {
  if (typeof window === 'undefined') return '';
  try {
    const raw = window.localStorage.getItem(SKIN_TONE_KEY) || '';
    if (raw === '🏻' || raw === '🏼' || raw === '🏽' || raw === '🏾' || raw === '🏿') {
      return raw;
    }
    return '';
  } catch {
    return '';
  }
}

export function saveEmojiSkinTone(tone: EmojiSkinTone): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SKIN_TONE_KEY, tone);
  } catch {
    // Ignore storage errors
  }
}

export function applyEmojiSkinTone(entry: EmojiEntry, tone: EmojiSkinTone): string {
  if (!entry.supportsSkinTone || !tone) return entry.emoji;
  return `${entry.emoji.replace(/\uFE0F$/, '')}${tone}`;
}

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

export function findSmartEmojiMatches(
  queryText: string,
  skinTone: EmojiSkinTone = '',
  limit = 6,
): string[] {
  const tokens = queryText
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return [];
  const lastWord = tokens[tokens.length - 1];
  const scored: Array<{ emoji: string; score: number }> = [];

  for (const item of EMOJI_LIST) {
    const kw = item.keywords.toLowerCase();
    const words = kw.split(/\s+/);
    let score = 0;
    if (words.includes(lastWord)) score += 3;
    else if (lastWord.length >= 3 && kw.includes(lastWord)) score += 1;
    if (score > 0) {
      scored.push({ emoji: applyEmojiSkinTone(item, skinTone), score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of scored) {
    if (!seen.has(entry.emoji)) {
      seen.add(entry.emoji);
      out.push(entry.emoji);
      if (out.length >= limit) break;
    }
  }
  return out;
}
