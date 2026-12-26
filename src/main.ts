import './style.css';
import { initPlatform } from './game/platform';
import { initSave } from './game/save';
import { initLanguage } from './game/i18n';
import { createGame } from './game/config';

// Порядок запуска: сначала SDK платформы (чтение языка и доступ к облаку),
// затем сохранения, выбор языка интерфейса и создание Phaser-игры.
async function boot(): Promise<void> {
  await initPlatform();
  await initSave();
  initLanguage();
  createGame('game');
}

void boot();
