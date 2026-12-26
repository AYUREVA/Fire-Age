import Phaser from 'phaser';
import { VOLUME_STEPS, getProgress, setMuted, setSoundVolume } from './save';

// =====================================================================
//  Звуки игры. Как и картинки (textures.ts), они не лежат файлами,
//  а создаются кодом при старте: из шума и тонов собирается AudioBuffer
//  (Web Audio) и кладётся в кэш Phaser под ключом из SOUNDS.
//  Чтобы заменить звук записанным файлом, меняется только этот файл.
//
//  Звук работает, только если браузер даёт Web Audio. Нет — игра идёт
//  без звука: playSound() просто ничего не делает.
// =====================================================================

// Ключи звуков: по ним объекты их проигрывают.
export const SOUNDS = {
  hit: 'sound-hit', // удар дубиной или оружием
  pickup: 'sound-pickup', // предмет лёг на спину
  tusk: 'sound-tusk', // клык упал в счётчик или ушёл на покупку
  howl: 'sound-howl', // вой волка, выходящего из леса
  star: 'sound-star', // звезда «впечаталась» на экране итогов
  roar: 'sound-roar', // рёв мамонта: выход из леса и ярость (с 0.9.1)
  drum: 'sound-drum', // барабан боя с мамонтом (с 0.9.1)
} as const;

// Громкость каждого звука (0 — тихо, 1 — во всю силу).
export const SOUND_VOLUMES = {
  hit: 0.45,
  pickup: 0.3,
  tusk: 0.35,
  howl: 0.4,
  star: 0.55,
  roar: 0.5,
  drum: 0.5,
};

// Звук в виде формулы: t — секунды от начала, dt — длина одного шага (1 / частота дискретизации).
// Возвращает значение волны от −1 до 1. Внутри может хранить своё состояние (фазу, фильтр).
type Synth = (t: number, dt: number) => number;

// Принудительное отключение звука от платформы (реклама, потеря фокуса окна, сворачивание).
let isExternallyMuted = false;

// Создаёт все звуки (если ещё нет) и включает или выключает звук по сохранению.
// Вызывается в create() меню и игры.
export function createSounds(scene: Phaser.Scene): void {
  scene.sound.mute = isExternallyMuted || getProgress().isMuted;
  scene.sound.volume = getProgress().soundVolume;
  if (!(scene.sound instanceof Phaser.Sound.WebAudioSoundManager)) return;
  // Звуки общие для всей игры и переживают перезапуск сцены — второй раз не создаём.
  if (scene.cache.audio.exists(SOUNDS.hit)) return;

  bake(scene, SOUNDS.hit, 0.22, hitSynth());
  bake(scene, SOUNDS.pickup, 0.12, pickupSynth());
  bake(scene, SOUNDS.tusk, 0.3, tuskSynth());
  bake(scene, SOUNDS.howl, 1.7, howlSynth());
  bake(scene, SOUNDS.star, 0.45, starSynth());
  bake(scene, SOUNDS.roar, ROAR_LENGTH, roarSynth());
  bake(scene, SOUNDS.drum, 0.35, drumSynth());
}

// Проиграть звук один раз с громкостью volume.
// detune — насколько ниже (меньше нуля) или выше звучит звук, в центах (1200 — октава).
export function playSound(scene: Phaser.Scene, key: string, volume: number, detune = 0): void {
  if (isExternallyMuted || !scene.cache.audio.exists(key)) return;
  scene.sound.play(key, { volume, detune });
}

// Выключить или включить звук и запомнить это в сохранении. Вернёт, выключен ли звук теперь.
export function toggleMute(scene: Phaser.Scene): boolean {
  const isMuted = !getProgress().isMuted;
  setMuted(isMuted);
  scene.sound.mute = isExternallyMuted || isMuted;
  return isMuted;
}

// Поставить звук всей игры на внешнюю паузу (game_api_pause, потеря фокуса) или вернуть обратно.
// При возврате учитывает настройку игрока isMuted — если игрок сам выключил звук, он останется выключенным.
export function setExternalSoundPaused(game: Phaser.Game, isPaused: boolean): void {
  isExternallyMuted = isPaused;
  const shouldMute = isExternallyMuted || getProgress().isMuted;
  game.sound.mute = shouldMute;
  game.sound.volume = getProgress().soundVolume;

  if (!(game.sound instanceof Phaser.Sound.WebAudioSoundManager)) return;
  const { context } = game.sound;
  if (isPaused && context.state === 'running') {
    void context.suspend().catch(() => {});
  } else if (!isPaused && !shouldMute && context.state === 'suspended') {
    void context.resume().catch(() => {});
  }
}

// Установить громкость всех звуков игры (доля из VOLUME_STEPS) и запомнить её в сохранении.
export function applySoundVolume(scene: Phaser.Scene, volume: number): void {
  setSoundVolume(volume);
  scene.sound.volume = getProgress().soundVolume;
}

// Переключить громкость на следующую ступень по кругу (25% → 50% → 75% → 100% → 25%).
export function cycleSoundVolume(scene: Phaser.Scene): number {
  const current = getProgress().soundVolume;
  const index = (VOLUME_STEPS as readonly number[]).indexOf(current);
  const next = VOLUME_STEPS[(index + 1) % VOLUME_STEPS.length];
  applySoundVolume(scene, next);
  return next;
}

// ===== Сборка звука =====

// Записывает формулу synth длиной seconds секунд в AudioBuffer и кладёт его в кэш под ключом key.
function bake(scene: Phaser.Scene, key: string, seconds: number, synth: Synth): void {
  const context = (scene.sound as Phaser.Sound.WebAudioSoundManager).context;
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil(seconds * rate), rate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = Phaser.Math.Clamp(synth(i / rate, 1 / rate), -1, 1);
  }
  scene.cache.audio.add(key, buffer);
}

// Белый шум: случайное число от −1 до 1.
function noise(): number {
  return Math.random() * 2 - 1;
}

// Тон, у которого частота меняется со временем: frequency(t) — частота в герцах.
// Фаза копится шаг за шагом, поэтому при смене частоты нет щелчков.
function tone(frequency: (t: number) => number): Synth {
  let phase = 0;
  return (t, dt) => {
    phase += 2 * Math.PI * frequency(t) * dt;
    return Math.sin(phase);
  };
}

// Сглаженный шум: чем меньше smooth (0…1), тем ниже и глуше звук (простой фильтр).
function softNoise(smooth: (t: number) => number): Synth {
  let value = 0;
  return (t) => {
    value += (noise() - value) * smooth(t);
    return value;
  };
}

// ===== Звуки =====

// Удар: глухой «тук» — низкий тон быстро падает по частоте и затухает,
// сверху мягкий щелчок из сглаженного (глухого) шума, без шипения.
function hitSynth(): Synth {
  const body = tone((t) => 55 + 70 * Math.exp(-t * 30));
  const knock = softNoise(() => 0.18);
  return (t, dt) => 0.9 * body(t, dt) * Math.exp(-t * 20) * Math.min(1, t / 0.003) + 0.5 * knock(t, dt) * Math.exp(-t * 60);
}

// Предмет лёг на спину: мягкий «пуп» — тон быстро уходит вверх и затухает.
function pickupSynth(): Synth {
  const pop = tone((t) => 420 + 2600 * t);
  return (t, dt) => 0.7 * pop(t, dt) * Math.exp(-t * 30);
}

// Клык: звонкое «дзынь-дзынь» — два высоких затухающих тона, второй чуть позже.
function tuskSynth(): Synth {
  const first = tone(() => 1320);
  const second = tone(() => 1980);
  const secondStart = 0.07;
  return (t, dt) => {
    const a = first(t, dt) * Math.exp(-t * 18);
    const b = t < secondStart ? 0 : second(t, dt) * Math.exp(-(t - secondStart) * 14);
    return 0.4 * a + 0.4 * b;
  };
}

// Вой волка: тон плавно поднимается и опускается, с лёгким дрожанием голоса;
// медленно нарастает и затихает.
function howlSynth(): Synth {
  const length = 1.7;
  const voice = tone((t) => {
    const rise = Math.sin(Math.min(1, t / length) * Math.PI);
    const vibrato = 7 * Math.sin(2 * Math.PI * 5 * t);
    return 330 + 200 * rise + vibrato;
  });
  const overtone = tone((t) => 2 * (330 + 200 * Math.sin(Math.min(1, t / length) * Math.PI)));
  return (t, dt) => {
    const envelope = Math.min(1, t / 0.35) * Math.min(1, Math.max(0, length - t) / 0.5);
    return envelope * (0.6 * voice(t, dt) + 0.15 * overtone(t, dt));
  };
}

// Звезда на экране итогов: яркое «тинь» — тон взлетает вверх, сверху октава, затухает.
function starSynth(): Synth {
  const main = tone((t) => 880 + 900 * Math.min(1, t / 0.08));
  const octave = tone((t) => 2 * (880 + 900 * Math.min(1, t / 0.08)));
  return (t, dt) => (0.5 * main(t, dt) + 0.2 * octave(t, dt)) * Math.exp(-t * 7);
}

// Рёв мамонта: низкий трубный тон с дрожью — поднимается и срывается вниз,
// сверху призвук на октаву выше; нарастает и затихает.
const ROAR_LENGTH = 1.4;
function roarSynth(): Synth {
  const pitch = (t: number): number => 120 + 140 * Math.sin(Math.min(1, t / (ROAR_LENGTH - 0.1)) * Math.PI);
  const voice = tone((t) => pitch(t) + 9 * Math.sin(2 * Math.PI * 11 * t));
  const overtone = tone((t) => 2.02 * pitch(t));
  return (t, dt) => {
    const envelope = Math.min(1, t / 0.15) * Math.min(1, Math.max(0, ROAR_LENGTH - t) / 0.4);
    return envelope * (0.55 * voice(t, dt) + 0.25 * overtone(t, dt));
  };
}

// Барабан боя: глухой низкий удар — тон быстро падает по частоте и затухает.
function drumSynth(): Synth {
  const body = tone((t) => 48 + 60 * Math.exp(-t * 25));
  return (t, dt) => 0.9 * body(t, dt) * Math.exp(-t * 11) * Math.min(1, t / 0.004);
}
