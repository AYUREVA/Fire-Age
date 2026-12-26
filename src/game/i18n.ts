import type { LevelOutcome } from './analytics';
import { type PlatformLanguage, getPlatformLanguage, hasYandexSdk, normalizeLanguage } from './platform';
import { type MetaLevels, getProgress, setSavedLanguage } from './save';

// =====================================================================
//  Локализация интерфейса (русский и английский языки, требование 2.14).
//
//  При запуске на Яндекс Играх язык определяется автоматически через
//  ysdk.environment.i18n.lang (русский для ru/be/kk/uk/uz, английский —
//  международный фолбэк). В обычной веб-версии учитывается параметр ?lang=,
//  ручной выбор из настроек или язык браузера. В табличке «Настройки»
//  игрок может переключить язык в любой момент.
//
//  Внутренние идентификаторы достижений, сохранений и событий аналитики
//  от выбранного языка не зависят.
// =====================================================================

export type Texts = {
  menu: {
    chooseEpoch: string;
    chooseLevel: string;
    upgrades: string;
    settings: string;
    back: string;
    next: string;
    soon: string;
    starsOf: (got: number, max: number) => string;
    epochDone: (epochUpper: string) => string;
    epochSoon: (epochUpper: string) => string;
    comingInUpdate: string;
    max: string;
    availableStars: (count: number) => string;
  };
  epochs: readonly [string, string, string, string, string, string];
  levels: readonly [string, string, string, string, string];
  metaUpgrades: Record<keyof MetaLevels, { name: string; text: string }>;
  settings: {
    soundTitle: string;
    soundSub: string;
    volumeTitle: string;
    volumeSub: string;
    effectsTitle: string;
    effectsSub: string;
    langTitle: string;
    langSub: string;
    langValue: string;
    on: string;
    off: string;
  };
  ready: {
    pressToStart: string;
  };
  pause: {
    title: string;
    resume: string;
    restart: string;
    menu: string;
  };
  result: {
    outcomes: Record<LevelOutcome, { title: string; subtitle?: string }>;
    nextEpoch: string;
    next: string;
    restart: string;
    menu: string;
    stats: {
      days: string;
      wood: string;
      meat: string;
      fish: string;
      fed: string;
      hungry: string;
      tusks: string;
      wolves: string;
      bossTime: string;
    };
  };
  stars: {
    defeatMammoth: string;
    defeatMammothShort: string;
    surviveDawn: string;
    surviveDawnShort: string;
    heatAbove: (mark: number) => string;
    heatAboveShort: (mark: number) => string;
    feedTravelers: (shown: string) => string;
    feedTravelersShort: (shown: string) => string;
  };
  tutorial: readonly [string, string, string, string, string, string];
  phase: {
    untilDawn: string;
    nightBanner: (day: number) => string;
    morningBanner: (day: number) => string;
    burnsFaster: string;
    walkSlower: string;
  };
  boss: {
    name: string;
    enragedBar: string;
    introTitle: string;
    introSub: string;
    introChip: string;
    defeatedStamp: string;
    rageFloat: string;
    comboHit: (combo: number) => string;
  };
  carry: {
    max: string;
  };
  achievements: {
    toastTitle: string;
    names: Record<string, string>;
  };
};

const STRINGS: Record<PlatformLanguage, Texts> = {
  ru: {
    menu: {
      chooseEpoch: 'Выбери эпоху',
      chooseLevel: 'Выбери уровень',
      upgrades: 'Улучшения',
      settings: 'Настройки',
      back: 'Назад',
      next: 'Дальше',
      soon: 'Скоро',
      starsOf: (got, max) => `${got} из ${max}`,
      epochDone: (epochUpper) => `${epochUpper} ПРОЙДЕН`,
      epochSoon: (epochUpper) => `СКОРО: ${epochUpper}`,
      comingInUpdate: 'выйдет в обновлении',
      max: 'Макс',
      availableStars: (count) => `Можно потратить звёзд: ${count}`,
    },
    epochs: ['Каменный век', 'Бронзовый век', 'Средневековье', 'Эпоха пара', 'Полярная станция', 'Будущее'],
    levels: ['Первый ужин', 'Волки и частокол', 'Прорубь', 'Помощники', 'Мамонт'],
    metaUpgrades: {
      speed: { name: 'Быстрые ноги', text: '+5% к скорости' },
      capacity: { name: 'Крепкая спина', text: '+2 в каждую колонку' },
      startWood: { name: 'Запас хвороста', text: '+2 связки в поленнице' },
    },
    settings: {
      soundTitle: 'Звук',
      soundSub: 'Все звуки в игре',
      volumeTitle: 'Громкость',
      volumeSub: 'Сила звуков и боя',
      effectsTitle: 'Снег и тряска',
      effectsSub: 'Метель и дрожь экрана',
      langTitle: 'Язык',
      langSub: 'Язык интерфейса',
      langValue: 'РУС',
      on: 'Вкл',
      off: 'Выкл',
    },
    ready: {
      pressToStart: 'Нажми, чтобы начать',
    },
    pause: {
      title: 'ПАУЗА',
      resume: 'Продолжить',
      restart: 'Заново',
      menu: 'В меню',
    },
    result: {
      outcomes: {
        dawn: { title: 'РАССВЕТ!', subtitle: 'Племя пережило ночь' },
        fireOut: { title: 'КОСТЁР ПОГАС', subtitle: 'Племя замёрзло…' },
        bossDefeated: { title: 'МАМОНТ ПОВЕРЖЕН!' },
        bossSunset: { title: 'МАМОНТ РАЗОРИЛ ЛАГЕРЬ', subtitle: 'Закат наступил раньше' },
      },
      nextEpoch: 'Следующая\nэпоха →',
      next: 'Дальше',
      restart: 'Заново',
      menu: 'В меню',
      stats: {
        days: 'Пережито суток',
        wood: 'Добыто хвороста',
        meat: 'Пожарено мяса',
        fish: 'Пожарено рыбы',
        fed: 'Накормлено путников',
        hungry: 'Ушло голодными',
        tusks: 'Заработано клыков',
        wolves: 'Отогнано волков',
        bossTime: 'Время боя',
      },
    },
    stars: {
      defeatMammoth: 'Победи мамонта',
      defeatMammothShort: 'Мамонт',
      surviveDawn: 'Доживи до рассвета',
      surviveDawnShort: 'Рассвет',
      heatAbove: (mark) => `Жар не ниже ${mark}%`,
      heatAboveShort: (mark) => `Жар ≥ ${mark}%`,
      feedTravelers: (shown) => `Накорми путников ${shown}`,
      feedTravelersShort: (shown) => `Путники ${shown}`,
    },
    tutorial: [
      'Сруби куст',
      'Отнеси хворост к костру',
      'Поймай кролика',
      'Пожарь мясо',
      'Отнеси мясо на стол',
      'Собери клыки',
    ],
    phase: {
      untilDawn: 'ДО РАССВЕТА',
      nightBanner: (day) => `НОЧЬ ${day} · МЕТЕЛЬ!`,
      morningBanner: (day) => `РАССВЕТ · ДЕНЬ ${day}`,
      burnsFaster: 'горит быстрее',
      walkSlower: 'идёшь медленнее',
    },
    boss: {
      name: 'Мамонт',
      enragedBar: 'Мамонт в ярости!',
      introTitle: 'МАМОНТ',
      introSub: 'ГРОЗА ЛЕДНИКА',
      introChip: 'Победи его до заката',
      defeatedStamp: 'ПОВЕРЖЕН!',
      rageFloat: 'ЯРОСТЬ!',
      comboHit: (combo) => `×${combo} УДАР!`,
    },
    carry: {
      max: 'МАКС',
    },
    achievements: {
      toastTitle: 'НОВОЕ ДОСТИЖЕНИЕ',
      names: {
        firstSupper: 'Первый ужин',
        noCrumbsForWolves: 'Ни крошки волкам',
        fisher: 'Рыбак',
        mammothSlayer: 'Победитель мамонта',
      },
    },
  },

  en: {
    menu: {
      chooseEpoch: 'Choose an epoch',
      chooseLevel: 'Choose a level',
      upgrades: 'Upgrades',
      settings: 'Settings',
      back: 'Back',
      next: 'Next',
      soon: 'Soon',
      starsOf: (got, max) => `${got} of ${max}`,
      epochDone: (epochUpper) => `${epochUpper} COMPLETE`,
      epochSoon: (epochUpper) => `SOON: ${epochUpper}`,
      comingInUpdate: 'coming in an update',
      max: 'Max',
      availableStars: (count) => `Available stars: ${count}`,
    },
    epochs: ['Stone Age', 'Bronze Age', 'Middle Ages', 'Steam Age', 'Polar Station', 'Future'],
    levels: ['First Supper', 'Wolves & Fence', 'Ice Hole', 'Helpers', 'Mammoth'],
    metaUpgrades: {
      speed: { name: 'Swift Feet', text: '+5% movement speed' },
      capacity: { name: 'Strong Back', text: '+2 per carry stack' },
      startWood: { name: 'Wood Reserve', text: '+2 starting wood' },
    },
    settings: {
      soundTitle: 'Sound',
      soundSub: 'All game audio',
      volumeTitle: 'Volume',
      volumeSub: 'Effects loudness',
      effectsTitle: 'Snow & Shake',
      effectsSub: 'Blizzard & camera shake',
      langTitle: 'Language',
      langSub: 'Interface language',
      langValue: 'ENG',
      on: 'On',
      off: 'Off',
    },
    ready: {
      pressToStart: 'Tap or press to start',
    },
    pause: {
      title: 'PAUSED',
      resume: 'Resume',
      restart: 'Restart',
      menu: 'Menu',
    },
    result: {
      outcomes: {
        dawn: { title: 'DAWN!', subtitle: 'The tribe survived the night' },
        fireOut: { title: 'FIRE WENT OUT', subtitle: 'The tribe froze…' },
        bossDefeated: { title: 'MAMMOTH DEFEATED!' },
        bossSunset: { title: 'CAMP DESTROYED', subtitle: 'Sunset came first' },
      },
      nextEpoch: 'Next\nEpoch →',
      next: 'Next',
      restart: 'Restart',
      menu: 'Menu',
      stats: {
        days: 'Days survived',
        wood: 'Wood gathered',
        meat: 'Meat cooked',
        fish: 'Fish cooked',
        fed: 'Travelers fed',
        hungry: 'Left hungry',
        tusks: 'Tusks earned',
        wolves: 'Wolves driven off',
        bossTime: 'Fight time',
      },
    },
    stars: {
      defeatMammoth: 'Defeat Mammoth',
      defeatMammothShort: 'Mammoth',
      surviveDawn: 'Survive till dawn',
      surviveDawnShort: 'Dawn',
      heatAbove: (mark) => `Heat above ${mark}%`,
      heatAboveShort: (mark) => `Heat ≥ ${mark}%`,
      feedTravelers: (shown) => `Feed travelers ${shown}`,
      feedTravelersShort: (shown) => `Fed ${shown}`,
    },
    tutorial: [
      'Chop a bush',
      'Bring wood to the fire',
      'Catch a rabbit',
      'Roast the meat',
      'Put meat on the table',
      'Collect tusks',
    ],
    phase: {
      untilDawn: 'UNTIL DAWN',
      nightBanner: (day) => `NIGHT ${day} · BLIZZARD!`,
      morningBanner: (day) => `DAWN · DAY ${day}`,
      burnsFaster: 'burns faster',
      walkSlower: 'walk slower',
    },
    boss: {
      name: 'Mammoth',
      enragedBar: 'Mammoth enraged!',
      introTitle: 'MAMMOTH',
      introSub: 'GLACIER TERROR',
      introChip: 'Defeat before sunset',
      defeatedStamp: 'DEFEATED!',
      rageFloat: 'RAGE!',
      comboHit: (combo) => `×${combo} HIT!`,
    },
    carry: {
      max: 'MAX',
    },
    achievements: {
      toastTitle: 'NEW ACHIEVEMENT',
      names: {
        firstSupper: 'First Supper',
        noCrumbsForWolves: 'None for Wolves',
        fisher: 'Angler',
        mammothSlayer: 'Mammoth Slayer',
      },
    },
  },
};

// Текущий активный язык интерфейса.
let currentLanguage: PlatformLanguage = 'ru';

// Выбрать начальный язык при запуске игры (до создания сцен Phaser).
export function initLanguage(): PlatformLanguage {
  const urlLang = readUrlLanguage();
  if (urlLang) {
    currentLanguage = urlLang;
  } else if (hasYandexSdk()) {
    // На Яндекс Играх стартовый язык всегда определяется из SDK (требование 2.14).
    currentLanguage = getPlatformLanguage() ?? 'en';
  } else {
    const saved = getProgress().language;
    if (saved) {
      currentLanguage = saved;
    } else if (typeof navigator !== 'undefined' && navigator.language) {
      currentLanguage = normalizeLanguage(navigator.language);
    } else {
      currentLanguage = 'ru';
    }
  }

  applyDocumentLang(currentLanguage);
  return currentLanguage;
}

// Получить код текущего языка ('ru' | 'en').
export function getLanguage(): PlatformLanguage {
  return currentLanguage;
}

// Установить язык вручную и запомнить его в сохранении.
export function setLanguage(lang: PlatformLanguage): void {
  currentLanguage = lang;
  applyDocumentLang(lang);
  setSavedLanguage(lang);
}

// Переключить язык ('ru' ↔ 'en') из меню настроек.
export function toggleLanguage(): PlatformLanguage {
  const next: PlatformLanguage = currentLanguage === 'ru' ? 'en' : 'ru';
  setLanguage(next);
  return next;
}

// Текущий словарь строк интерфейса.
export function t(): Texts {
  return STRINGS[currentLanguage];
}

function readUrlLanguage(): PlatformLanguage | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const param = new URLSearchParams(window.location.search).get('lang');
    if (!param) return undefined;
    return normalizeLanguage(param);
  } catch {
    return undefined;
  }
}

function applyDocumentLang(lang: PlatformLanguage): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
  }
}
