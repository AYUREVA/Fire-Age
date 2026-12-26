// =====================================================================
//  Платформа: единая обёртка над SDK Яндекс Игр (раздел 7.1.1 плана).
//
//  Весь код игры работает только с функциями этого файла и ничего не знает
//  о глобальном объекте YaGames. В обычной веб-сборке (dist/) здесь работает
//  прозрачная заглушка поверх браузерного localStorage. В сборке для
//  Яндекс Игр (dist-yandex/, --mode yandex) подключается /sdk.js:
//    - YaGames.init() и чтение environment.i18n.lang на старте (п. 1.1, 2.14);
//    - LoadingAPI.ready() после готовности меню и ресурсов (п. 1.19.2);
//    - GameplayAPI.start() / stop() в переходах режима игры (п. 1.19.3);
//    - game_api_pause / game_api_resume для внешней паузы и звука (п. 1.3, 4.7);
//    - облачные сохранения player.getData / setData + safeStorage (п. 1.9).
//
//  Для локальной проверки без загрузки архива в консоль Яндекса поддерживается
//  параметр адреса ?ymock=1 — он включает встроенный диагностический мок SDK.
// =====================================================================

// Поддерживаемые языки интерфейса игры (п. 2.14: русский для СНГ, английский — международный фолбэк).
export type PlatformLanguage = 'ru' | 'en';

// Минимальный интерфейс хранилища (совпадает у localStorage и ysdk.getStorage()).
type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

// События жизненного цикла от платформы Яндекс Игр.
type YandexLifecycleEvent = 'game_api_pause' | 'game_api_resume';

// Объект игрока Яндекс Игр (облачные данные).
type YandexPlayer = {
  getData: (keys?: string[]) => Promise<Record<string, unknown>>;
  setData: (data: Record<string, unknown>, flush?: boolean) => Promise<void>;
};

// Подмножество API Yandex Games SDK v2, которое использует игра.
type YandexSdk = {
  environment?: {
    i18n?: {
      lang?: string;
    };
  };
  features?: {
    LoadingAPI?: {
      ready?: () => void;
    };
    GameplayAPI?: {
      start?: () => void;
      stop?: () => void;
    };
  };
  getStorage?: () => Promise<StorageLike>;
  getPlayer?: (options?: { scopes?: boolean }) => Promise<YandexPlayer>;
  on?: (event: YandexLifecycleEvent, callback: () => void) => void;
  off?: (event: YandexLifecycleEvent, callback: () => void) => void;
};

// Управление диагностическим моком (?ymock=1) из консоли браузера.
export type YandexMockControl = {
  pause: () => void;
  resume: () => void;
  calls: string[];
};

declare global {
  interface Window {
    YaGames?: {
      init: () => Promise<YandexSdk>;
    };
    __yandexMock?: YandexMockControl;
  }
}

// Языки интерфейса Яндекса, для которых основным языком выбирается русский.
// Для всех остальных кодов (en, tr, de, es и др.) по п. 2.14 включается английский.
const CIS_RU_LOCALES = new Set(['ru', 'be', 'kk', 'uk', 'uz']);

// Задержка коалесинга облачных сохранений (мс), чтобы серия быстрых кликов
// в настройках не превысила лимит player.setData (100 запросов за 5 минут).
const CLOUD_SAVE_DELAY = 300;

// Ключ хранения облачных данных в диагностическом моке (?ymock=1).
const MOCK_CLOUD_KEY = 'fire-age-yandex-mock-cloud';

// Инициализированный экземпляр SDK (undefined в обычной веб-версии или если /sdk.js недоступен).
let ysdk: YandexSdk | undefined;
// Безопасное локальное хранилище Яндекса (защита от очистки localStorage в iOS/iframe).
let safeStorage: StorageLike | undefined;
// Профиль игрока для облачных сохранений.
let player: YandexPlayer | undefined;
// Язык, прочитанный из ysdk.environment.i18n.lang на старте.
let platformLanguage: PlatformLanguage | undefined;

// Состояние разметки геймплея и внешней паузы платформы.
let isReadySent = false;
let isGameplayActive = false;
let platformPaused = false;

// Слушатели внешней паузы (game_api_pause / game_api_resume).
type PauseListener = (isPaused: boolean) => void;
const pauseListeners = new Set<PauseListener>();

// Очередь отложенной отправки в облако Яндекса.
let pendingCloudData: Record<string, unknown> | undefined;
let cloudSaveTimer: number | undefined;
let isUnloadBound = false;

// ===== Инициализация =====

// Привести произвольный ISO-код языка ('ru-RU', 'tr', 'en-US') к 'ru' или 'en'.
export function normalizeLanguage(raw: string | undefined): PlatformLanguage {
  const code = raw?.trim().toLowerCase().slice(0, 2) ?? '';
  return CIS_RU_LOCALES.has(code) ? 'ru' : 'en';
}

// Подключить платформу до старта Phaser и загрузки сохранений.
export async function initPlatform(): Promise<void> {
  if (typeof window === 'undefined') return;

  if (!isUnloadBound) {
    isUnloadBound = true;
    window.addEventListener('pagehide', flushCloudSave);
  }

  const useMock = hasMockQueryParam();
  if (useMock && !window.YaGames) {
    installDiagnosticMock();
  }

  // В обычной веб-сборке без ?ymock=1 внешний SDK не вызываем.
  const shouldInitSdk = __YANDEX_BUILD__ || useMock;
  if (!shouldInitSdk || typeof window.YaGames?.init !== 'function') return;

  try {
    ysdk = await window.YaGames.init();
  } catch {
    ysdk = undefined;
    return;
  }

  // Обязательное чтение языка из SDK во время загрузки (требование 2.14, индикатор «文»).
  const rawLang = ysdk.environment?.i18n?.lang;
  platformLanguage = normalizeLanguage(rawLang);

  try {
    safeStorage = await ysdk.getStorage?.();
  } catch {
    safeStorage = undefined;
  }

  // scopes: false позволяет читать и писать облачные сохранения без окна запроса имени/аватара на старте.
  try {
    player = await ysdk.getPlayer?.({ scopes: false });
  } catch {
    player = undefined;
  }

  ysdk.on?.('game_api_pause', handleExternalPause);
  ysdk.on?.('game_api_resume', handleExternalResume);
}

// Активен ли сейчас SDK Яндекс Игр.
export function hasYandexSdk(): boolean {
  return ysdk !== undefined;
}

// Язык интерфейса, полученный от Яндекс Игр на старте (undefined в обычной веб-версии).
export function getPlatformLanguage(): PlatformLanguage | undefined {
  return platformLanguage;
}

// ===== Готовность и разметка геймплея =====

// Сообщить платформе, что шрифты, текстуры, звуки и меню готовы к игре (LoadingAPI.ready, п. 1.19.2).
export function notifyGameReady(): void {
  if (isReadySent) return;
  isReadySent = true;
  try {
    ysdk?.features?.LoadingAPI?.ready?.();
  } catch {
    // Ошибки внешнего окружения не должны ломать запуск игры.
  }
}

// Сообщить о начале или возобновлении активного геймплея (GameplayAPI.start, п. 1.19.3).
export function notifyGameplayStart(): void {
  if (isGameplayActive || platformPaused) return;
  isGameplayActive = true;
  try {
    ysdk?.features?.GameplayAPI?.start?.();
  } catch {
    // Игнорируем сбои SDK.
  }
}

// Сообщить об остановке активного геймплея: пауза, экран итогов, выход в меню (GameplayAPI.stop, п. 1.19.3).
export function notifyGameplayStop(): void {
  if (!isGameplayActive) return;
  isGameplayActive = false;
  try {
    ysdk?.features?.GameplayAPI?.stop?.();
  } catch {
    // Игнорируем сбои SDK.
  }
}

// ===== Внешняя пауза (реклама, системные окна Яндекса, сворачивание) =====

// Поставлена ли игра на внешнюю паузу платформой.
export function isPlatformPaused(): boolean {
  return platformPaused;
}

// Подписаться на внешнюю паузу и возобновление от платформы. Возвращает функцию отписки.
export function onPlatformPause(listener: PauseListener): () => void {
  pauseListeners.add(listener);
  return () => {
    pauseListeners.delete(listener);
  };
}

function handleExternalPause(): void {
  if (platformPaused) return;
  platformPaused = true;
  flushCloudSave();
  for (const listener of pauseListeners) listener(true);
  notifyGameplayStop();
}

function handleExternalResume(): void {
  if (!platformPaused) return;
  platformPaused = false;
  for (const listener of pauseListeners) listener(false);
}

// ===== Сохранения =====

// Прочитать сохранённые данные из локального хранилища (safeStorage / localStorage) и из облака игрока.
export async function loadFromPlatform(key: string): Promise<{ local: unknown; cloud: unknown }> {
  const local = readLocalJson(key);
  let cloud: unknown = null;

  if (player) {
    try {
      const data = await player.getData([key]);
      const raw = data?.[key];
      cloud = typeof raw === 'string' ? JSON.parse(raw) : (raw ?? null);
    } catch {
      cloud = null;
    }
  }

  return { local, cloud };
}

// Записать прогресс локально (в safeStorage и localStorage) и запланировать отправку в облако Яндекса.
export function saveToPlatform(key: string, value: object): void {
  let json = '';
  try {
    json = JSON.stringify(value);
  } catch {
    return;
  }

  try {
    safeStorage?.setItem(key, json);
  } catch {
    // Продолжаем запись в остальные хранилища.
  }

  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, json);
    }
  } catch {
    // Приватное окно или запрет storage: прогресс живёт в памяти и в облаке.
  }

  if (!player) return;

  try {
    pendingCloudData = { [key]: JSON.parse(json) as unknown };
  } catch {
    return;
  }

  if (cloudSaveTimer !== undefined) {
    window.clearTimeout(cloudSaveTimer);
  }
  cloudSaveTimer = window.setTimeout(flushCloudSave, CLOUD_SAVE_DELAY);
}

// Немедленно отправить накопленное сохранение в облако Яндекса (при паузе или закрытии страницы).
export function flushCloudSave(): void {
  if (cloudSaveTimer !== undefined && typeof window !== 'undefined') {
    window.clearTimeout(cloudSaveTimer);
    cloudSaveTimer = undefined;
  }
  if (!player || !pendingCloudData) return;

  const payload = pendingCloudData;
  pendingCloudData = undefined;
  void player.setData(payload, true).catch(() => {
    // При временном сбое сети копия уже сохранена в safeStorage и localStorage.
  });
}

function readLocalJson(key: string): unknown {
  try {
    const safeText = safeStorage?.getItem(key) ?? null;
    if (safeText !== null) return JSON.parse(safeText);
  } catch {
    // Если safeStorage повреждён, пробуем обычный localStorage.
  }

  try {
    if (typeof localStorage === 'undefined') return null;
    const localText = localStorage.getItem(key);
    return localText === null ? null : JSON.parse(localText);
  } catch {
    return null;
  }
}

// ===== Диагностический мок для локальной проверки (?ymock=1) =====

function hasMockQueryParam(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('ymock') === '1';
  } catch {
    return false;
  }
}

function installDiagnosticMock(): void {
  const listeners: Record<YandexLifecycleEvent, Set<() => void>> = {
    game_api_pause: new Set(),
    game_api_resume: new Set(),
  };
  const calls: string[] = [];
  const log = (entry: string): void => {
    calls.push(entry);
    console.log('[yandex-sdk-mock]', entry);
  };

  const queryLang = new URLSearchParams(window.location.search).get('lang');
  const mockLang = queryLang ?? (navigator.language || 'ru').slice(0, 2);
  const memoryStore = new Map<string, string>();

  const mockStorage: StorageLike = {
    getItem: (key) => {
      try {
        return localStorage.getItem(key) ?? memoryStore.get(key) ?? null;
      } catch {
        return memoryStore.get(key) ?? null;
      }
    },
    setItem: (key, val) => {
      memoryStore.set(key, val);
      try {
        localStorage.setItem(key, val);
      } catch {
        // Игнорируем ограничения storage в приватном режиме.
      }
    },
  };

  window.__yandexMock = {
    calls,
    pause: () => {
      log('event:game_api_pause');
      for (const cb of listeners.game_api_pause) cb();
    },
    resume: () => {
      log('event:game_api_resume');
      for (const cb of listeners.game_api_resume) cb();
    },
  };

  window.YaGames = {
    init: async () => {
      log(`YaGames.init() -> lang=${mockLang}`);
      return {
        environment: {
          i18n: {
            get lang(): string {
              log(`read environment.i18n.lang -> ${mockLang}`);
              return mockLang;
            },
          },
        },
        features: {
          LoadingAPI: {
            ready: () => log('LoadingAPI.ready()'),
          },
          GameplayAPI: {
            start: () => log('GameplayAPI.start()'),
            stop: () => log('GameplayAPI.stop()'),
          },
        },
        getStorage: async () => {
          log('getStorage()');
          return mockStorage;
        },
        getPlayer: async (options) => {
          log(`getPlayer(scopes=${String(options?.scopes ?? false)})`);
          return {
            getData: async () => {
              log('player.getData()');
              const raw = mockStorage.getItem(MOCK_CLOUD_KEY);
              return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
            },
            setData: async (data, flush) => {
              log(`player.setData(flush=${String(flush ?? false)})`);
              mockStorage.setItem(MOCK_CLOUD_KEY, JSON.stringify(data));
            },
          };
        },
        on: (event, callback) => {
          listeners[event].add(callback);
        },
        off: (event, callback) => {
          listeners[event].delete(callback);
        },
      };
    },
  };
}
