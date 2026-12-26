import { type PlatformLanguage, hasYandexSdk, loadFromPlatform, saveToPlatform } from './platform';

// =====================================================================
//  Сохранение прогресса игрока.
//
//  Прогресс между уровнями хранит только этот файл (раздел 9 плана, правило 10):
//  звёзды за уровни, потраченные звёзды, купленные мета-улучшения, настройки
//  (звук, громкость, снег и тряска, ручной выбор языка) и достижения (с 0.9).
//  Остальные его только читают (getProgress), а меняют — функциями ниже.
//  Каждое изменение сразу сохраняется: после обновления страницы прогресс на месте.
//
//  Где лежит сохранение, решает platform.ts: в обычной веб-версии это localStorage,
//  а на Яндекс Играх — облако игрока (player.getData / setData) + safeStorage.
// =====================================================================

// Номер версии схемы сохранения. Поменялась схема — номер растёт,
// а upgradeSave() обновляет старое сохранение, не теряя прогресс.
// 2 — с 0.9: появились достижения; 3 — с 0.9.2: громкость звуков и эффекты снега/тряски.
const SAVE_VERSION = 3;

// Ступени громкости звуков на табличке «Настройки» (доля от 0 до 1) и значение по умолчанию.
export const VOLUME_STEPS = [0.25, 0.5, 0.75, 1] as const;
const DEFAULT_SOUND_VOLUME = 1;

// Под каким ключом сохранение лежит в хранилище и в облаке игрока.
const SAVE_KEY = 'fire-age-save';

// Уровни мета-улучшений: сколько раз куплено каждое (0 — не куплено).
// Что они дают и сколько стоят — в data/metaUpgrades.ts.
export type MetaLevels = { speed: number; capacity: number; startWood: number };

// Прогресс игрока.
export type Progress = {
  version: number; // номер схемы (SAVE_VERSION)
  stars: number[]; // лучший результат по уровням: stars[i] — звёзд за уровень номер i в LEVELS (с нуля)
  spentStars: number; // сколько звёзд потрачено на мета-улучшения
  meta: MetaLevels; // купленные мета-улучшения
  isMuted: boolean; // звук выключен
  soundVolume: number; // громкость звуков: доля из VOLUME_STEPS (с 0.9.2)
  hasEffects: boolean; // падающий снег, метель и тряска экрана включены (с 0.9.2)
  achievements: string[]; // id полученных достижений (data/achievements.ts), с 0.9
  language?: PlatformLanguage; // выбранный вручную язык (если не задан — определяется автоматически)
};

// Прогресс в памяти. Сначала читается синхронно из localStorage,
// а при запуске через initSave() дополняется из safeStorage и облака Яндекс Игр.
const progress: Progress = loadSync();

// Загрузить сохранение из платформы (safeStorage + облако Яндекс Игр) до старта сцен.
export async function initSave(): Promise<void> {
  const { local, cloud } = await loadFromPlatform(SAVE_KEY);
  const localProgress = local !== null && local !== undefined ? upgradeSave(local) : undefined;
  const cloudProgress = cloud !== null && cloud !== undefined ? upgradeSave(cloud) : undefined;

  let chosen = localProgress ?? cloudProgress ?? newProgress();
  let shouldSyncCloud = false;

  if (localProgress && cloudProgress) {
    const localScore = progressScore(localProgress);
    const cloudScore = progressScore(cloudProgress);
    if (localScore > cloudScore) {
      chosen = localProgress;
      shouldSyncCloud = true;
    } else {
      chosen = cloudProgress;
    }
  } else if (localProgress && !cloudProgress && hasYandexSdk() && progressScore(localProgress) > 0) {
    // Игрок проходил уровни без входа, а теперь открыл игру с SDK — переносим прогресс в облако.
    shouldSyncCloud = true;
  }

  applyProgress(chosen);
  if (shouldSyncCloud) store();
}

// ===== Чтение =====

// Прогресс игрока — только читать.
export function getProgress(): Readonly<Progress> {
  return progress;
}

// Сколько звёзд получено за все уровни (на карте).
export function getTotalStars(): number {
  return progress.stars.reduce((sum, stars) => sum + stars, 0);
}

// Сколько звёзд можно потратить: получено минус потрачено.
export function getAvailableStars(): number {
  return getTotalStars() - progress.spentStars;
}

// Открыт ли уровень номер levelIndex: первый открыт всегда,
// остальные — когда за предыдущий есть хотя бы одна звезда (он пройден).
export function isLevelOpen(levelIndex: number): boolean {
  return levelIndex === 0 || (progress.stars[levelIndex - 1] ?? 0) > 0;
}

// ===== Изменения (каждое сразу сохраняется) =====

// Уровень закончен со stars звёздами. Хранится лучший результат.
export function recordLevel(levelIndex: number, stars: number): void {
  const best = progress.stars[levelIndex] ?? 0;
  if (stars <= best) return;
  // Если уровни проходят не по порядку, пропущенные места заполняем нулями.
  for (let i = progress.stars.length; i < levelIndex; i++) progress.stars[i] = 0;
  progress.stars[levelIndex] = stars;
  store();
}

// Купить следующий уровень мета-улучшения id за price звёзд.
// Звёзд не хватает — ничего не меняется, вернёт false.
export function buyMetaUpgrade(id: keyof MetaLevels, price: number): boolean {
  if (getAvailableStars() < price) return false;
  progress.spentStars += price;
  progress.meta[id] += 1;
  store();
  return true;
}

// Уровень закончен: достижения ids выполнены. Новые запоминаются;
// вернёт только новые (их показывает плашка на итогах).
export function unlockAchievements(ids: string[]): string[] {
  const fresh = ids.filter((id) => !progress.achievements.includes(id));
  if (fresh.length === 0) return fresh;
  progress.achievements.push(...fresh);
  store();
  return fresh;
}

// Звук выключен или включён.
export function setMuted(isMuted: boolean): void {
  progress.isMuted = isMuted;
  store();
}

// Установить громкость звуков (доля из VOLUME_STEPS).
export function setSoundVolume(volume: number): void {
  if (!isVolumeStep(volume)) return;
  progress.soundVolume = volume;
  store();
}

// Включить или выключить падающий снег, метель и тряску экрана.
export function setEffects(hasEffects: boolean): void {
  progress.hasEffects = hasEffects;
  store();
}

// Запомнить ручной выбор языка интерфейса.
export function setSavedLanguage(language: PlatformLanguage): void {
  progress.language = language;
  store();
}

// ===== Где лежит сохранение =====

// Синхронное чтение из localStorage при загрузке модуля (до вызова initSave).
function loadSync(): Progress {
  try {
    if (typeof localStorage === 'undefined') return newProgress();
    const text = localStorage.getItem(SAVE_KEY);
    return upgradeSave(text === null ? null : JSON.parse(text));
  } catch {
    return newProgress();
  }
}

// Записать прогресс через обёртку платформы (localStorage + safeStorage + облако Яндекс Игр).
function store(): void {
  saveToPlatform(SAVE_KEY, progress);
}

// Скопировать загруженные поля в текущий объект progress.
function applyProgress(next: Progress): void {
  progress.version = next.version;
  progress.stars = [...next.stars];
  progress.spentStars = next.spentStars;
  progress.meta = { ...next.meta };
  progress.isMuted = next.isMuted;
  progress.soundVolume = next.soundVolume;
  progress.hasEffects = next.hasEffects;
  progress.achievements = [...next.achievements];
  progress.language = next.language;
}

// Оценка полноты сохранения при сравнении локальной копии и облака.
function progressScore(item: Progress): number {
  const starsSum = item.stars.reduce((sum, count) => sum + count, 0);
  return starsSum * 10 + item.spentStars + item.achievements.length;
}

// ===== Схема =====

// Прогресс нового игрока: ничего не пройдено и не куплено.
function newProgress(): Progress {
  return {
    version: SAVE_VERSION,
    stars: [],
    spentStars: 0,
    meta: { speed: 0, capacity: 0, startWood: 0 },
    isMuted: false,
    soundVolume: DEFAULT_SOUND_VOLUME,
    hasEffects: true,
    achievements: [],
  };
}

// Обновить сохранение любой старой версии до текущей схемы.
// Каждое поле берём из сохранения, если оно там есть и правильного типа,
// иначе — значение нового игрока. Так поле, добавленное в новой версии,
// получает значение по умолчанию, а старый прогресс остаётся.
function upgradeSave(raw: unknown): Progress {
  const fresh = newProgress();
  if (typeof raw !== 'object' || raw === null) return fresh;
  const saved = raw as Partial<Record<keyof Progress, unknown>>;
  const savedMeta = (typeof saved.meta === 'object' && saved.meta !== null ? saved.meta : {}) as Partial<
    Record<keyof MetaLevels, unknown>
  >;

  return {
    version: SAVE_VERSION,
    stars: Array.isArray(saved.stars) ? saved.stars.map((stars) => toCount(stars)) : fresh.stars,
    spentStars: toCount(saved.spentStars),
    meta: {
      speed: toCount(savedMeta.speed),
      capacity: toCount(savedMeta.capacity),
      startWood: toCount(savedMeta.startWood),
    },
    isMuted: saved.isMuted === true,
    soundVolume: isVolumeStep(saved.soundVolume) ? saved.soundVolume : fresh.soundVolume,
    hasEffects: typeof saved.hasEffects === 'boolean' ? saved.hasEffects : fresh.hasEffects,
    // В сохранении версии 1 достижений нет — пустой список.
    achievements: Array.isArray(saved.achievements)
      ? saved.achievements.filter((id): id is string => typeof id === 'string')
      : fresh.achievements,
    language: saved.language === 'ru' || saved.language === 'en' ? saved.language : undefined,
  };
}

// Число из сохранения: целое и не меньше нуля, иначе 0.
function toCount(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : 0;
}

// Допустимая ли это ступень громкости из VOLUME_STEPS.
function isVolumeStep(value: unknown): value is number {
  return typeof value === 'number' && (VOLUME_STEPS as readonly number[]).includes(value);
}
