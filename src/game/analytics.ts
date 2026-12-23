import { ANALYTICS_LOG, YANDEX_METRIKA_ID } from './settings';
import { getProgress } from './save';

// =====================================================================
//  Аналитика: одна функция отправки события и список событий.
//
//  События отправляются только из переходов автомата GameScene
//  (раздел 9 плана, правило 11), а не из объектов.
//  Печать в консоль выключается константой ANALYTICS_LOG в settings.ts.
//  Независимо от неё track() отправляет цели и шаговые вехи воронки
//  в счётчик Яндекс.Метрики (YANDEX_METRIKA_ID). В 1.1 вызовы платформы
//  переедут в platform.ts — остальной код не изменится.
// =====================================================================

// Параметры цели Яндекс.Метрики: строки и булевы значения дают срезы по числу событий,
// числа — сумму и среднее в отчёте «Параметры целей».
type MetrikaParams = Record<string, string | number | boolean>;

declare global {
  interface Window {
    ym?: (counterId: number, action: 'reachGoal', target: string, params?: MetrikaParams) => void;
  }
}

// Статистика уровня. Хранит её объект stats, который GameScene создаёт
// в create(); меняют системы, аналитика только читает в переходах.
export type LevelStats = {
  fed: number; // сколько путников накормлено
  hungry: number; // сколько путников ушло голодными
  tusksEarned: number; // сколько клыков вождь собрал со стола
  playTime: number; // сколько мс игра шла (только режим PLAYING, без пауз)
  wolvesDriven: number; // сколько волков вождь отогнал
  itemsStolen: number; // сколько предметов волки унесли в лес
  woodGathered: number; // сколько связок хвороста вождь добыл из кустов
  meatCooked: number; // сколько кусков мяса пожарилось на вертеле
  fishCaught: number; // сколько рыбы вождь поймал в проруби (с 0.8)
  fishCooked: number; // сколько рыбы пожарилось у малого костра (с 0.8)
  bossTime: number; // сколько мс шёл бой с мамонтом (с 0.9; без босса — 0)
  fishFed: number; // сколько путников накормлено рыбой (с 0.9, для достижения «Рыбак»)
};

// Чем кончился уровень: рассвет после последней ночи, костёр погас,
// (с 0.9) мамонт повержен или закат наступил раньше, чем мамонт пал.
export type LevelOutcome = 'dawn' | 'fireOut' | 'bossDefeated' | 'bossSunset';

// Откуда пришла пауза: кнопка в углу, клавиша P / Esc или свёрнутая вкладка.
export type PauseSource = 'button' | 'key' | 'hidden';

// Все события игры и их поля.
export type AnalyticsEvent =
  | { name: 'levelStart'; level: number } // игрок начал уровень номер level (READY → PLAYING)
  | { name: 'pause'; source: PauseSource } // PLAYING → PAUSED
  | { name: 'resume' } // PAUSED → PLAYING
  | { name: 'restart'; from: 'pause' | 'result' } // «Заново»: из паузы или с итогов
  | { name: 'quitToMenu'; from: 'pause' | 'result' } // «В меню»: из паузы или с итогов
  | { name: 'nightStart'; day: number } // наступила ночь номер day: игрок дожил до метели
  // Конец уровня (PLAYING → RESULT): номер уровня, победа или поражение, причина, номер суток и статистика.
  // stars — сколько звёзд получено (0–3).
  | ({ name: 'levelEnd'; level: number; isWin: boolean; reason: LevelOutcome; day: number; stars: number } & LevelStats)
  // Получено новое достижение (с 0.9): его id из data/achievements.ts.
  | { name: 'achievement'; id: string }
  // Игрок закрыл вкладку во время игры или паузы: сколько мс успел поиграть.
  | { name: 'tabClosed'; playTime: number };

// Шаговые вехи воронки, уже отправленные в текущем визите, чтобы не дублировать.
const sentMilestones = new Set<string>();

// ===== Отправка событий =====

// Отправить событие в консоль (если включён ANALYTICS_LOG) и в Яндекс.Метрику.
export function track(event: AnalyticsEvent): void {
  if (ANALYTICS_LOG) console.log('[analytics]', event.name, event);
  sendToMetrika(event);
}

// ===== Яндекс.Метрика =====

// Отправить основное событие и, при старте/победе на уровне, шаговые вехи воронки.
function sendToMetrika(event: AnalyticsEvent): void {
  reachGoal(event.name, toMetrikaParams(event));

  if (event.name === 'levelStart') {
    backfillCompletedLevels(event.level);
    sendMilestone(`level_${event.level}_started`);
  } else if (event.name === 'levelEnd' && event.isWin) {
    backfillCompletedLevels(event.level);
    sendMilestone(`level_${event.level}_won`);
  }
}

// Дослать по возрастанию вехи уровней, уже пройденных ранее (по сохранению),
// чтобы вернувшийся игрок не выпадал из начальных шагов воронки.
function backfillCompletedLevels(beforeLevel: number): void {
  const { stars } = getProgress();
  for (let lvl = 1; lvl < beforeLevel; lvl++) {
    if ((stars[lvl - 1] ?? 0) > 0) {
      sendMilestone(`level_${lvl}_started`);
      sendMilestone(`level_${lvl}_won`);
    }
  }
}

// Отправить безпараметрическую веху воронки не больше одного раза за визит.
function sendMilestone(goal: string): void {
  if (sentMilestones.has(goal)) return;
  sentMilestones.add(goal);
  reachGoal(goal);
}

// Безопасный вызов reachGoal: учитывает выключенный счётчик и блокировщики рекламы.
function reachGoal(target: string, params?: MetrikaParams): void {
  if (YANDEX_METRIKA_ID <= 0 || typeof window === 'undefined' || typeof window.ym !== 'function') return;
  try {
    if (params) {
      window.ym(YANDEX_METRIKA_ID, 'reachGoal', target, params);
    } else {
      window.ym(YANDEX_METRIKA_ID, 'reachGoal', target);
    }
  } catch {
    // Блокировщик рекламы или сбой сети не должны мешать игре.
  }
}

// Преобразовать событие в параметры Яндекс.Метрики:
// дискретные срезы — строками, isWin — булевым, метрики объёма — целыми числами.
function toMetrikaParams(event: AnalyticsEvent): MetrikaParams | undefined {
  switch (event.name) {
    case 'levelStart':
      return { level: String(event.level) };
    case 'pause':
      return { source: event.source };
    case 'resume':
      return undefined;
    case 'restart':
      return { from: event.from };
    case 'quitToMenu':
      return { from: event.from };
    case 'nightStart':
      return { day: String(event.day) };
    case 'achievement':
      return { id: event.id };
    case 'tabClosed':
      return { playTime: Math.round(event.playTime) };
    case 'levelEnd':
      return {
        level: String(event.level),
        isWin: event.isWin,
        reason: event.reason,
        day: String(event.day),
        stars: String(event.stars),
        fed: event.fed,
        hungry: event.hungry,
        tusksEarned: event.tusksEarned,
        playTime: Math.round(event.playTime),
        wolvesDriven: event.wolvesDriven,
        itemsStolen: event.itemsStolen,
        woodGathered: event.woodGathered,
        meatCooked: event.meatCooked,
        fishCaught: event.fishCaught,
        fishCooked: event.fishCooked,
        bossTime: Math.round(event.bossTime),
        fishFed: event.fishFed,
      };
  }
}
