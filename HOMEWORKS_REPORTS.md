# Fire Age — материалы и отчёты по домашним заданиям

Сводка по выполненным этапам и домашним заданиям курса **«Проектирование и разработка игровых приложений»** для проекта **Fire Age**.

- [Публичная игра на GitHub Pages](https://ayureva.github.io/Fire-Age/) · [Git-репозиторий](https://github.com/AYUREVA/Fire-Age) · [Версия `v0.9.2` (`62f23db`)](https://github.com/AYUREVA/Fire-Age/tree/62f23db7b60dc6fc073db1fde1c510552eb5b246) · [Workflow публикации](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/.github/workflows/deploy.yml)
- Основные документы проекта: [`README.md`](./README.md) · [`CHANGELOG.md`](./CHANGELOG.md) · [`PLAYTEST_NOTES.md`](./PLAYTEST_NOTES.md) · [`PERFORMANCE_NOTES.md`](./PERFORMANCE_NOTES.md) · [`ANALYTICS_PLAN.md`](./ANALYTICS_PLAN.md)

Каждая ссылка с коротким хешем открывает конкретный коммит истории, а соседние ссылки выделяют точные строки кода в соответствующей ревизии.

## Содержание

- [Как проверять](#как-проверять)
- [Домашняя работа №1 — первая практика (Gray-box Prototype)](#домашняя-работа-1--первая-практика-gray-box-prototype)
- [Домашняя работа №2 — сборка, пауза, фаза 2, настройки и архитектура](#домашняя-работа-2--сборка-пауза-фаза-2-настройки-и-архитектура)
- [Домашняя работа №3 — вертикальный срез, UX и отклик](#домашняя-работа-3--вертикальный-срез-ux-и-отклик)
- [Домашняя работа №4 — альфа, прогрессия и производительность](#домашняя-работа-4--альфа-прогрессия-и-производительность)
- [Домашняя работа №5 — аналитика](#домашняя-работа-5--аналитика)
- [Сводная таблица документов](#сводная-таблица-документов)

---

## Как проверять

```bash
npm ci
npm run typecheck
npm run build
npm run preview
```

- `npm run typecheck` проверяет проект компилятором TypeScript (`strict: true`, без `any`).
- `npm run build` (`tsc --noEmit && vite build`) проходит примерно за **1,4 с** (чистая сборка Vite 8.3.2 — около **0,66 с**); готовый билд складывается в `dist/` (~1,62 МБ суммарно, `433 КБ` в gzip).
- `npm run preview` поднимает локальный сервер для проверки production-сборки.
- Опубликованная версия доступна без установки по ссылке <https://ayureva.github.io/Fire-Age/>.

---

## Домашняя работа №1 — первая практика (Gray-box Prototype)

**Цель этапа:** работающий браузерный прототип по публичной ссылке с основным действием, заметной реакцией игры, понятной целью, риском/поражением и перезапуском (`v0.1`–`v0.2`).

| Пункт | Коммиты и блоки кода |
| --- | --- |
| Публикация и каркас мира | [`87cbd56`][87cbd56] · [`b55fc62`][b55fc62] · [автодеплой GitHub Pages](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/.github/workflows/deploy.yml#L16-L49) |
| Основное действие и стопка | [`6b3a45e`][6b3a45e] (WASD + плавающий джойстик) · [`5376fd5`][5376fd5] (рубка кустов и стопка хвороста за спиной) · [`f095418`][f095418] (сдача хвороста в поленницу) |
| Цель, риск, угли и рестарт | [`98829e5`][98829e5] (`Campfire`) · [`b7575d1`][b7575d1] · [прогорание костра, угли `EMBER_TIME` и автоподкормка](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/systems/Fire.ts#L22-L61) · [`49e46ce`][49e46ce] (`ResultScene`: «РАССВЕТ!» / «КОСТЁР ПОГАС» и «Заново») |
| Документация прототипа | [`57fd7f2`][57fd7f2] · [`db0aff3`][db0aff3] · [`README.md`](./README.md) и [`CHANGELOG.md`](./CHANGELOG.md) |

### Что сделано

- Игрок управляет вождём племени: рубит заснеженные кусты хвороста, носит добычу за спиной и пополняет поленницу у костра.
- Костёр постоянно теряет жар и сам подбрасывает связки из поленницы, когда жар падает ниже `FIRE_FEED_BELOW` (`75%`).
- Если жар упал до нуля, костёр на `EMBER_TIME` (`10 с`) переходит в тлеющие угли — у игрока есть понятное окно спасти огонь, иначе наступает поражение «КОСТЁР ПОГАС».
- Победа — продержать огонь живым до рассвета («РАССВЕТ!»); с экрана итогов и из паузы доступен мгновенный перезапуск «Заново».

---

## Домашняя работа №2 — сборка, пауза, фаза 2, настройки и архитектура

*(В четырёхчастной нумерации курса — **ДЗ 1**.)*

| Пункт | Коммиты и блоки кода |
| --- | --- |
| Публичная сборка | [`87cbd56`][87cbd56] · [`3c175d8`][3c175d8] · [сборка и публикация Pages](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/.github/workflows/deploy.yml#L16-L49) |
| Пауза, автопауза и продолжение | [`fd946da`][fd946da] · [`d84d48c`][d84d48c] · [клавиши `P` / `Esc` и автопауза при сворачивании вкладки](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/scenes/GameScene.ts#L868-L889) · [переходы `pauseGame` / `resumeGame` и остановка звука](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/scenes/GameScene.ts#L931-L955) · [сцена `PauseScene`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/scenes/PauseScene.ts#L25-L50) |
| Вторая фаза («Ночь и метель») | [`7155277`][7155277] · [`63accac`][63accac] · [`e44c03c`][e44c03c] · [`b944983`][b944983] · [`ace476d`][ace476d] · [множители `PHASES` в `settings.ts`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/settings.ts#L21-L28) · [условия `shouldEnterNight()` отдельно от переходов](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/objects/DayNightCycle.ts#L71-L120) · [снежный вихрь, баннер «НОЧЬ · МЕТЕЛЬ!» и крупный таймер](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/ui/PhaseBanner.ts#L114-L195) |
| Три настройки | [`3c4cffe`][3c4cffe] · [`448e83e`][448e83e] · [`a6596f4`][a6596f4] · [`62f23db`][62f23db] · [хранение звука, громкости и эффектов со схемой `SAVE_VERSION = 3` в `save.ts`](https://github.com/AYUREVA/Fire-Age/blob/62f23db7b60dc6fc073db1fde1c510552eb5b246/src/game/save.ts#L19-L40) · [функции изменения настроек](https://github.com/AYUREVA/Fire-Age/blob/62f23db7b60dc6fc073db1fde1c510552eb5b246/src/game/save.ts#L100-L117) · [управление громкостью всей игры в `sounds.ts`](https://github.com/AYUREVA/Fire-Age/blob/62f23db7b60dc6fc073db1fde1c510552eb5b246/src/game/sounds.ts#L42-L85) · [табличка «Настройки» из трёх строк в `MenuScene.ts`](https://github.com/AYUREVA/Fire-Age/blob/62f23db7b60dc6fc073db1fde1c510552eb5b246/src/game/scenes/MenuScene.ts#L558-L670) |

**Показ на 3–5 минут.** Открыть игру, нажать кнопку «Настройки» на главной каменной табличке и поменять все три параметра — «Звук» (`Вкл`/`Выкл`), «Громкость» (`25%`…`100%` по четырём делениям со звоном проверки) и «Снег и тряска» (`Вкл`/`Выкл`), обновить страницу и убедиться, что все значения сохранились в `localStorage`. Выбрать «Каменный век» → уровень 1 «Первый ужин», нажать для старта с таблички `READY`. Срубить куст, сдать хворост в поленницу, поймать кролика и положить мясо на жарку. Нажать `Esc` (или кнопку паузы в углу): сверить полную заморозку таймера фазы, жара костра, частиц снега и звука, затем нажать «Продолжить». Дождаться заката на `1:15`: небо розовеет, проносится снежный вихрь, сверху выезжает каменная табличка «НОЧЬ 1 · МЕТЕЛЬ!» с модификаторами (`🔥 ×2` скорость прогорания костра, `🥾 ×0.6` скорость вождя; в таблице `PHASES` также замедляются кролики `×0.6`) и крупным идущим таймером «ДО РАССВЕТА 0:45», который затем улетает в плашку HUD.

### Архитектура

- **Объекты не знают друг о друге:** состояние хранят игровые объекты (`objects/*`), у каждого состояния строго один владелец (HUD только читает числа у `Player`, `Campfire` и `DayNightCycle`).
- **Системы без состояния:** все взаимодействия вынесены в чистые функции `systems/*` (`Gathering`, `Fire`, `Cooking`, `Serving`, `Purchases`, `Predators`, `Helpers`, `Boss`, `Tutorial`), которые вызываются по порядку в `GameScene.update()`.
- **Автомат режима игры:** `GameScene` хранит единственный режим `READY / PLAYING / PAUSED / RESULT` без разрозненных булевых флагов; недопустимые переходы (например, пауза на экране итогов или автопауза на табличке старта) игнорируются.

```mermaid
flowchart TD
    Main["main.ts + config.ts · адаптивный размер и запуск Phaser"] --> Menu["MenuScene · эпохи, уровни, улучшения и 3 настройки"]
    Menu --> Game["GameScene · автомат READY / PLAYING / PAUSED / RESULT"]
    Input["Клавиатура WASD/стрелки и плавающий тач-джойстик"] --> Player["objects/Player"]
    Game --> Overlays["ReadyScene · PauseScene · ResultScene (StoneTablet)"]
    Game --> Systems["systems/* · чистые функции правил без своего состояния"]
    Systems --> Objects["objects/* · единственные владельцы игрового состояния"]
    Data["settings.ts + data/* · уровни, оружие, достижения, мета-прокачка"] --> Game
    Proc["textures.ts + sounds.ts · процедурная графика и Web Audio синтез"] --> Game
    Game --> Save["save.ts · localStorage со схемой версий SAVE_VERSION = 3"]
    Menu --> Save
    Game --> Analytics["analytics.ts · события только из переходов автомата"]
```

### Три коротких ответа

1. **Самое дорогое изменение.** Переход от одноэкранного прототипа к полной структуре эпохи и финальному боссу (`v0.7` → `v0.9.1`): потребовалось связать карту эпох и уровней, мета-прогрессию за звёзды, сохранение с миграцией схемы `upgradeSave()`, двух ИИ-помощников с маршрутами через калитки частокола и многофазный бой с мамонтом (киношный выход, дорожка тарана, топот, ярость, пролом стен и рассыпание стопок). Ключевые коммиты: [`c60c04a`][c60c04a], [`04bccc4`][04bccc4], [`a0a302c`][a0a302c].
2. **Упрощённый участок кода.** Уровни описаны чистыми данными в [`src/game/data/levels.ts`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/data/levels.ts#L12-L174), а режим сцены сведён к автомату из четырёх состояний в [`GameScene.ts`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/scenes/GameScene.ts#L906-L1060) ([`d84d48c`][d84d48c]) и раздельным функциям-условиям `shouldEnterNight()` / `shouldStartMorning()` в [`DayNightCycle.ts`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/objects/DayNightCycle.ts#L71-L95) ([`b944983`][b944983]). В проекте нет отдельного кода «для уровня 2» или «для уровня 4»: наличие волков, проруби, точек покупок, помощников и босса включается полями `LevelData`, а второй лагерь у проруби переиспользует те же функции `updateFire()` и `updateCooking()`, что и главный костёр.
3. **Самая хрупкая часть.** Согласование паузы, киношных фаз босса (`bossIntroTime` и замедление времени `timeScale` на добивании мамонта) и перестановки экранных плашек при повороте узкого экрана телефона. В эти моменты нужно не потерять активные твины баннера фазы, остановить/возобновить звуки и пересчитать позиции HUD, стрелки к костру и табличек по событию `resize` с обязательной отпиской на `SHUTDOWN` ([`GameScene.ts`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/scenes/GameScene.ts#L314-L321), [`FireArrow.ts`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/ui/FireArrow.ts#L67-L98)).

### Ограничения этапа

- В фазе 2 («Ночь и метель») таблица `PHASES` меняет три множителя (`fireBurnMultiplier`, `playerSpeedMultiplier`, `rabbitSpeedMultiplier`); если проверяется строго два параметра, достаточно выставить `rabbitSpeedMultiplier: 1` в одной строке `settings.ts`.
- Переключение параметра «Снег и тряска» вынесено в меню (действует со старта уровня), чтобы не перегружать компактную табличку паузы четвёртой кнопкой на узком экране телефона.

---

## Домашняя работа №3 — вертикальный срез, UX и отклик

*(В четырёхчастной нумерации курса — **ДЗ 2**.)*

**Вертикальный срез:** `Меню эпох → тропа уровней Каменного века → табличка старта READY → уровень с пошаговым обучением, дневной и ночной фазой, кухней, путниками и точками покупок → экран итогов со статистикой и 3 звёздами → покупка постоянных улучшений вождя за звёзды → сохранение прогресса в localStorage`.

| Пункт | Коммиты и блоки кода |
| --- | --- |
| Вертикальный срез и мета-прогресс | [`c60c04a`][c60c04a] · [`3c4cffe`][3c4cffe] · [`2c7b679`][2c7b679] · [`42e8084`][42e8084] · [`30786a9`][30786a9] · [экраны эпох, уровней и улучшений в `MenuScene.ts`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/scenes/MenuScene.ts#L173-L214) · [постоянные улучшения за звёзды в `metaUpgrades.ts`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/data/metaUpgrades.ts#L25-L54) |
| Исправления UX по плейтестам | [`59a5115`][59a5115] · [`03baa65`][03baa65] · [контурное свечение цели обучения без обрезки `setPaddingOverride(null)`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/fx.ts#L198-L224) и [стрелка у края экрана в `TutorialHint.ts`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/ui/TutorialHint.ts#L103-L160). [`86ba320`][86ba320] · [`987638b`][987638b] · [живая плашка целей звёзд `StarGoals.ts`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/ui/StarGoals.ts#L40-L153). [`523a3fe`][523a3fe] · [шкала жара в HUD и стрелка к костру `FireArrow.ts`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/ui/FireArrow.ts#L67-L98). [`561641b`][561641b] · [`552be4c`][552be4c] · [адаптивный экран для телефона в портрете и альбоме](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/config.ts#L12-L28). |
| Отклик действий (Game Feel) | [`5fd21ed`][5fd21ed] · [взмах оружием «мягкий хлёст» от плеча и кисти](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/objects/Player.ts#L53-L73). [`b0a3406`][b0a3406] · [перелёт предметов по дуге `flyArc` и пружинка `pop`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/fx.ts#L66-L194). [`82513c0`][82513c0] · [перелёт и звон клыков «лесенкой» по высоте тона](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/objects/Hud.ts#L21-L29). [`70f5b7f`][70f5b7f] · стоп-кадр, отшатывание, клочья шерсти и серия `×N УДАР!` в бою с боссом. [`448e83e`][448e83e] · [`13b71ab`][13b71ab] · [процедурный Web Audio синтез звуков](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/sounds.ts#L112-L178). |
| Единый визуальный стиль | [`6e93249`][6e93249] · [`d58c6b0`][d58c6b0] · [`dee00c1`][dee00c1] · [`2e79e90`][2e79e90] · [единые каменные таблички со снежной шапкой и янтарными высеченными заголовками Russo One](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/ui/StoneTablet.ts#L86-L130) · два полных визуальных паса процедурной графики (`v0.7.1` и `v0.7.4`) с общей палитрой `palette.ts` |

Подробная хронология проблем на тестах, правок «до / изменение / после» и таблица для двух молчаливых плейтестов вынесены в [`PLAYTEST_NOTES.md`](./PLAYTEST_NOTES.md).

---

## Домашняя работа №4 — альфа, прогрессия и производительность

*(В четырёхчастной нумерации курса — **ДЗ 3**.)*

Альфа включает **весь Каменный век целиком** (`v0.8`–`v0.9.1`): **5 уровней** с новыми механиками на каждом шаге (~16–17 минут чистого прохождения без учёта повторных попыток), **три ступени прогрессии сложности**, лестницу из **4 видов оружия** внутри уровня, **2 роли автономных помощников**, **3 постоянных мета-улучшения** вождя за звёзды (по 3 уровня каждое), **4 достижения** и заставку перехода к Бронзовому веку.

**Маршрут показа на 10–15 минут.**
- *0–3 мин (ступень 1 — базовый цикл и защита):* пройти уровень 1 «Первый ужин» (2:00) по светящимся шагам обучения, купить каменный топор или хижину, получить первые звёзды и на экране «Улучшения» прокачать «Быстрые ноги» или «Крепкую спину».
- *3–7 мин (ступень 2 — хищники и второй костёр):* запустить уровень 2 «Волки и частокол» (отбить кражу у волка, построить частокол с 4 автоматическими калитками) или уровень 3 «Прорубь» (замёрзшее озеро слева от лагеря, рыбалка, поддержание малого костра и заказы путников на жареную рыбу).
- *7–11 мин (ступень 3 — автоматизация лагеря):* на уровне 4 «Помощники» нанять сборщика хвороста и охотника, прокачать точку оружия до «Огненной дубины» (пойманный кролик сразу даёт жареное мясо).
- *11–15 мин (финал эпохи — бой с боссом):* на уровне 5 «Мамонт» пережить ночь и встретить выход мамонта из леса: показать дорожку тарана, красный круг топота, пролом частокола, рассыпание стопок, фазу «ЯРОСТЬ!» на 50% HP с двойным тараном, добивание в замедлении, тост «НОВОЕ ДОСТИЖЕНИЕ» и заставку «КАМЕННЫЙ ВЕК ПРОЙДЕН» → «СКОРО: БРОНЗОВЫЙ ВЕК».

| Пункт | Коммиты и блоки кода |
| --- | --- |
| Три этапа прогрессии и босс | [`c60c04a`][c60c04a] · [`d16f061`][d16f061] · [`b119410`][b119410] · [`f103f2b`][f103f2b] · [`ed67400`][ed67400] · [`e4f2115`][e4f2115] · [`04bccc4`][04bccc4] · [`a0a302c`][a0a302c] · [`eb6975e`][eb6975e] · [конфигурация 5 уровней в `levels.ts`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/data/levels.ts#L89-L174) · [лестница оружия и параметры помощников в `upgrades.ts`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/data/upgrades.ts#L34-L73) · [автомат мамонта, топот и ярость в `Boss.ts`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/systems/Boss.ts#L67-L154) · [достижения в `achievements.ts`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/data/achievements.ts#L26-L52) |
| Оптимизация сборки и рендера | [`82513c0`][82513c0] (разнос звуков и полётов клыков по кадрам) · [однократный синтез `AudioBuffer` в кэш Phaser без внешних аудиофайлов](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/sounds.ts#L42-L55) · [лимит живых частиц снега `maxAliveParticles: 45`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/scenes/GameScene.ts#L198-L207) · [отключение стартового замедления `panicMax: 0`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/config.ts#L50-L57) |
| Сенсорное управление и поворот | [`6b3a45e`][6b3a45e] · [`561641b`][561641b] · [`552be4c`][552be4c] · [пересчёт размера игры в портретной и альбомной ориентации (`SCREEN_SHORT_SIDE = 640`) и запрет контекстного меню](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/config.ts#L12-L73) · перестановка `Hud`, `StarGoals`, `StoneTablet`, `NightOverlay` и `MenuScene` по событию `resize` |

Замеры размера сборки, статус проверки в браузерах и на телефоне, а также [известные проблемы и ограничения](./PERFORMANCE_NOTES.md#известные-проблемы-и-ограничения) собраны в [`PERFORMANCE_NOTES.md`](./PERFORMANCE_NOTES.md).

---

## Домашняя работа №5 — аналитика

*(В четырёхчастной нумерации курса — **ДЗ 4**.)*

| Пункт | Коммиты и блоки кода |
| --- | --- |
| Единая точка `track()` и схема событий | [`e3e91a1`][e3e91a1] · [`7b6c49a`][7b6c49a] · [`eb6975e`][eb6975e] · [типы `LevelStats`, `AnalyticsEvent` и функция `track()` в `src/game/analytics.ts`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/analytics.ts#L15-L57) |
| Отправка событий из автомата состояний | [закрытие вкладки `tabClosed`, старт уровня `levelStart`, пауза `pause` с источником, `resume`, `restart`, `quitToMenu`, завершение уровня `levelEnd` со звёздами и полной статистикой и открытие достижений `achievement`](https://github.com/AYUREVA/Fire-Age/blob/3c175d8d726adb08faf160c07a5a2c945f3c5478/src/game/scenes/GameScene.ts#L889-L1060) |
| Подключение Яндекс.Метрики (`v0.9.3`) | [`fb2ea49`][fb2ea49] · счётчик `115374157` в `index.html`, `YANDEX_METRIKA_ID` в `src/game/settings.ts`, отправка `reachGoal` со строковыми срезами, числовыми метриками и шаговыми вехами воронки `level_1..5_started` / `level_1..5_won` с защитой от блокировщиков рекламы в `src/game/analytics.ts` |

### Что уже готово и что остаётся для живого отчёта

- В коде игры аналитика полностью разведена по правилам архитектуры: игровые объекты ничего не знают о счётчике, а все **9 событий** (`levelStart`, `nightStart`, `levelEnd`, `pause`, `resume`, `restart`, `quitToMenu`, `achievement`, `tabClosed`) отправляются только из переходов автомата `GameScene` через единую функцию `track()`.
- В dev- и браузерной консоли события печатаются с префиксом `[analytics]` (управляется константой `ANALYTICS_LOG` в `settings.ts`).
- [`ANALYTICS_PLAN.md`](./ANALYTICS_PLAN.md) содержит 5 продуктовых вопросов, карту событий и параметров, ожидаемый порядок их срабатывания, схему воронки по 5 уровням Каменного века, инструкцию проверки с `?_ym_debug=2` и шаблон отчёта по живым данным после лекции 10.
- В `v0.9.3` в `index.html` подключён счётчик Яндекс.Метрики (`115374157`), а `track()` независимо от `ANALYTICS_LOG` отправляет все 9 событий (дискретные срезы строками, `isWin` булевым значением, метрики объёма целыми числами) и шаговые цели воронки `level_1..5_started` / `level_1..5_won` с дедупликацией за визит и досылкой пройденных уровней из `save.ts` — с защитой от блокировщиков рекламы. Для завершения живого отчёта остаётся опубликовать `v0.9.3` в `main`, собрать визиты приглашённых тестировщиков и заполнить числа и скриншот воронки в [`ANALYTICS_PLAN.md`](./ANALYTICS_PLAN.md#отчёт-по-живым-данным-после-лекции-10).

---

## Сводная таблица документов

| Файл | Назначение |
| --- | --- |
| [`README.md`](./README.md) | Полное описание игры, всех механик Каменного века, управления, констант `settings.ts`, структуры проекта и публикации |
| [`CHANGELOG.md`](./CHANGELOG.md) | Авторский журнал изменений по версиям от `0.1` до `0.9.1` |
| [`HOMEWORKS_REPORTS.md`](./HOMEWORKS_REPORTS.md) | Эта сводка по домашним заданиям с таблицами коммитов, схемой архитектуры, маршрутами показа и тремя ответами |
| [`PLAYTEST_NOTES.md`](./PLAYTEST_NOTES.md) | Наблюдения из игровых тестов `Fire Age`, UX-изменения «до / изменение / после» и форма для двух молчаливых плейтестов |
| [`PERFORMANCE_NOTES.md`](./PERFORMANCE_NOTES.md) | Замеры production-сборки, длинная сессия 10–15 минут, оптимизации, проверка браузеров и телефона, известные ограничения |
| [`ANALYTICS_PLAN.md`](./ANALYTICS_PLAN.md) | 5 вопросов аналитики, карта событий и параметров, порядок событий, воронка по 5 уровням, план проверки и шаблон живого отчёта |

<!-- Ссылки на коммиты -->

[87cbd56]: https://github.com/AYUREVA/Fire-Age/commit/87cbd56535ef67fc72d3bda43d02b101593b3da5
[b55fc62]: https://github.com/AYUREVA/Fire-Age/commit/b55fc6213eebacc23a2ceddef57084e5d346ff21
[6b3a45e]: https://github.com/AYUREVA/Fire-Age/commit/6b3a45edc57e1ad302b93783fea9eb08b07bbad5
[5376fd5]: https://github.com/AYUREVA/Fire-Age/commit/5376fd58c1b59f79ca5bd41cc09081cea007c1d1
[f095418]: https://github.com/AYUREVA/Fire-Age/commit/f0954185fe8e482aa7051683643f305d07e1c7ca
[57fd7f2]: https://github.com/AYUREVA/Fire-Age/commit/57fd7f2e5f3f32b9b631dcf1a1f3238db9594e29
[98829e5]: https://github.com/AYUREVA/Fire-Age/commit/98829e5df0b2ab8e4d369881a75af85d272bf198
[b7575d1]: https://github.com/AYUREVA/Fire-Age/commit/b7575d1b9e98b99eb902ae3acd52426b38e0f18f
[6e93249]: https://github.com/AYUREVA/Fire-Age/commit/6e93249e696dc56b03924ce0b58229931a5ce630
[49e46ce]: https://github.com/AYUREVA/Fire-Age/commit/49e46ce14e5018aeb7d00494fad43115a2a97f4f
[fd946da]: https://github.com/AYUREVA/Fire-Age/commit/fd946da1fbb695bebb56e96f247504563e9f999c
[db0aff3]: https://github.com/AYUREVA/Fire-Age/commit/db0aff3665972fd449fcac14ca4cbcf8a98b58fa
[d58c6b0]: https://github.com/AYUREVA/Fire-Age/commit/d58c6b0ac20f5da77960bd3717a3d9b5ad55bb33
[7155277]: https://github.com/AYUREVA/Fire-Age/commit/7155277768c5fe808b715d54f62bbb72e59996b5
[63accac]: https://github.com/AYUREVA/Fire-Age/commit/63accac18141941f34227a713071f85da15b9104
[e44c03c]: https://github.com/AYUREVA/Fire-Age/commit/e44c03cb009fffb1cd2a420a3c3f32cca70ef72f
[561641b]: https://github.com/AYUREVA/Fire-Age/commit/561641b33e6a39f6ff561cf0915b824b70ba6f73
[552be4c]: https://github.com/AYUREVA/Fire-Age/commit/552be4cb1f9367ec32f184d2552be0834ddd34ee
[d84d48c]: https://github.com/AYUREVA/Fire-Age/commit/d84d48ce5165962d8ea4103cc86e451191eec5d9
[b944983]: https://github.com/AYUREVA/Fire-Age/commit/b944983defd33eff377bfd4b1ce6251318ec52b2
[e3e91a1]: https://github.com/AYUREVA/Fire-Age/commit/e3e91a1e7c17d3322d65f343d0f8cd7c644a569f
[c60c04a]: https://github.com/AYUREVA/Fire-Age/commit/c60c04ae457a0feeae2492f0258fa9215ec4de08
[3c4cffe]: https://github.com/AYUREVA/Fire-Age/commit/3c4cffe46fc1b53f654fbaac608bfc32ccb288c1
[7b6c49a]: https://github.com/AYUREVA/Fire-Age/commit/7b6c49afb1fef3b1d23a464579c04abe4bbf73cd
[2c7b679]: https://github.com/AYUREVA/Fire-Age/commit/2c7b6793cd4019fb0ed39f86ffdb072dc8473d26
[42e8084]: https://github.com/AYUREVA/Fire-Age/commit/42e80840f506936e5db8a6d5aa9caaee3cdab1cc
[30786a9]: https://github.com/AYUREVA/Fire-Age/commit/30786a95a1e58136ba516e4453a42f1fef7c4175
[448e83e]: https://github.com/AYUREVA/Fire-Age/commit/448e83e807c5d173e52beed891b33b2a5e1b9761
[5fd21ed]: https://github.com/AYUREVA/Fire-Age/commit/5fd21ed98a3253c0b6c1b63f9c7af98056f4e03f
[13b71ab]: https://github.com/AYUREVA/Fire-Age/commit/13b71ab0f0b2910439647e59901812f6adbeaa41
[59a5115]: https://github.com/AYUREVA/Fire-Age/commit/59a5115d360b62d54f533c22a4eca81454e228c0
[86ba320]: https://github.com/AYUREVA/Fire-Age/commit/86ba320e5f1484932b7089c87b76d804d886bbc4
[987638b]: https://github.com/AYUREVA/Fire-Age/commit/987638bc61f3f13526a439b907f0a08dce37159d
[03baa65]: https://github.com/AYUREVA/Fire-Age/commit/03baa656edebfc91bed7e4c24768fa8d6e4a122b
[ace476d]: https://github.com/AYUREVA/Fire-Age/commit/ace476d9f6fcfd47732803c5e840b43ce7e34bb0
[dee00c1]: https://github.com/AYUREVA/Fire-Age/commit/dee00c128745003e972fa7280a958b4741a8a40b
[b0a3406]: https://github.com/AYUREVA/Fire-Age/commit/b0a3406c522d4ab70af20ca6dc7265498d05455b
[2e79e90]: https://github.com/AYUREVA/Fire-Age/commit/2e79e9034d8cfba5403f2199d69e744218f7bf5e
[d16f061]: https://github.com/AYUREVA/Fire-Age/commit/d16f0610d075fd9cc8f9f4847bee436865667f61
[b119410]: https://github.com/AYUREVA/Fire-Age/commit/b119410ef2aaf2260a896c658782b9a6f8aab3d5
[f103f2b]: https://github.com/AYUREVA/Fire-Age/commit/f103f2bdd059008951ca7df75f1a2c54b6b246b5
[ed67400]: https://github.com/AYUREVA/Fire-Age/commit/ed67400c473eec5f385f2b7a38d8ce3b6410d679
[e4f2115]: https://github.com/AYUREVA/Fire-Age/commit/e4f211553a2ccafa62b4855cf2dbd399d15e3d53
[04bccc4]: https://github.com/AYUREVA/Fire-Age/commit/04bccc45922143e95efde0fd7b8f1f719c03e9d8
[eb6975e]: https://github.com/AYUREVA/Fire-Age/commit/eb6975ea97c3adf42a6ee2bba8418a947c539b47
[523a3fe]: https://github.com/AYUREVA/Fire-Age/commit/523a3fede7618737e7e521a6621575fde8df2f1f
[82513c0]: https://github.com/AYUREVA/Fire-Age/commit/82513c0344c0249b1b9bb61eb953e757a34612c3
[a0a302c]: https://github.com/AYUREVA/Fire-Age/commit/a0a302c3a8c7b03140bfb677cf8ede01523d5c65
[70f5b7f]: https://github.com/AYUREVA/Fire-Age/commit/70f5b7f8fbc6e4c23d3fb11e3456145a57195973
[3c175d8]: https://github.com/AYUREVA/Fire-Age/commit/3c175d8d726adb08faf160c07a5a2c945f3c5478
[a6596f4]: https://github.com/AYUREVA/Fire-Age/commit/a6596f4dc3559477c5cf4e0a591bd6d56952a1a4
[62f23db]: https://github.com/AYUREVA/Fire-Age/commit/62f23db7b60dc6fc073db1fde1c510552eb5b246
[fb2ea49]: https://github.com/AYUREVA/Fire-Age/commit/fb2ea49a8d0559ca808f6011b654d48e8ea86ff7
