# VOGUE-site — технический аудит перед редизайном

Дата аудита: 2026-12-28.
Аудит выполнен только чтением и безопасной диагностикой. Исходный код, CSS, зависимости, конфигурация, ресурсы и Git-ветки не изменялись. Создан только этот документ.
Все пути указаны от корня проекта `C:\Users\kiril\Desktop\музыка\VOGUE-site`.

---

## 1. Git и состояние проекта

| Параметр | Фактическое значение |
|---|---|
| Текущая ветка | `main` |
| HEAD | `8a33e4e1ff4e42812cd3dc92b1bf0b5978a9242a` — `1` (2026-12-28 02:50:45 +0300) |
| Последний коммит | `1`, изменён только `src/styles/index.css` (+3 строки: `top: auto; width: auto; height: auto;` в `.player-bar button[data-tooltip]::after` — фикс tooltip) |
| Синхронизация с origin | `main...origin/main` без ahead/behind, локальный `main` = `origin/main` = `8a33e4e` |
| Отслеживаемые изменения | отсутствуют (`git diff --stat` пуст, индекс чист) |
| Незакоммиченные файлы | 5 неотслеживаемых видео: `public/covers/main_merch.mp4`, `public/covers/main_music.mp4`, `public/covers/main_tour.mp4`, `public/covers/merch.mp4`, `public/covers/tour.mp4` (добавлены 2026-12-28, в git не входят) |
| Незавершённые операции Git | не обнаружено (нет `MERGE_HEAD`, `REBASE_HEAD`, `CHERRY_PICK_HEAD`, `BISECT_*`, `rebase-*`) |
| Stash | 2 записи: `stash@{0}` — `On fix-curtain: WIP desktop cascade padding fix` (`src/components/CascadeYear.tsx`, +15); `stash@{1}` — `WIP on adapt-mobile` (`src/styles/index.css`, +24/−1) |

Другие локальные ветки (не трогались):

| Ветка | Последний коммит | Примечание |
|---|---|---|
| `adapt-desktop` | `ee32d5c Add desktop minimum font and touch target sizes` | отдельная линия; `git diff main..adapt-desktop` — 82 файла, 93 добавления / 2609 удалений (ветка сильно расходится с main) |
| `adapt-mobile` | `f7ffd1e Add mobile home covers with responsive picture sources` | отдельная линия; 78 файлов, 116/2532 |
| `backup-main` | `8154f39 FINAL COMMIT BEFORE RESOL` | общий предок с `integration` (`git merge-base main integration` = `8154f39`) |
| `feature-scramble` | `630ac36 Repeat TRAUMATIZED scramble every 5s on home` | по названию дублирует `d4515c2` в main, но это другой коммит |
| `fix-curtain` | `350766c Align tablet header in one desktop-like row` | на ней висит `stash@{0}` |
| `fix-mobile` | `350766c Align tablet header in one desktop-like row` | указывает на тот же коммит |
| `integration` | `437bdb3 Merge adapt-mobile into integration` | merge-ветка старых адаптивных работ |

Вывод для старта редизайна: от `main` (`8a33e4e`). Она содержит актуальный Range-фикс (`functions/music/[[path]].js`, `public/_routes.json` в `b55993c`) и tooltip-фикс (`8a33e4e`), синхронизирована с origin и не содержит незавершённых операций. Ветки `adapt-desktop`, `adapt-mobile`, `integration`, `fix-curtain` — устаревшие/параллельные линии с большими расхождениями; переносить с них код вслепую нельзя. Перед созданием `feature/site-redesign` нужно решить судьбу 5 неотслеживаемых MP4: без коммита они не попадут в деплой и новый дизайн получит 404 на видео. Коммит/ветку в рамках аудита не создавали.

---

## 2. Архитектура приложения

### 2.1. Стек и версии

| Компонент | Факт |
|---|---|
| Точка входа | `index.html` → `<div id="root">` → `/src/main.jsx` (`createRoot`, `StrictMode`) → `src/App.jsx` |
| UI | React `^19.2.0` в `package.json`; фактически установлено `19.3.1` (`react`), `react-dom` той же линии |
| Сборщик | Vite `^7.1.10`, установлен `7.3.7`; `@vitejs/plugin-react` `^5.1.0`, установлен `5.2.0` |
| TypeScript | `typescript` в зависимостях отсутствует, `tsconfig*.json` не обнаружен; единственный TS-файл `src/components/CascadeYear.tsx` компилируется Vite/esbuild без проверки типов |
| Маршрутизация | библиотеки нет. Самописный hash-роутер `src/hooks/useHashRoute.js`: `#/` → home; `#/YYYY` для годов из `YEARS = [2021,2022,2023,2024,2025,2026,2027]` → year page; всё остальное → home |
| Состояние | React Context `PlayerProvider` (`src/context/PlayerContext.jsx`) + локальный state компонентов. Redux/Zustand/React Query не используются |
| Анимации | библиотеки нет: CSS keyframes/transitions + `requestAnimationFrame` + `IntersectionObserver`/`ResizeObserver` + JS-скрамбл |
| Медиа | библиотеки нет: нативный `new Audio()` в `PlayerContext`, HTML `<video>` в коде не используется (не обнаружено) |
| Провайдеры | один — `PlayerProvider` оборачивает весь `app-shell` в `App.jsx` |
| Сеть/бэкенд | только статика + `fetch` JSON-индексов `/music/lyrics-index.json`, `/music/best-index.json` + Cloudflare Pages Function `functions/music/[[path]].js` (Range для `/music/*`) |
| Шрифты | внешние Google Fonts в `index.html`: Onest, Unbounded, Manrope, IBM Plex Mono, UnifrakturMaguntia. Локальных файлов шрифтов нет |
| PWA/аналитика/тесты | не обнаружено |

### 2.2. Маршруты и страницы

| Маршрут | Что рендерится | Файлы |
|---|---|---|
| `#/` (пустой hash) | HOME: полноэкранная обложка-фото `av2`/`av3_mobile` + блок TRAUMATIZED | `src/components/Home.jsx`, `src/components/TraumatizedScramble.jsx` |
| `#/2021` … `#/2026` | Годовая страница: список альбомов + блок `#SINGL3S` | `src/components/YearPage.jsx` → `src/components/CascadeYear.tsx` |
| `#/2027` | Заглушка `ERROR` с засекреченным альбомом `GET A FUCK OUT` | `src/components/DecodingTeaser.jsx` |
| MERCH | **не обнаружено** (ни маршрута, ни компонента, ни данных) |
| TOUR | **не обнаружено** (ни маршрута, ни компонента, ни данных) |
| MUSIC (отдельная страница) | **не обнаружено**; роль «музыки» выполняют годовые страницы и HOME-блок TRAUMATIZED |

### 2.3. Layout (`src/App.jsx`)

```
<PlayerProvider>
  <div class="app-shell [page-home] [intro-full|intro-light]">
    <Header route navigatorOpen onToggleNavigator navigatorCrossRef />
    <main ref=mainRef class="[is-navigator-open]">
      <Home ... /> ИЛИ <YearPage year key={year} />
    </main>
    <Player />
    <VogueNavigator open onOpenChange crossRef />
    {splashActive && <DrawCrossSplash />}
    {curtainsVisible && <div class="intro-curtains">…}
  </div>
</PlayerProvider>
```

Особенности layout:
- `app-shell` — flex-колонка на `100dvh`; на годовых страницах `main` — единственный скролл-контейнер (`overflow-y: auto`), низ зарезервирован под плеер через `padding-bottom: calc(var(--player-h) + safe-area + 15px)` (`src/styles/index.css`, ~1349–1386).
- На HOME `main` фиксированной высоты без скролла (`~1652–1668`).
- `Header` смонтирован всегда; `NeonCross` — только для `route.type === "year" || "home"`.
- `Player` смонтирован всегда и сам выбирает desktop- или mobile-реализацию по `matchMedia("(max-width: 1199px)")`.

### 2.4. Состояние в `App.jsx`

- `route` — из `useHashRoute`.
- `splashActive`, `splashLeaving` — стартовый экран с рисующимся крестом (`DrawCrossSplash`).
- `navigatorOpen` — открыт ли `VogueNavigator`; закрывается при смене `route.type`/`route.year`.
- `introMode`: `"full"` — первый заход на HOME за время загрузки страницы; `"light"` — возврат на HOME после ухода; `"none"` — при `prefers-reduced-motion` или на других страницах.
- `introPhase`: `"pending" → "running" → "done"`.
- `photoReady`, `fontsReady` — синхронизация старта интро; `curtainsVisible` — шторки `intro-curtains` (1200 мс).
- Модульная переменная `hasNavigatedAway` (вне компонента) — «полное» интро показывается только один раз за загрузку страницы.
- Тайминги: splash ждёт фото/шрифты (от 1300 до 2500 мс от старта), `full`-интро 2200 мс, `light` — 1200 мс, reduced-motion splash 600 мс.
- `useSmoothWheelScroll(mainRef, route.type === "year", route.year)` — инерция колеса только на годовых страницах.
- Сброс `main.scrollTop = 0` при смене года (три кадра через `requestAnimationFrame`).

### 2.5. Карта компонентов

| Компонент | Путь | Назначение | Зависит от | Входные данные | Собственное состояние | Что делает |
|---|---|---|---|---|---|---|
| `App` | `src/App.jsx` | Корневой layout, роутинг, интро, splash, navigator | Header, Home, YearPage, Player, VogueNavigator, DrawCrossSplash, PlayerProvider, useHashRoute, useSmoothWheelScroll | — | route, splash, introMode/Phase, photoReady, fontsReady, curtainsVisible, navigatorOpen | Управляет фазами интро «Кино», закрывает navigator при смене маршрута, сбрасывает скролл года |
| `Header` | `src/components/Header.jsx` | Верхняя панель: бренд VOGUE, годы, крест-кнопка | `YEARS`, `navigate`, `NeonCross` | `route`, `navigatorOpen`, `onToggleNavigator`, `navigatorCrossRef` | `rollingYear`, refs таймера/года | Рендерит годы `<2026` в `.site-nav`, `>=2026` в `.site-nav-featured-years`; анимация `year-roll`; пишет CSS-переменную `--header-h` через `ResizeObserver` при ширине `< 1200` |
| `NeonCross` | `src/components/NeonCross.jsx` | Кнопка-крест (открыть/закрыть VOGUE NAVIGATOR) | `/decorative/cross.png` | `open`, `onToggle`, `buttonRef` | — | Кнопка `.site-nav-cross` с многослойным неоновым оформлением (CSS) |
| `Home` | `src/components/Home.jsx` | HOME-сцена: полноэкранное фото-обложка + блок TRAUMATIZED | `TraumatizedScramble` | `onPhotoReady`, `scrambleStartToken`, `scrambleDelay` | `isLandscape`, `loadState`, `useFallback` | `<picture>` с AVIF/WebP/мобильными источниками, `decode()`, таймаут 12 с, fallback JPG; рендер `.trauma-*` |
| `TraumatizedScramble` | `src/components/TraumatizedScramble.jsx` | Скрамбл слова `Traumatized` над обложкой | — | `startToken`, `startDelay` | refs (RAF, таймеры, измеренные ширины букв) | Побуквенная анимация глифами, повтор каждые 5 с после завершения, hover-скрамбл, `prefers-reduced-motion`, измерение ширин через canvas |
| `DrawCrossSplash` | `src/components/DrawCrossSplash.jsx` | Стартовый чёрный экран с рисующимся SVG-крестом | — | `leaving`, `reducedMotion` | — | SVG-крест 39×67 (`draw-cross-vertical/horizontal`) |
| `DecodingTeaser` | `src/components/DecodingTeaser.jsx` | Страница 2027: `ERROR...`, `GET A FUCK OUT`, 10 строк-заглушек | `utils/scramble.js`, `decoding.css`, `/decorative/cross.png` | — | `revealed`, `title`, `dots`, `plates`, `hits`, `toast`, `rows` + refs | Бесконечный скрамбл заголовка, прогресс-бары с `ACCESS DENIED`, toast-фразы по клику, hover-глитч |
| `YearPage` | `src/components/YearPage.jsx` | Страница года: превращает данные каталога в `YearEntry` | `catalog.js`, `usePlayer`, `encodeMediaPath`, `CascadeYear`, `DecodingTeaser`, `cascade.css` | `year` | — (useMemo) | Для 2027 — `DecodingTeaser`; для 2021–2026 — `CascadeYear` с обложками и колбэком `playTrack` |
| `CascadeYear` | `src/components/CascadeYear.tsx` | Ядро годовой страницы: альбомы-«острова» + каскад из 3 обложек + два столбца синглов | `useDuration`, `formatTime`, CSS `.vc-*` | `entry`, `fallbackCover`, `onPlay`, `activeId`, `isPlaying` | `current`, refs и измерение геометрии | Рендерит `Row`, `CascadeCover`, `AnimatedTitle`, `SafeImage`, `Eq`; управляет reveal-анимациями (IntersectionObserver/скролл), hover-lock каскада, динамическим padding островов, измерением `--vc-sx/--vc-sy` |
| `AlbumBlock` | `src/components/AlbumBlock.jsx` | Старый блок альбома (обложка + `<ol>` треков) | `catalog.js`, `encodeMediaPath`, `TrackRow` | `album` | — | **Нигде не импортируется** (мёртвый код) |
| `TrackRow` | `src/components/TrackRow.jsx` | Старая строка трека | `usePlayer`, `useDuration`, `media.js` | `track`, `index`, `compact`, `queueId`, `thumb` | — | **Нигде не импортируется**, кроме `AlbumBlock` (мёртвый код) |
| `Player` | `src/components/Player.jsx` | Плеер: desktop-бар, полноэкранный режим, модалка Lyrics; выбор mobile-реализации | `usePlayer`, `media.js`, `lyricsSearch.js`, `MobilePlayer` | — (данные из контекста) | `isLyricsOpen`, `isLyricsClosing`, `lyrics`, `playerBarVisible`, `dominantColor`, `speedMenuOpen`, `manualLyricsScroll`, `lyricsTranslateY` + множество refs | Транспорт, seek, громкость, скорость, repeat-one, shuffle, загрузка LRC/TXT, синхронизация строк, автоскролл, tilt обложки, canvas-доминантный цвет |
| `MobilePlayer` | `src/components/MobilePlayer.jsx` | Мобильный плеер: нижняя мини-панель + полноэкранный sheet (свайп вниз, lyrics внутри) | `media.js`, `lyricsSearch.js` | пропсы от `Player` (состояние и колбэки) | `speedMenuOpen`, `fullscreenVisible/Closing/Entered`, `backdrop`, refs | Рендер мини-бара с прогресс-кольцом, sheet, drag-to-close, свайпы lyrics, repeat cycle |
| `VogueNavigator` | `src/components/VogueNavigator.jsx` | Всплывающая панель «VOGUE NAVIGATOR»: био, лучшие треки, поиск по текстам | `usePlayer`, `catalog.js`, `bio.js`, `media.js`, `TelegramIcon`, `lyricsSearch.js` | `open`, `onOpenChange`, `crossRef` | `openSection`, `lyricsIndex`, `bestIndex`, `lyricsInput/Results/Query`, `sectionHeights`, `geometry`, `slit`, `closing` | Первый запрос индексов при открытии; curtain-анимация от координат креста; измерение DOM; поиск по строкам; запуск лучших треков очередью `best` |
| `TelegramIcon` | `src/components/TelegramIcon.jsx` | SVG-иконка Telegram | — | `className` | — | Ссылка `https://t.me/+G-9EVyTLlGo0NWMy` в навигаторе |

### 2.6. Хуки, утилиты, данные

| Файл | Назначение |
|---|---|
| `src/context/PlayerContext.jsx` (643 строки) | Единственный глобальный аудиоплеер: `new Audio()`, очередь каталога, `playTrack`, `playFromQueue`, `playTrackAt`, `toggle`, `next`, `prev`, `seek`, громкость, скорость, shuffle, repeat, expanded, error |
| `src/hooks/useHashRoute.js` | Парсинг hash и `navigate(path)` |
| `src/hooks/useDurations.js` | Внешний store длительностей: `primeDurations` из `discography.json`, `markUnresolved`, fallback-пробинг через `Audio` (`preload="metadata"`) только для треков без `duration` |
| `src/hooks/useSmoothWheelScroll.js` | Инерция колеса мыши для `main` на годовых страницах; тачпад/тач не перехватывает; уступает внешнему скроллу |
| `src/utils/media.js` | `encodeMediaPath` (оставляет `&=+,;:@$` сырыми, кодирует остальное), `formatTime`, `padIndex`, `PLAYBACK_SPEEDS = [1, 1.2, 1.4]`, `formatSpeed` |
| `src/utils/lyricsSearch.js` | `parseLyricsLines` (LRC-теги и таймкоды), `searchLyrics` (поиск фразы с границами слов, ё=е), `getPhrasePattern`, `normalizeLyricsText`, `formatTimecode`, `MIN_QUERY_LENGTH = 2` |
| `src/utils/scramble.js` | `scrambleString(text, {lock, glyphs})` |
| `src/data/catalog.js` | `YEARS`, `getCatalog`, `getYearEntry`, `flattenQueue`, `getCovers` |
| `src/data/discography.json` (1386 строк) | Сгенерированный каталог: `generatedAt: 2026-12-19T21:20:29.495Z`, `covers`, `years[]` |
| `src/data/bio.js` | 4 абзаца биографии `VOGUE_BIO` |
| `src/styles/index.css` (6970 строк) | Почти все стили приложения: токены, header, navigator, home, плеер (desktop/mobile), lyrics-модалка, intro, tooltip, адаптив |
| `src/components/cascade.css` (1496 строк) | Стили годовых страниц: `vc-*`, каскад обложек, reveal, float, hover, адаптив каскада |
| `src/components/decoding.css` (832 строки) | Стили 2027 `ERROR`-тизера |
| `src/data` / `public/music/*.json` | `lyrics-index.json` (99 записей), `best-index.json` (11 треков) — генерируются скриптом `scripts/generate-navigator-index.js` |

### 2.7. Передача данных

- Глобальный плеер: только через `usePlayer()` (контекст). Компоненты получают `currentTrack`, `isPlaying`, `playTrack`, `playFromQueue`, `playTrackAt`, `seek`, `setVolume`, `setPlaybackRate` и т.д.
- Конфигурация страниц: пропсы (`Home`, `YearPage`, `CascadeYear`, `Player` → `MobilePlayer`).
- Каталог: прямой импорт `discography.json` через `catalog.js` (статика в JS-бандле).
- Индексы навигатора: `fetch("/music/lyrics-index.json")`, `fetch("/music/best-index.json")`.
- События между компонентами: `onPlay`/`onPhotoReady`/`onToggleNavigator`/`onOpenChange`; `HashChange`; DOM-события.

---

## 3. Музыкальная система

### 3.1. Источник данных и генерация

- Каталог: `src/data/discography.json`. Формат: `{ generatedAt, covers: { portrait, artwork }, years: [{ year, albums: [{ title, cover?, tracks: Track[] }], singles: Track[] }] }`.
- `Track`: `id` (путь без ведущего `/`), `src` (публичный путь `/music/...`), `fileName`, `displayName` (без номера трека), `title`, `artist`, `year`, `releaseType` (`album` | `single`), `releaseTitle`, `duration` (секунды, посчитано `ffprobe`).
- Генератор каталога: `scripts/generate-catalog.js` (200 строк, команда `npm run generate:catalog`). Обновляет только `src/data/discography.json`. Скрипт **не идемпотентен относительно текущего JSON**: `findCover("av")` вернёт `/covers/av1.png`, `findCover("av2")` — `/covers/av2.png`, тогда как в текущем `discography.json` записаны `portrait: null`, `artwork: "/covers/av1.webp"`; `YEARS` в генераторе — только 2021–2026. Запускать его без сверки нельзя.
- Индексы навигатора: `scripts/generate-navigator-index.js`, вызывается как `predev` и `prebuild`. Пишет `public/music/lyrics-index.json` (99 записей) и `public/music/best-index.json` (11 записей). Форматы текстов: приоритет `.lrc` (7), затем `.txt` (92). Для каждого аудио берётся один файл текста по ключу папка + номер трека, суффикс ` (Стандарт)` игнорируется.
- В `public/music` фактически: 119 MP3 (108 из каталога + 11 `best/`), 7 LRC, 93 TXT, 11 DOCX/DOCX-подобных, 8 изображений, 2 JSON; общий размер `public/music` — примерно 502 МБ. MP3 каталога суммарно ~477,5 МБ, самый большой — 9 356 716 Б (`2021/singles/01 QUADRO, VOGUE, young Dee, Lil Чай - Курим по крупному.mp3`).
- Обложки: у альбомов — поле `album.cover` (файл в папке альбома); у синглов обложки в каталоге отсутствуют, UI подставляет `/covers/av1.webp` (`YearPage.jsx`, `catalog.js`). У `From Ghetto to Ghetto` и `ТРАВМATED`/др. фактическая проверка показала: все `cover` и `src` из `discography.json` существуют на диске (пропусков нет).
- `public/music/2024/singles/Gemini_Generated_Image.jpeg` (864×1147) в каталоге не упомянут и в коде не используется.

### 3.2. Потоки воспроизведения

- `flattenQueue(catalog)` (`src/data/catalog.js`): плоская очередь «все годы → альбомы → синглы»; для треков альбомов подставляет `cover` альбома, для синглов — `/covers/av1.webp`. Индекс элемента очереди используется как `currentIndex`.
- Группы воспроизведения (`catalogGroupByIndex`): каждый релиз (альбом или список синглов года) — отдельная группа для shuffle.
- `playTrack(id, queueId = "catalog")`: из карточек/строк годовых страниц (`YearPage` → `CascadeYear` → `onPlay(track)` → `usePlayer().playTrack(track.id)`) и `TrackRow`. Если трек уже текущий — переключает play/pause; иначе `playAt(index, queue, queueId)`.
- `playAt`: ставит `audio.src = encodeMediaPath(track.src)` (или `currentTime = 0`, если тот же файл), сбрасывает ошибку/время, применяет `playbackRate`, ждёт `loadeddata` (или таймаут 15 с), затем вызывает `play()`. Отменяемая попытка хранится в `cancelPendingPlayRef`.
- `playFromQueue(tracks, startIndex, "best")`: очередь из `best-index.json` (11 треков), подставляются метаданные/обложки из каталога по нормализованному названию; используется в `VogueNavigator` (пункт «Лучшие треки»).
- `playTrackAt(id, seconds, queueId)`: запуск с секунды (поиск по текстам); перемотка ставится сразу и повторно по `loadedmetadata`.
- `next()`: если shuffle off или очередь `best` — следующий индекс, в конце — `repeatAll` → с 0; если shuffle on — порядок внутри группы релиза (перемешивание Фишера—Йетса, текущий первым).
- `prev()`: без shuffle при `currentTime > 3` — перемотка в 0, иначе предыдущий трек; при shuffle — предыдущий по перемешанной группе.
- `seek(time)`: `audio.currentTime = clamp(time, 0, duration)`.
- Громкость: `setVolume` пишет в `audio.volume` и в `localStorage` под ключом `vogue-player-volume`; значение по умолчанию `0.5`; 0 (mute) сохраняется корректно.
- Скорость: `PLAYBACK_SPEEDS = [1, 1.2, 1.4]`, `playbackRate` применяется к `audio`, `preservesPitch = false` (WebKit/Moz тоже). Не сохраняется между перезагрузками и не биндится к `localStorage`.
- Repeat: `toggleRepeatOne` (desktop-бар) включает только повтор одного трека; `cycleRepeat` (mobile) переключает `off → all → one`; `advancePlaybackRef` = `next` вызывается на `ended`, если `repeatOne` выключен. На desktop режим `repeat all` через интерфейс недоступен.
- Shuffle: `toggleShuffle`, порядок хранится в ref и сбрасывается при переключении.
- Ошибки: `error`-событие `Audio` — одна автоматическая перезагрузка того же `src` через 800 мс, если пользователь хотел играть; `NotAllowedError` — сообщение «Воспроизведение заблокировано браузером. Нажмите Play ещё раз.», `pendingResumeRef`.
- Создание аудиосессий: единственный `new Audio()` создаётся в `useEffect(..., [])` внутри `PlayerProvider`; повторные `play()` не создают новых элементов. Второй тип `Audio` — временный probe в `useDurations.js` (только для треков без `duration`; для каталога все длительности уже в JSON, `markUnresolved` помечает отсутствующие как `null`, поэтому массового пробинга нет).
- `expanded` (полноэкранный режим) — в контексте; lyrics-модалка (`isLyricsOpen`) — локально в `Player`.

### 3.3. Lyrics

- Загрузка: при открытии lyrics (`isLyricsOpen`) `Player.jsx` берёт `currentTrack.src`, заменяет `.mp3` на `""` и формирует кандидатов `[base.lrc, base.txt]`. Затем читает `/music/lyrics-index.json` и, если для `trackSrc` есть `textPath` (например, `01 Vogue - Одержим (Стандарт).lrc`), ставит его первым. Файлы запрашиваются с `cache: "no-cache"`, HTML-ответ (SPA-fallback) отбрасывается.
- Приоритет: **LRC выше TXT**; индекс генерирует один `textPath` на трек.
- Парсинг: `parseLyricsLines` поддерживает LRC-теги `[mm:ss.xx]` (включая несколько тегов на строке), мета-теги `[ar:...]`, таймкоды в начале/в скобках/инлайн, чистку служебных строк и имён файлов; строки без букв отбрасываются.
- Синхронизация: если есть хотя бы одна строка с `time`, вычисляется `activeLyricsIndex` (последняя строка с `time <= currentTime`). В desktop подсвечивается активная строка, `lyricsTranslateY` центрирует её, реализованы ручной wheel/touch-скролл с возвратом через 3 с, клик по строке — `seek(time)`, кнопка «К текущему моменту». В mobile активная строка скроллится в `mplayer-stage-lyrics`.
- Если LRC/TXT нет: «Текст песни пока отсутствует».
- Модалка lyrics на desktop — `.player-lyrics-modal` (`z-index: 70`), закрытие по фону/Escape/крестику, анимация закрытия 300 мс.
- Независимо от lyrics-модалки поиск по строкам живёт в `VogueNavigator` (`searchLyrics` по `lyrics-index.json`) и умеет запускать трек с найденного таймкода.

### 3.4. Что можно сохранить при полном изменении интерфейса

Без переписывания логики воспроизведения сохраняются:
- `src/context/PlayerContext.jsx` целиком (API `usePlayer`, единственный `Audio`, очередь, shuffle/repeat, seek, громкость, скорость, ошибки, `playTrack`/`playFromQueue`/`playTrackAt`).
- `src/data/catalog.js` + `discography.json` (структура данных и `flattenQueue`).
- `src/utils/media.js` (`encodeMediaPath`, `formatTime`, `PLAYBACK_SPEEDS`, `formatSpeed`).
- `src/utils/lyricsSearch.js`, `src/hooks/useDurations.js`.
- `src/hooks/useHashRoute.js` (при сохранении hash-навигации) и `functions/music/[[path]].js` + `public/_routes.json`.
- Загрузка lyrics и синхронизация строк в `Player.jsx` (её можно вынести в хук/компонент без смены логики).
- `generate-navigator-index.js` и индексы.

Требуют переработки только представление: `Player.jsx` DOM/разметка/классы, `MobilePlayer.jsx`, desktop/mobile CSS плеера, привязка к `.site-header`/`.player-bar` в `VogueNavigator`, `CascadeYear` и страницы.

---

## 4. Инвентаризация дискографии

### 4.1. Сводка по годам

| Год | Альбомов | Синглов | Треков в альбомах | Всего треков | Макс. длина названия трека (символов) |
|---|---|---|---|---|---|
| 2021 | 0 | 10 | 0 | 10 | 17 |
| 2022 | 4 | 13 | 45 | 58 | 20 |
| 2023 | 2 | 4 | 15 | 19 | 17 |
| 2024 | 0 | 8 | 0 | 8 | 17 |
| 2025 | 0 | 4 | 0 | 4 | 18 |
| 2026 | 1 | 3 | 6 | 9 | 17 |
| 2027 | 0 (только тизер `DecodingTeaser`, не в `discography.json`) | 0 | 0 | 0 | — |
| **Итого** | **7** | **42** | **66** | **108** | **20** |

Порядок релизов задан в `discography.json` (годы по возрастанию; альбомы внутри года — по алфавиту `localeCompare("ru", {numeric:true})` из генератора; синглы — по имени файла с числовыми префиксами).

### 4.2. Таблица релизов

| Год | Название релиза | Тип | Кол-во треков | Обложка | Музыкальные файлы |
|---|---|---|---|---|---|
| 2021 | SINGLES (2021) — 10 синглов | синглы (список года) | 10 | нет своей; UI подставляет `/covers/av1.webp` | 10 MP3 + 9 TXT; 1 LRC (`01 … Курим по крупному.lrc`); у `06 … д`Акоста` текста нет |
| 2022 | BUSINESS CLASS | альбом | 17 | `/music/2022/albums/BUSINESS CLASS/BUSINESS_CLASS.jpeg` (1024×1024) | 17 MP3 + 17 TXT |
| 2022 | From Ghetto to Ghetto | альбом | 14 | `/music/2022/albums/From Ghetto to Ghetto/from ghetto to ghetto.webp` (1024×1024) | 14 MP3 + 14 TXT |
| 2022 | SEASON 1: ALREADY GOAT | альбом | 7 | `/music/2022/albums/SEASON 1 ALREADY GOAT/season 1 already goat.jpeg` (1024×1024) | 7 MP3 + 7 TXT |
| 2022 | The Worst Day | альбом | 7 | `/music/2022/albums/The Worst Day/the worst day.jpeg` (1024×1024) | 7 MP3 + 7 TXT |
| 2022 | SINGLES (2022) — 13 синглов | синглы (список года) | 13 | нет своей; UI подставляет `/covers/av1.webp` | 13 MP3 + 13 TXT |
| 2023 | VOGUE WORLD | альбом | 10 | `/music/2023/albums/VOGUE WORLD/vogue world.png` (1024×1024) | 10 MP3 + 10 TXT |
| 2023 | ZLO | альбом | 5 | `/music/2023/albums/ZLO/zlo.jpeg` (1024×1024) | 5 MP3 + 5 TXT |
| 2023 | SINGLES (2023) — 4 сингла | синглы (список года) | 4 | нет своей; UI подставляет `/covers/av1.webp` | 4 MP3 + 4 TXT |
| 2024 | SINGLES (2024) — 8 синглов | синглы (список года) | 8 | нет своей; UI подставляет `/covers/av1.webp`; в папке лежит неиспользуемый `Gemini_Generated_Image.jpeg` 864×1147 | 8 MP3 + 8 TXT |
| 2025 | SINGLES (2025) — 4 сингла | синглы (список года) | 4 | нет своей; UI подставляет `/covers/av1.webp` | 4 MP3 (+ 4 DOCX; TXT/LRC нет) |
| 2026 | TRAUMATIZED | альбом | 6 | `/music/2026/albums/TRAUMATIZED/traumatized.jpeg` (512×512) | 6 MP3 + 6 LRC (+ 4 `.mp3.docx`; TXT нет) |
| 2026 | SINGLES (2026) — 3 сингла | синглы (список года) | 3 | нет своей; UI подставляет `/covers/av1.webp` | 3 MP3 (+ 3 DOCX; TXT/LRC нет) |

Синглы 2021 (порядок в данных): `Курим по крупному`, `Маленькая сука`, `Отчаяние`, `PATEK PHILIPPE`, `Выехал из Польши`, `д`Акоста`, `Подняться повыше`, `CYKA MODE`, `РАСПИДАРАС`, `Mirage`.
Синглы 2022: `Не перезвоню`, `Drip Season`, `SOUTH SYPHER`, `Стаканы`, `Гендер`, `Соучастник`, `Сочувствие`, `Циклоп`, `Я люблю`, `Чипсы`, `Slime freestyle`, `Cash O`Clock`, `FREESTYLE`.
Синглы 2023: `Начни`, `Cook Old`, `Со мной`, `Паранойя`.
Синглы 2024: `Отрываюсь`, `Zooted`, `Привет`, `Саморефлексирую`, `balenci_rickowens`, `Бентли`, `Никогда`, `Последний раз`.
Синглы 2025: `Актуальность` (VOGUE & YADERNII), `CEO` (YADERNII & VOGUE), `OnlyFans`, `Как Там с Деньгами` (YADERNII & VOGUE).
Синглы 2026: `В другой`, `Почему так ебано`, `Matrix`.

### 4.3. Самый длинный трек-лист

| Показатель | Значение |
|---|---|
| Самый длинный альбом | **BUSINESS CLASS**, 2022, **17 композиций** |
| Альбомы с 14 треками | From Ghetto to Ghetto (2022, 14) |
| Самый длинный список SINGLES | **2022, 13 синглов** |
| Максимальная длина названия трека в BUSINESS CLASS | **16 символов** — `Суперспособность` (track 13); также `Забыл твоё имя` и `BUSINESS CLASS` — по 14 |
| Максимальная длина названия трека в SINGLES 2022 | **15 символов** — `Slime freestyle`; далее `Не перезвоню`, `SOUTH SYPHER`, `Cash O`Clock` — по 12 |
| Максимальная длина названия трека по всему каталогу | **20 символов** — `From Ghetto 2 Ghetto` (2022, альбом From Ghetto to Ghetto) |
| Максимальная длина `displayName` (артист + название) | **65 символов** — `pashtet na xleb, QUADRO, VOGUE, kulichi, young Dee - SOUTH SYPHER` (2022, сингл) |
| Длина `displayName` в BUSINESS CLASS / SINGLES 2022 | максимальная строка с артистами также может быть длинной (например, `VOGUE & young Dee & QUADRO - Трезвычи 2`, 37); для карточек ориентироваться на 20 символов названия и ~65 символов полной строки |

Эти значения нужны для расчёта единого размера шрифта в новых карточках: минимально надо вмещать 20-символьное название и 65-символьную строку «артист — название» с учётом номеров треков и длительности.

---

## 5. Player — технический аудит

1. **Где аудиоэлемент.** Не в DOM. Один экземпляр `new Audio()` создаётся в `useEffect(..., [])` внутри `PlayerProvider` (`src/context/PlayerContext.jsx`, строки ~130–237) и хранится в `audioRef`. `preload = "auto"`, `preservesPitch = false` (включая webkit/moz). Второй временный `Audio` — probe в `src/hooks/useDurations.js` (только для треков без `duration`).
2. **Кто управляет состоянием.** `PlayerProvider`: `currentIndex`, `isPlaying`, `currentTime`, `duration`, `volume`, `playbackRate`, `expanded`, `error`, `shuffleEnabled`, `repeatOne`, `repeatMode`, `activeQueueId`; слушатели `timeupdate`, `durationchange`, `loadedmetadata`, `loadeddata`, `play`, `pause`, `ended`, `error`. Компоненты читают всё через `usePlayer()`.
3. **Запуск из карточек релизов.** `CascadeYear.Row` → `onClick` → `play.toggle(id, track)` → `YearPage.onPlay(track)` → `playTrack(track.id)` → `playAt(index, catalogQueue, "catalog")`. Для `playAt`-перехода ставится `audio.src = encodeMediaPath(src)`; при повторном клике по текущему треку — play/pause. В `playAt` есть ожидание `loadeddata` с таймаутом 15 с и отмена предыдущего ожидания через `cancelPendingPlayRef`.
4. **Переключение треков.** `next`, `prev`, `toggle` в контексте; авто‑переход по `ended` (`advancePlaybackRef.current()` = `next`); `repeatOne` перезапускает текущий с 0. Очередь — `catalogQueue` (годы→альбомы→синглы) или временная `bestQueueRef` для навигатора.
5. **Защита от нескольких сессий.** Единственный `Audio` создаётся один раз на провайдер; `playAt` не пересоздаёт элемент (только меняет `src`/`currentTime`), отменяет отложенный `play()` предыдущего трека; `playIntentRef` не даёт автозапускам отменить паузу пользователя; StrictMode-двойной mount корректно чистится в cleanup (снимает `src`, вызывает `load()`, снимает слушатели).
6. **Связь с Lyrics.** `Player.jsx` при `isLyricsOpen` грузит `.lrc` → `.txt` с учётом `lyrics-index.json` (`textPath` первым), парсит через `parseLyricsLines`, считает `activeLyricsIndex` по `currentTime`, управляет скроллом/подсветкой/кликом-перемоткой; `MobilePlayer` получает те же `lyrics`, `lyricsScrollRef`, колбэки. Перезагрузка текста идёт в `useEffect` по `[currentTrack.id, currentTrack.src, isLyricsOpen]` с `AbortController`.
7. **Пользовательские настройки.** В `localStorage` хранится только громкость (`vogue-player-volume`). Скорость, shuffle, repeat, текущий трек, expanded и открытость lyrics не сохраняются между перезагрузками страницы. В рамках SPA-переходов всё живо, потому что провайдер не размонтируется.
8. **Переходы между страницами.** Роутинг — hash, полной перезагрузки нет; `PlayerProvider` обёрнут вокруг всего приложения (`App.jsx`), `Player` и `Audio` не размонтируются; музыка продолжает играть при переходе home ↔ year. При ручной перезагрузке/открытии новой вкладки состояние теряется.
9. **Обработчики событий.** На `Audio`: `timeupdate`, `durationchange`, `loadedmetadata`, `play`, `pause`, `ended`, `error`, `loadeddata` (ожидание запуска), `loadedmetadata` (для seek из поиска). В UI: клики/pointer/touch для карусели и artwork-tilt, `keydown` Escape, `pointermove` для автопоказа бара, `wheel`/touch для lyrics, `ResizeObserver` для рамки обложки lyrics, `matchMedia` для mobile/desktop, `visibilitychange`/`blur` в анимациях.
10. **Зависимости от DOM и разметки.**
    - `VogueNavigator.measureGeometry()` ищет `.site-header`, `.player-bar`, `.mplayer-bar`, `.player-fullscreen`, `.player-lyrics-modal`, `.navigator-curtain`; геометрия панели считается от `crossRef` и `playerTop`.
    - `Player.jsx` измеряет `lyricsArtworkRef.offsetWidth`, `.player-fullscreen-app`, `offsetTop/offsetHeight` строк lyrics; определяет доминантный цвет через `<canvas>` из `<img>`.
    - `CascadeYear.tsx` жёстко завязан на `.vc-album`, `.vc-singles-wrap`, `.vc-cascade`, `.vc-cascade-img`, `.vc-cascade-item`, `.vc-row`, `.vc-album-meta`, `.vc-h`, `.vc-album-index`, `.vc-page-pad-x/top`, классы конкретных альбомов (`vc-album--business-class`, `--worst-day`, `--zlo`, `--traumatized-2026` и т.д.).
    - `Player` переключает desktop/mobile по JS-брейкпоинту `1199px`, CSS использует те же `1199/1200px`.
    - Tooltip-подсказки — псевдоэлемент `::after` на `button[data-tooltip]` в `.player-bar`; hit-area в `@media (min-width:1200px)` использует тот же `::after` для `.player-speed-button`, `.player-bar-play` (исправлено `top/width/height: auto` в коммите `8a33e4e`).
11. **Что сохранить при переносе в новую нижнюю панель с выдвижным интерфейсом.** Не менять `PlayerContext` и его API; оставить единый `<audio>` в провайдере; сохранить `playTrack/playFromQueue/playTrackAt/toggle/next/prev/seek/setVolume/setPlaybackRate`, обработку ошибок/autoplay, ожидание `loadeddata`, `preservesPitch = false`, загрузку lyrics и её синхронизацию. Новый UI должен получать данные только через `usePlayer()`, не создавать свой `Audio`, не дублировать очередь. При переносе убрать зависимость от `.player-bar`/`.site-header` селекторов: передавать геометрию через пропсы или измерять собственные refs. Не переписывать плеер без технической необходимости.

---

## 6. Визуальные ресурсы

Проверены `public/covers`, `public/decorative`, `public/references`, обложки в `public/music/**`. Видео и изображения измерены `ffprobe`; размеры — из файловой системы.

### 6.1. `public/covers` — изображения

| Файл | Формат | Разрешение | Соотношение | Размер, Б | Назначение |
|---|---|---|---|---|---|
| `av1.avif` | AVIF | 1024×1024 | 1:1 | 18 846 | fallback-обложка (`catalog.covers.artwork` = `/covers/av1.webp`; avif — соседний формат) |
| `av1.webp` | WebP | 1024×1024 | 1:1 | 47 178 | основная обложка-заглушка: синглы, плейсхолдер artwork |
| `av1.png` | PNG | 4096×4096 | 1:1 | 17 819 636 | исходник/крупный PNG; в коде не используется |
| `av2-1280.avif` / `.webp` | AVIF/WebP | 1280×614 | 2.08:1 | 51 567 / 119 620 | HOME hero (desktop/landscape), `srcset` |
| `av2-1920.avif` / `.webp` | AVIF/WebP | 1920×920 | 2.09:1 | 100 137 / 237 984 | HOME hero |
| `av2-2560.avif` / `.webp` | AVIF/WebP | 2560×1226 | 2.09:1 | 152 738 / 371 408 | HOME hero |
| `av2-3840.avif` / `.webp` | AVIF/WebP | 3840×1840 | 2.09:1 | 252 620 / 641 722 | HOME hero (максимальный `srcset`) |
| `av2.png` | PNG RGBA | 5060×2424 | 2.09:1 | 17 417 265 | исходник hero; в коде не используется |
| `av2-fallback.jpg` | JPEG | 1920×920 | 2.09:1 | 317 017 | fallback для HOME hero при ошибке/зависании |
| `av3_mobile-640.avif` / `.webp` | AVIF/WebP | 640×854 | 3:4 | 39 796 / 69 668 | мобильный hero `srcset` |
| `av3_mobile-900.avif` / `.webp` | AVIF/WebP | 900×1200 | 3:4 | 62 402 / 112 058 | мобильный hero |
| `av3_mobile-1200.avif` / `.webp` | AVIF/WebP | 1200×1600 | 3:4 | 91 113 / 168 284 | мобильный hero (максимум) |
| `av3_mobile.jpg` | JPEG | 1200×1600 | 3:4 | 354 430 | мобильный fallback |
| `mobile_4_1.webp` | WebP | 3198×798 | ~4.01:1 | 110 646 | HOME для мобильного landscape (`max-height: 500px`) |
| `mobile_4_5.webp` | WebP | 2046×2558 | ~4:5 | 271 508 | HOME для портрета обычных телефонов |
| `mobile_9_16.webp` | WebP | 1440×2556 | ~9:16 | 182 790 | HOME для высоких портретных экранов (`max-aspect-ratio: 5/8`) |

### 6.2. Прочие изображения и ресурсы

| Файл | Формат | Разрешение | Соотношение | Размер, Б | Назначение |
|---|---|---|---|---|---|
| `public/decorative/cross.png` | PNG RGBA | 435×705 | ~1:1.62 | 351 269 | Фирменный неоновый крест VOGUE; используется в `NeonCross.jsx` (кнопка навигатора), `DecodingTeaser.jsx` (обложки/строки 2027), в CSS `mask: url("/decorative/cross.png")` для неоновых слоёв |
| `public/references/1.jpg` | JPEG | 1080×1080 | 1:1 | 84 962 | Референс; в коде не используется |
| `public/references/2.png` | PNG RGBA | 435×705 | ~1:1.62 | 260 569 | Референс; по размерам совпадает с `cross.png`, но md5 другой (`6b165a…` против `0c748b…`); в коде не используется |
| `public/music/2022/albums/BUSINESS CLASS/BUSINESS_CLASS.jpeg` | JPEG | 1024×1024 | 1:1 | 671 683 | Обложка BUSINESS CLASS |
| `public/music/2022/albums/From Ghetto to Ghetto/from ghetto to ghetto.webp` | WebP | 1024×1024 | 1:1 | 115 662 | Обложка From Ghetto to Ghetto |
| `public/music/2022/albums/SEASON 1 ALREADY GOAT/season 1 already goat.jpeg` | JPEG | 1024×1024 | 1:1 | 771 003 | Обложка SEASON 1: ALREADY GOAT |
| `public/music/2022/albums/The Worst Day/the worst day.jpeg` | JPEG | 1024×1024 | 1:1 | 877 395 | Обложка The Worst Day |
| `public/music/2023/albums/VOGUE WORLD/vogue world.png` | PNG RGBA | 1024×1024 | 1:1 | 1 480 001 | Обложка VOGUE WORLD |
| `public/music/2023/albums/ZLO/zlo.jpeg` | JPEG | 1024×1024 | 1:1 | 687 108 | Обложка ZLO |
| `public/music/2026/albums/TRAUMATIZED/traumatized.jpeg` | JPEG | 512×512 | 1:1 | 155 644 | Обложка TRAUMATIZED |
| `public/music/2024/singles/Gemini_Generated_Image.jpeg` | JPEG | 864×1147 | ~3:4 | 591 975 | Не используется в каталоге/коде |

- **Логотипы/логотипы:** отдельного логотипа-файла нет. Текстовый бренд `VOGUE` — в `Header.jsx` (`.site-brand`), фирменный символ — крест `public/decorative/cross.png` и SVG-крест в `DrawCrossSplash.jsx`.
- **SVG:** отдельных SVG-файлов в `public` нет. SVG инлайн в React: иконки плеера (`Player.jsx`, `MobilePlayer.jsx`), `TelegramIcon.jsx`, шевроны/иконки поиска в `VogueNavigator.jsx`, крест `DrawCrossSplash.jsx` (viewBox `0 0 39 67`).
- **Шрифты:** локальных файлов (`.woff/.woff2/.ttf/.otf`) не обнаружено. Подключение — Google Fonts в `index.html`.
- **Видео:** 5 MP4 в `public/covers` (см. раздел 6.3).
- **Прочее:** в `public/music` находятся 11 DOCX (тексты/исходники), которые попадают в `dist` и публично доступны; 2 JSON-индекса; 7 LRC; 93 TXT.
- Размеры каталогов: `public/music` ≈ 502 МБ, `public/covers` ≈ 127 МБ, `dist` после сборки ≈ 540 МБ.

### 6.3. Пять видео

Общие свойства: MP4 (`mov,mp4,m4a,3gp,3g2,mj2`), H.264 High, `yuv420p`, **аудиодорожка отсутствует во всех пяти файлах** (ffprobe показывает только поток `video`), все пять сейчас не отслеживаются Git.

| Файл (полный путь) | Страница/назначение по заданию | Формат | Разрешение | Соотношение | Длительность | FPS | Битрейт видео | Размер, Б | Аудио |
|---|---|---|---|---|---|---|---|---|---|
| `public/covers/main_music.mp4` | HOME / MUSIC, горизонтальный блок 16:9 | H.264 High, yuv420p | 3840×2160 | 16:9 | 14.765 с | 60000/1001 ≈ 59.94 | ~14.86 Мбит/с | 27 433 029 (≈27.4 МБ) | нет |
| `public/covers/main_merch.mp4` | HOME / MERCH, вертикальный блок 9:16 | H.264 High, yuv420p | 2160×3840 | 9:16 | 4.404 с | 30000/1001 ≈ 29.97 | ~13.37 Мбит/с | 7 362 581 (≈7.4 МБ) | нет |
| `public/covers/main_tour.mp4` | HOME / TOUR, вертикальный блок 9:16 | H.264 High, yuv420p | 1080×1920 | 9:16 | 14.948 с | 30000/1001 ≈ 29.97 | ~4.18 Мбит/с | 7 819 092 (≈7.8 МБ) | нет |
| `public/covers/merch.mp4` | MERCH, полноэкранный фон 16:9 | H.264 High, yuv420p | 3840×2160 | 16:9 | 6.381 с | 24000/1001 ≈ 23.976 | ~19.14 Мбит/с | 15 271 088 (≈15.3 МБ) | нет |
| `public/covers/tour.mp4` | TOUR, полноэкранный фон 16:9 (по заданию) | H.264 High, yuv420p | 2160×3840 | **9:16 (портрет)** | 14.1 с | 30/1 | ~20.20 Мбит/с | 35 602 568 (≈35.6 МБ) | нет |

Важное расхождение: ожидаемый `tour.mp4` («полноэкранное фоновое видео 16:9») фактически вертикальный 9:16 2160×3840. Для 16:9-фона его нужно либо переэкспортировать/обрезать, либо строить TOUR под вертикальный фон (например, с размытым фоном и центральной колонкой). Суммарный вес пяти видео ≈ 93.5 МБ; для HOME три видео весят ≈ 42.6 МБ (`main_music` — 4K/60fps). Файлы не изменялись.

### 6.4. Фирменный крест VOGUE

- Хранение: `public/decorative/cross.png` (435×705, PNG RGBA, 351 269 Б). Дубликат-референс с теми же размерами — `public/references/2.png`, но не идентичен по содержимому.
- Использование сейчас:
  1. `src/components/NeonCross.jsx` — `<img src="/decorative/cross.png">` внутри кнопки `.site-nav-cross` (открывает `VogueNavigator`).
  2. `src/components/DecodingTeaser.jsx` — тот же файл на трёх обложках-заглушках и в миниатюрах строк 2027.
  3. `src/styles/index.css` — `mask: url("/decorative/cross.png")` для псевдоэлементов `.site-nav-cross-neon::before/::after` (неон/блики); `filter` меняет яркость/насыщенность/оттенок.
  4. `src/components/DrawCrossSplash.jsx` — отдельный векторный крест (SVG-прямоугольники 39×67) для стартового сплэша; в `DrawCrossSplash` PNG не используется.
  5. `src/styles/decoding.css` — стили `.dcd-cross img` для креста в тизере.

---

## 7. Стили и визуальная архитектура

### 7.1. Файлы и общая организация

- `src/styles/index.css` (6970 строк) — основной монолитный файл: токены, сброс, header, navigator, home, годовые страницы (общие части), плеер desktop/mobile, lyrics-модалка, intro/splash, tooltip, адаптивные оверрайды.
- `src/components/cascade.css` (1496 строк) — стили годовых страниц (`vc-*`), подключается из `YearPage.jsx`.
- `src/components/decoding.css` (832 строки) — стили 2027, подключается из `DecodingTeaser.jsx`.
- Глобальный импорт `index.css` — в `src/main.jsx`.
- CSS-модулей, препроцессоров, Tailwind и CSS-in-JS нет. Дизайн-системы как набора компонентов нет — только CSS-переменные и классы.

### 7.2. CSS-переменные и палитра (`:root` в начале `index.css`)

| Переменная | Значение | Назначение |
|---|---|---|
| `--bg` | `#000` | фон |
| `--bg-raised` | `#101010` | приподнятый фон |
| `--ink` | `#f5f5f2` | базовый текст |
| `--text` | `#e4e4e0` | текст |
| `--muted` | `#a8a8a8` | вторичный текст |
| `--line` / `--line-soft` | `#2a2a2a` / `#3a3a3a` | линии |
| `--panel` | `#d9d9d9` | панель |
| `--text-primary` | `#E8DCC8` | основной акцентный текст (кремовый) |
| `--text-secondary` | `#8A7276` | вторичный текст |
| `--text-muted` | `#7D6A6D` | третичный текст |
| `--accent` | `#C8303F` | красный акцент |
| `--player-bg` | `#0E0A0B` | фон плеера |
| `--track-empty` | `#2B2224` | пустая шкала |
| `--display` | `"Unbounded", "Arial Black", Arial, sans-serif` | дисплейный шрифт |
| `--text-font` | `"Onest", "Helvetica Neue", Helvetica, Arial, sans-serif` | основной шрифт |
| `--mono` | `"IBM Plex Mono", ui-monospace, …` | моноширинный |
| `--u1` | `100vw` (на ≥1200px — масштаб от ширины окна) | база пропорциональной шкалы |
| `--player-h` | `96px` (≤1180 — `132px`; ≤560 — `112px`) | высота плеера/резерв |
| `--pad-x`, `--pad-top`, `--pad-bottom`, `--header-h`, `--header-pad` и др. | разные | отступы/размеры |
| `--fs-*`, `--gap-*`, `--cascade-max`, `--cross-w`, `--player-center-w`, `--player-seek-w` | формулы от `--u1` | типографика/ритм 2K |

В `cascade.css` дополнительно: `--vc-bg: #141414`, `--vc-border: #2C1519`, `--vc-active: #B2182D`, `--vc-row-active: rgba(255,255,255,.08)`, `--vc-row-selected: #66242a`, `--card-wine-bg: #170508`, `--card-fade-end: #0c0405`, `--vc-row-bleed`, `--vc-row-radius` и др.

### 7.3. Шрифты и типографическая шкала

- Пять семейств из Google Fonts: **Unbounded** (заголовки/бренд/треки), **Onest** (основной текст), **Manrope** (строки треков/артисты в cascade), **IBM Plex Mono** (мета/индексы/длительности/время), **UnifrakturMaguntia** (логотип/скрабл `Traumatized`).
- Базовый размер `body` — `15px`, `line-height: 1.6`.
- Desktop ≥1200: `html { font-size: calc(var(--u1) * 0.00625) }`; `--fs-heading: 0.036 * u1`, `--fs-album-title: 0.021875 * u1`, `--fs-track-title: 0.005078125 * u1 + 2px`, `--fs-idx: 0.00546875 * u1`, `--fs-artist/duration/kicker` и т.д. Пропорциональный масштаб от 2560-референса (`K = viewport / 2560`).
- Mobile/tablet: `clamp(...)` и фиксированные `rem/px`, отдельные правила.
- В `index.css` есть отдельные `min-font-size` оверрайды в `@media (min-width:1200px)` (например, `.vc-title` не меньше 12px, `.player-time` не меньше 11px).

### 7.4. Отступы, слои, z-index

- Ритм задан `--gap-xl/lg/2lg/md/sm` от `--u1`; боковые поля страниц — `15px` (острова) и `--vc-page-pad-x`; радиусы островов 16px; разделители годовых островов — 15px чёрные.
- Найденные z-index в `index.css`: `.site-header` — 20; `.navigator-backdrop` — 19; `.navigator-panel` — 44, `.navigator-fab` — 45; `.player-bar` — 30; `.player-bar.is-fullscreen/.is-overlay` — 60; `.player-fullscreen` — 50; `.player-lyrics-modal` — 70; tooltip `.player-bar button[data-tooltip]::after` — 70; `.dcd-toast` — 80; `.intro-curtains` — 100; `.draw-cross-splash` — 10000; локальные `z-index: 1..8` внутри компонентов.
- Позиционирование: `.player-bar` и `.mplayer-bar` — `position: fixed; bottom: 0` (внутри `app-shell` — с отступами 15px на страницах), `.site-header` — `position: sticky; top: 0`, `.player-fullscreen`/`.player-lyrics-modal`/`.draw-cross-splash` — `position: fixed; inset: 0`, `.navigator-panel` — фиксированная панель от геометрии креста.

### 7.5. Breakpoints и адаптивность

Всего 45 `@media` в `index.css`. Ключевые границы:

| Диапазон | Что происходит |
|---|---|
| `≥1200px` | «desktop»: пропорциональная система `--u1 = 100vw` (референс 2560×1440), линейное масштабирование всего: типографика, header, крест, каскад, плеер; дополнительные `@media (min-width:1200px)` в конце файла переопределяют почти всё |
| `≤1199px` | «mobile/tablet»: `Player` переключается на `MobilePlayer` (`useIsMobilePlayer`), отдельные стили header/home/плеера/навигатора; скролл годовых страниц идёт в `main` |
| `≤1180px` | `--player-h: 132px`; сетка `.player-bar` в две строки |
| `1101/1100px`, `≤900px`, `≤843px`, `≤760px`, `621–1199px`, `≤600px`, `≤560px`, `≤490px`, `≤480px`, `≤430px`, `≤360px`, `≤768px`, `≤900px` | точечные правки header, навигатора, каскада, строк треков, мобильного плеера, lyrics; в `cascade.css` — переход каскада в одну колонку на `≤900px`, отдельные раскладки на `600–900px`, `≤490px` (остаётся только главная обложка), `≤480px` |
| `(pointer: coarse)`, `(hover: none)`, `(hover: hover)` | тач-таргеты (подсказки через `::before`), отключение hover-эффектов, замена hover |
| `(prefers-reduced-motion: reduce)` | отключение/упрощение интро, креста, каскада, floating, анимаций 2027 и плеера (в разных местах файлов) |
| `(orientation: landscape) and (max-height: 500px) and (max-width: 1199px)` | HOME-обложка `mobile_4_1.webp` |

### 7.6. Анимации и hover-эффекты

- Intro «Кино»: `intro-curtains` (100), `intro-curtain-top/bottom`, `intro-photo-full/light`, `intro-fade`; `DrawCrossSplash` (`draw-cross-vertical/horizontal/fade`).
- Каскад: `vc-cover-clip`, `vc-cover-spread`, `vc-shadow-a`, `vc-gloss-in`, `vc-meta-opacity`, `vc-meta-spacing`, `vc-letter-in`, `vc-row-opacity`, `vc-row-transform`, `vc-row-line`, `vc-rise`, `vc-eq`; hover-раскрытие через `:has(.vc-cascade-img:hover)` и `translate3d`; плавное «парение» `vc-float/-mid/-back` на ≥1200px; hover-lock через JS-класс.
- Navigator: `navigator-curtain-open/close` (clip-path от координат креста), `navigator-backdrop-in/out`, `navigator-item-in/out`, `navigator-message-in`.
- Плеер: `mplayer-backdrop-in`, `player-lyrics-backdrop-in/out`, `player-lyrics-panel-in/out`, переходы `opacity/transform`, `requestAnimationFrame`-tilt обложки, canvas-доминантный цвет.
- 2027: `dcd-scan/shift/flicker/band/roll/stamp-drop/jolt/char-in`, `dcd-toast-in`.
- Hover: подсветка строк `.vc-row:hover`, play-кнопка поверх номера/обложки, hover креста (brightness/filter/scale 1.01), hover навигатора, hover плеера, tooltips.
- Все движения уважают `prefers-reduced-motion` хотя бы частично; media-запросы разбросаны по файлам.

### 7.7. Жёсткие привязки к текущей структуре (риск конфликта с новым дизайном)

- `.app-shell:not(.page-home)` / `.app-shell.page-home` задают grid/flex и резервы под `--header-h` и `--player-h`; `Header.jsx` JS-ом пишет `--header-h` в `documentElement` при `<1200px`.
- `VogueNavigator.jsx` ищет `.site-header`, `.player-bar`, `.mplayer-bar`, `.player-fullscreen`, `.player-lyrics-modal`, `.navigator-curtain`; переименование/удаление этих классов сломает позиционирование панели и клик-закрытие.
- `Player.jsx`/CSS привязаны к `.player-bar`, `.mplayer-bar`, `.player-fullscreen`, `.player-lyrics-modal`, `[data-tooltip]`, `::after` (hit-area на ≥1200px), `--player-h`.
- `CascadeYear.tsx` измеряет `.vc-*` по именам конкретных альбомов и переписывает inline-стили (`paddingBottom`, `marginBottom`, `--vc-index-*`); новая разметка карточек потребует переписать эту логику или вынести её в CSS.
- `Base CSS` для старых/мёртвых компонентов `.album-block`, `.tracklist`, `.track-row`, `.album-cover` остался в `index.css` и может конфликтовать с новыми классами, если имена совпадут.
- `Home.jsx`/`index.html` завязаны на конкретные файлы `av2-*`, `av3_mobile-*`, `mobile_4_1/4_5/9_16` и media-запросы.
- `VogueNavigator.jsx` перехватывает все клики вне панели, кроме перечисленных классов — новая нижняя панель/модалки должны быть добавлены в исключения или переведены на нормальный focus-trap/backdrop.

---

## 8. Существующие функции

| Функция | Где реализована | Как работает | Зависимость от текущей визуальной структуры | Можно ли сохранить без изменений |
|---|---|---|---|---|
| **Curtain Reveal** (годовые страницы) | `src/components/CascadeYear.tsx` (эффекты `useLayoutEffect`/`useEffect`), `cascade.css` | При попадании блока `.vc-album`/`.vc-singles-wrap` во вьюпорт (IntersectionObserver threshold 0.28 desktop; на `<1200` — scroll listener по `main`) ждёт загрузки/декодирования `.vc-cascade-img`, измеряет `--vc-sx/sy`, добавляет `.is-revealed`; CSS проигрывает clip/spread/letter/row-анимации; блокирует hover до конца анимации | Сильная: классы `.vc-*`, DOM-белый список альбомов, inline padding | Нет, только логику-идею и CSS-ключи можно перенести |
| **Homepage intro / «Кино»** | `src/App.jsx` (introMode/Phase, таймеры, curtains), `Home.jsx` (onPhotoReady/decode), `DrawCrossSplash.jsx`, `index.css` (.intro-*) | Первый заход на HOME: чёрный splash с рисующимся крестом → ждёт фото/шрифты → шторки + zoom фото 2200 мс; возврат на HOME — light-интро 1200 мс; reduced motion — без анимации; модульный флаг `hasNavigatedAway` | Да: завязано на `.app-shell`, `.home-full-photo`, `.site-header`, `.player-bar`, `.intro-*` | Нет без адаптации; можно заменить новым PageTransition и сохранить reduced-motion |
| **Traumatized scramble** | `src/components/TraumatizedScramble.jsx`, `Home.jsx`, `index.css` (.trauma-*) | Побуквенный скрамбл `Traumatized` (APE/FIX/RANDOM тайминги), повтор каждые 5 с после завершения, hover-режим, измерение букв через canvas, reduced-motion, visibilitychange | Средняя: завязан на шрифт UnifrakturMaguntia и `.home-picture` (ResizeObserver), класс `trauma-scramble--hidden` | Да, компонент самодостаточен — можно переиспользовать в новом HOME |
| **Traumatized scramble: повтор 5 с** | там же (`repeatTimerRef`, 5000 мс) | После завершения initial-скрамбла запускает новый через 5 с, кроме reduced-motion/hidden | — | Да |
| **VOGUE NAVIGATOR** | `src/components/VogueNavigator.jsx`, `NeonCross.jsx`, `index.css` (`.navigator-*`) | Открывается по кресту в header; панель позиционируется от координат креста и низа плеера; секции «Биография VOGUE», «Лучшие треки», «Поиск по тексту»; curtain clip-path; Escape/клик вне закрывает; при открытии блокирует указатель на `main` | Очень сильная: ищет `.site-header`, `.player-bar`, `.mplayer-bar`, `.player-fullscreen`, `.player-lyrics-modal`, `.navigator-curtain`; измеряет DOM | Нет без переработки геометрии/селекторов; данные и логика поиска переносимы |
| **Годовые страницы** | `YearPage.jsx`, `CascadeYear.tsx`, `useHashRoute.js`, `useSmoothWheelScroll.js`, `cascade.css` | `#/2021`…`#/2026`; `CascadeYear` с каскадом из 3 обложек, списком альбомов и двумя столбцами синглов; инерция колеса; сброс скролла | Сильная (`.vc-*`, `.year-page`, `main`) | Данные/очередь — да; UI — переписать |
| **Система Singles** | `discography.json` → `YearPage.buildYearEntry` → `CascadeYear` (`.vc-singles-wrap`) | Синглы года — плоский список; делится на 2 колонки `Math.ceil(n/2)`; обложка-заглушка `/covers/av1.webp`; номер сквозной; на 2026 есть `divider` | Сильная | Данные — да; UI — да |
| **Lyrics (LRC/TXT, синхронизация)** | `Player.jsx`, `MobilePlayer.jsx`, `utils/lyricsSearch.js`, `/music/lyrics-index.json` | Загрузка по `currentTrack.src`, LRC приоритетнее TXT, парсинг таймкодов, активная строка, автопрокрутка, ручной скролл с возвратом 3 с, клик по строке — seek, мобильный лист lyrics | Средняя (refs/offsetTop, классы `.player-lyrics-modal`, `.mplayer-stage-lyrics`) | Логику — да (вынести в хук/компонент); разметку — переписать |
| **Hover-подсказки** | `Player.jsx` (`data-tooltip`), `index.css` (`.player-bar button[data-tooltip]::after`, hit-area на ≥1200, мобильные `::before`) | Tooltip над кнопкой; на desktop область нажатия расширена псевдоэлементом `::after`, из-за чего и возник конфликт (исправлен `8a33e4e`); на coarse — `::before` | Сильная (селектор `.player-bar`) | Переделать на отдельный элемент/портал; текущие style-правила локальны |
| **Player desktop** | `Player.jsx` + `PlayerContext.jsx` + `index.css` | Нижний фиксированный бар: обложка/название, shuffle, prev, play/pause, next, repeat-one, скорость [1, 1.2, 1.4], seek с tooltip времени, lyrics, громкость с mute; полноэкранный режим с tilt обложки и доминантным цветом | Средняя/сильная (`.player-*`) | Логика — да; UI — новый компонент |
| **Player mobile** | `MobilePlayer.jsx` + `PlayerContext.jsx` + `index.css` | Мини-бар с прогресс-кольцом; полноэкранный sheet: свайп вниз для закрытия, обложка с touch-tilt, lyrics вместо обложки, seek, prev/play/next, shuffle, lyrics, скорость, repeat cycle (`off/all/one`) | Средняя/сильная (`.mplayer-*`) | Логика — да; UI — новый |
| **Сохранение настроек** | `PlayerContext.jsx` (`vogue-player-volume`) | Только громкость в localStorage; остальное — в памяти SPA | Нет | Да, можно расширить |
| **Анимации** | `App.jsx`, `Home.jsx`, `TraumatizedScramble.jsx`, `CascadeYear.tsx`, `DecodingTeaser.jsx`, `VogueNavigator.jsx`, `Player.jsx`, `MobilePlayer.jsx`, CSS | CSS keyframes + RAF + observers; reduced-motion | Разная | Частично; новые компоненты должны сами уважать reduced-motion |
| **2027 ERROR teaser** | `DecodingTeaser.jsx`, `decoding.css`, `utils/scramble.js`, `/decorative/cross.png` | `#/2027`: скрамбл `GET A FUCK OUT`, 10 строк с прогрессом/`ACCESS DENIED`, hover-глитч, клик-тост с фразами, `FORBIDDEN` stamp, шум | Средняя (`.vc-*`, `decoding.css`) | Можно сохранить как отдельную страницу/пасхалку |
| **Стартовый DrawCrossSplash** | `DrawCrossSplash.jsx`, `index.css` | SVG-крест рисуется и исчезает до интро | Средняя | Да |
| **Поиск по текстам** | `VogueNavigator.jsx`, `utils/lyricsSearch.js`, `/music/lyrics-index.json` | Поиск фразы (мин. 2 символа), границы слов, ё=е, сниппет с подсветкой, клик запускает трек с таймкода (`playTrackAt`) | Средняя | Логику — да; UI — да |
| **Лучшие треки (чарт)** | `VogueNavigator.jsx`, `/music/best-index.json`, `PlayerContext.playFromQueue` | 11 треков из `public/music/best/`, подстановка метаданных из каталога, запуск очередью `best` | Низкая/средняя | Да |
| **Плавный скролл колесом** | `src/hooks/useSmoothWheelScroll.js` | Инерция на `main` только для `route.type === "year"`; тачпад/тач нативно | Средняя (`main` как скролл-контейнер) | Да, хук переиспользуем |
| **Прокрутка годов (year-roll)** | `Header.jsx`, `index.css` | Анимация смены года в header (вертикальная лента `.year-roll`) | Средняя | Да |
| **Range для музыки** | `functions/music/[[path]].js`, `public/_routes.json` | Pages Function обрабатывает `GET/HEAD /music/*`: без Range — проксирует ассет (404 вместо SPA-fallback), с Range — 206/416, `Accept-Ranges`, `Content-Range`; защита от path traversal; 405 на прочие методы | Нет | Да (обязательно сохранить для перемотки) |
| **Каскад обложек: hover и float** | `CascadeYear.tsx` (hover-locked), `cascade.css` | Hover по картинке раскрывает три обложки; после reveal ждёт ухода курсора, затем разблокирует; лёгкое парение на ≥1200 (reduced-motion — off) | Сильная | Только как часть новой карточной системы |
| **Доминантный цвет обложки** | `Player.jsx` (`getDominantColor`) | canvas 32×32 → HSL → CSS `--player-dominant-color` для полноэкранного плеера | Низкая/средняя | Да |
| **Tilt обложки** | `Player.jsx`, `MobilePlayer.jsx` | pointer/touch двигают `rotateX/rotateY` в RAF (±12°), возврат к 0 | Средняя | Логику — да |
| **Авто-скрытие бара в fullscreen** | `Player.jsx` (`playerBarVisible`, `revealPlayerBar`, 3 с) | В полноэкранном режиме бар прячется через 3 с бездействия, возвращается по pointermove/focus | Средняя | Да |
| **Mute / громкость с иконками** | `Player.jsx` (`PlayerVolume`, 4 SVG-иконки) | Кнопка mute помнит предыдущую громкость; ползунок 0..1 | Средняя | Да |
| **Скорость воспроизведения** | `Player.jsx` / `MobilePlayer.jsx`, `PlayerContext` | Меню 1x/1.2x/1.4x, закрытие по клику вне, `aria-expanded` | Средняя | Да (логика в контексте) |

---

## 9. Потенциальные технические проблемы редизайна

| # | Риск | Файлы | Вероятность | Последствия | Рекомендация |
|---|---|---|---|---|---|
| 1 | Конфликт старых и новых CSS: монолитный `index.css` на 6970 строк с десятками `@media` и `!important`; новый дизайн поверх него даст каскадные переопределения | `src/styles/index.css`, `cascade.css`, `decoding.css` | Высокая | Непредсказуемые размеры/слои/анимации, регрессии на mobile | Вынести новый дизайн в отдельные CSS-слои/файлы с префиксом, не править старые селекторы; удалить/изолировать мёртвые стили после переноса |
| 2 | Жёсткая связь Player/навигатора с разметкой (поиск `.site-header`, `.player-bar`, `.mplayer-bar`, `--header-h`, `--player-h`) | `VogueNavigator.jsx`, `Header.jsx`, `Player.jsx`, `index.css` | Высокая | Панель навигатора/плеер позиционируются неверно или ломаются при переименовании классов | Передавать геометрию пропсами/refs; в новом layout не зависеть от селекторов старого header/player |
| 3 | Три видео на HOME одновременно | `Home.jsx` (будет `HomeVideoSection`), новые MP4 | Высокая | 42.6 МБ загрузки, декодирование 4K60 `main_music` + двух видео, нагрев/лаг на слабых устройствах; автоплей заблокирован без `muted`/`playsInline` | `muted playsInline loop preload="metadata"`, запуск по IntersectionObserver, остановка вне экрана, постеры, облегчённые версии (1080p/AV1/WebM), не грузить все три сразу |
| 4 | `tour.mp4` не соответствует ТЗ: 2160×3840 (9:16) вместо 16:9; `main_tour` 1080×1920 (9:16 — нормально по ТЗ) | `public/covers/tour.mp4` | Подтверждено | Полноэкранный фон TOUR обрежется/растянется либо потребует другого макета | Переэкспортировать в 16:9 или сверстать TOUR под вертикальный фон (размытый fill + контент поверх) |
| 5 | Видео не в Git (untracked) | `public/covers/*.mp4` | Подтверждено | При создании ветки/деплое с другого клона видео отсутствуют → 404 | Закоммитить пять MP4 (с согласия пользователя) перед стартом |
| 6 | Большой вес публичной папки: `public/music` ≈ 502 МБ, 119 MP3, DOCX и `.mp3.docx` попадают в `dist` (540 МБ) | `public/music/**`, `dist/**` | Средняя | Долгая сборка/деплой, лишние публичные файлы, риск лимитов хостинга | Исключить DOCX из публикации, перенести служебные файлы вне `public`, проверить лимиты Cloudflare Pages; видео сжать |
| 7 | Range Function читает весь MP3 в память на каждый Range-запрос (`arrayBuffer`), затем режет байты | `functions/music/[[path]].js` | Средняя | На каждый seek полный файл до 9.3 МБ читается заново: CPU/память/латентность, возможные лимиты Workers | Приемлемо для текущих размеров, но лучше выдавать `Content-Range` через стрим/R2 или кэш; проверить лимиты CPU; убедиться, что деплой — Pages Functions, а не Workers (там `functions/` не работает) |
| 8 | Генератор каталога не совпадает с текущим JSON | `scripts/generate-catalog.js`, `src/data/discography.json` | Подтверждено | Запуск `npm run generate:catalog` перезапишет `covers.portrait` на `/covers/av1.png` и `artwork` на `/covers/av2.png`, изменив текущее поведение | Не запускать без правки; синхронизировать генератор с ручными правками или зафиксировать ожидаемые значения |
| 9 | Связь текстов с треками хрупкая: ключ по номеру трека + папке, часть треков без текстов (99 записей индекса на 108 треков); 2026 использует суффикс `(Стандарт)` | `scripts/generate-navigator-index.js`, `Player.jsx` | Средняя | У части треков (включая 2025 и синглы 2026) Lyrics покажет «отсутствует» | Добавить тексты для оставшихся треков или явно обрабатывать отсутствие; при новой структуре сохранить индексный механизм |
| 10 | Отсутствуют данные и ассеты MERCH/TOUR | весь проект | Подтверждено | Нельзя реализовать `MerchPage`, `MerchCard`, `TourTable` без новых данных | Создать модели данных (товары, даты тура) и подготовить изображения/3D-ассеты |
| 11 | Нет модели/серии кадров для 360° манекена | `public/**` (поиск `.glb/.gltf/.obj/.fbx/.usdz/.blend` — ничего, кроме MP4) | Подтверждено | Механика 360° нереализуема на текущих ресурсах | Заказать/создать 3D-модель (`glTF`) + Three.js (новая зависимость) либо последовательность 36–72 фото/рендеров + canvas-плеер |
| 12 | Карусель MERCH с drag: нет товаров/карточек; drag на touch конфликтует с вертикальным скроллом | новые компоненты | Средняя | Требуется собственный pointer-обработчик с порогом направления и `setPointerCapture`; без данных нечего показывать | Сначала данные и изображения; затем карусель на pointer events с проверкой направления и `touch-action` |
| 13 | Scroll-переходы между секциями TOUR конфликтуют с текущей инерцией колеса `useSmoothWheelScroll` (только year) и со скроллом внутри `main` | `src/hooks/useSmoothWheelScroll.js`, `src/App.jsx` | Средняя | Двойная инерция/дёрганье, если TOUR получит свой scroll-hook и колесо | Переиспользовать один хук или отключать инерцию на TOUR; scroll snap/IntersectionObserver секций |
| 14 | Сохранение состояния: только громкость в localStorage; скорость/repeat/трек/очередь теряются при перезагрузке; при переходе на полноценные URL вместо hash музыка прервётся | `PlayerContext.jsx`, `useHashRoute.js` | Средняя | Потеря настроек, обрыв воспроизведения при перезагрузке/новом роутере | Сохранить hash-роутинг либо перейти на History API без перезагрузки; при желании расширить localStorage (скорость, repeat) |
| 15 | Внешние Google Fonts: нет локальных шрифтов | `index.html`, CSS | Средняя | Блокировка сети/медленная загрузка → подмена шрифтов, сдвиг layout, «скачки» интро | При редизайне положить шрифты локально (`.woff2`) с `font-display: swap` |
| 16 | Хрупкий tooltip/hit-area: один и тот же `::after` используется и для подсказки, и для области нажатия; z-index tooltip 70 внутри `.player-bar` (stacking context 30) | `index.css` (строки ~2508–2545, ~6790–6824) | Средняя | При новой разметке подсказки снова могут перекрыть кнопку/обрезаться | В новом плеере отдельный элемент tooltip (портал) и хит-зону через padding/вложенный span |
| 17 | Мёртвые компоненты/стили (`AlbumBlock.jsx`, `TrackRow.jsx`, старые `.track-row`/`.album-block`) | `src/components/AlbumBlock.jsx`, `TrackRow.jsx`, `index.css` | Низкая/средняя | Путаница при редизайне, случайное использование несовместимых стилей | Решить отдельно: удалить после переноса или явно игнорировать |
| 18 | Нет ESLint/TS-проверки/тестов | `package.json`, корень проекта | Подтверждено | Ошибки типов/регрессии ловятся только сборкой и вручную | В рамках редизайна добавить хотя бы `npm run build` + ручной чек-лист; при желании ESLint/tsconfig — отдельной задачей |
| 19 | Анимации/эффекты завязаны на DOM-классы и порядок элементов (`CascadeYear` хардкодит имена альбомов для отступов и reveal) | `CascadeYear.tsx`, `cascade.css`, `decoding.css` | Высокая | Любое изменение карточек ломает расчёт padding/hover/reveal | В новом дизайне не переносить эти костыли; сделать сетку/отступы на CSS Grid/Flex и отдельный reveal-хук |
| 20 | Автоплей видео/аудио ограничен браузером, особенно на iOS в режиме энергосбережения | `PlayerContext.jsx`, новые видео | Средняя | Видео не стартует, аудио требует второго клика; уже есть обработка `NotAllowedError` для аудио | Для видео — `muted` + `playsInline`, постер и кнопка play; для аудио — сохранить текущую обработку |
| 21 | Якорные ссылки/глубокие ссылки: `index.html` preload-скрипт показывает фон только для HOME, прод-хостинг должен отдавать `index.html` на любые пути | `index.html`, `public/_routes.json`, хостинг | Низкая | При переходе на path-роуты без настройки rewrite — 404 | Если оставить hash-роуты — проблемы нет; при переходе на path — настроить fallback/`_redirects` |

---

## 10. Предлагаемая архитектура нового сайта

Стек оставить прежним: React 19 + Vite, hash-роутинг без новых зависимостей (пока не доказана необходимость), единый `PlayerProvider`. Маршруты: `#/` (HOME), `#/music` (или сохранить `#/YYYY` для годов), `#/merch`, `#/tour`. Ниже — предлагаемая декомпозиция; названия предварительные.

### 10.1. Общие элементы

| Компонент | Ответственность | Данные | Состояние | Взаимодействие | Переиспользование |
|---|---|---|---|---|---|
| `GlobalNavigation` | Верхняя/боковая глобальная навигация: бренд, разделы HOME/MUSIC/MERCH/TOUR, годы, открытие навигатора; заменяет `Header` + часть `VogueNavigator` | `route`, список разделов/годов, `navigatorOpen` | локальное состояние активного пункта/анимации | с `BrandCross`, `PageTransition`, `useHashRoute` | `Header.jsx` (логика `year-roll`, `navigate`), `YEARS` из `catalog.js` |
| `BrandCross` | Фирменный крест VOGUE: логотип-символ, кнопка открытия навигатора, переиспользование на страницах | `size`, `open`, `onClick` | — | с `GlobalNavigation`, `DecodingTeaser` | `NeonCross.jsx`, `/decorative/cross.png`, SVG из `DrawCrossSplash.jsx`; вынести общий компонент |
| `GlobalPlayer` | Единая нижняя панель + выдвижной интерфейс; рендерит desktop/mobile вариант | всё из `usePlayer()` | локальный UI (drawer open, lyrics open, speed menu, seek hover) | с `PlayerProvider`, `PlayerTrigger`, `usePlayer` | `Player.jsx` (логика lyrics, цвета, tilt), `MobilePlayer.jsx` (sheet/свайп), `PlayerContext.jsx` — без изменений API |
| `PlayerTrigger` | Кнопка/иконка «играть» в карточках/строках, открывает/переключает плеер | `trackId`, `queueId`, опционально `seconds` | — | вызывает `playTrack`/`playTrackAt`/`openExpanded` из `usePlayer` | `CascadeYear.Row` (play-логика), `TrackRow.jsx` |
| `PageTransition` | Переходы между страницами, замена тяжёлого intro «Кино» (если он не нужен в новом дизайне) | `routeKey`, `mode` (full/light/none) | фазы перехода | с `App`/роутером, `prefers-reduced-motion` | идеи `App.jsx` intro-фаз, `DrawCrossSplash`; не тащить модульный `hasNavigatedAway` без пересмотра |

### 10.2. HOME

| Компонент | Ответственность | Данные | Состояние | Взаимодействие | Переиспользование |
|---|---|---|---|---|---|
| `HomePage` | Композиция HOME: три видео-секции (MUSIC 16:9, MERCH 9:16, TOUR 9:16) + при необходимости блок обложки/релиза | видеоконфиг (пути, poster), ссылки на разделы | — | `HomeVideoSection`, `GlobalPlayer`, `PageTransition` | `Home.jsx` (только как источник идей), `TraumatizedScramble.jsx` — при желании оставить |
| `HomeVideoSection` | Секция с видео и заголовком/CTA; управляет воспроизведением по видимости | `src`, `poster`, `aspect`, `title`, `href` | `inView`, `isReady` | `HomeVideoCard`, IntersectionObserver | новый; CSS — новый файл |
| `HomeVideoCard` | `<video muted playsInline loop preload="metadata">` + poster/fallback, клик ведёт на раздел | `src`, `poster`, `ratio` | `playing`, `error` | `HomeVideoSection` | — |

### 10.3. MUSIC

| Компонент | Ответственность | Данные | Состояние | Взаимодействие | Переиспользование |
|---|---|---|---|---|---|
| `MusicPage` | Страница MUSIC: интро + дискография по годам | `getCatalog()` / `getYearEntry` | выбранный год/скролл | `MusicIntro`, `Discography`, `TrackList` | `catalog.js`, `YearPage.jsx` (логику сборки `YearEntry`) |
| `MusicIntro` | Вступительный блок/заголовок MUSIC | статический контент/видео | — | — | новый |
| `Discography` | Перебирает годы (2021–2026) и релизы, передаёт данные в сетку | `years[]` | раскрытые годы/релизы | `YearSection`, `ReleaseGrid` | `discography.json`, `YEARS` |
| `YearSection` | Секция года: заголовок, альбомы, синглы | `year, albums, singles` | reveal-состояние | `ReleaseGrid`, `TrackList` | `CascadeYear` (данные/структура), но без DOM-костылей |
| `ReleaseGrid` | Динамическая сетка карточек 9:16 (пока все обложки 1:1 — нужны кропы/`object-fit`) | `releases[]` | — | `ReleaseCard` | — |
| `ReleaseCard` | Карточка релиза: обложка 9:16, название, мета, индикатор активного релиза | `release`, `active` | hover | `ActiveReleaseIndicator`, `PlayerTrigger` | `CascadeYear`/`CascadeCover` идеи, `SafeImage` |
| `TrackList` | Список треков релиза с единым размером шрифта | `tracks[]`, `activeTrackId`, `isPlaying` | — | `TrackRow`, `PlayerTrigger` | `CascadeYear.Row` |
| `TrackRow` | Строка: номер, название, артист, длительность, состояние play/pause, эквалайзер | `track`, `index`, `active`, `playing` | hover | `PlayerTrigger`, `useDuration` | `src/components/TrackRow.jsx` (переписать разметку), `Eq` из `CascadeYear.tsx` |
| `ActiveReleaseIndicator` | Индикатор активного релиза + звуковая волна | `currentTrack` (сравнение по `releaseTitle`/`year`) | анимация волны | `usePlayer`, CSS | `Eq`/`.vc-eq` |

### 10.4. MERCH

| Компонент | Ответственность | Данные | Состояние | Взаимодействие | Переиспользование |
|---|---|---|---|---|---|
| `MerchPage` | Страница MERCH с полноэкранным видео-фоном и каруселью товаров | новый `merch.json` (нет), `merch.mp4` | — | `MerchCarousel`, `MerchCard`, роутер | видео `merch.mp4`; данных/компонентов сейчас нет |
| `MerchCarousel` | Горизонтальная карусель с drag/pointer-свайпом | `products[]` | `index`, `dragOffset`, `dragging` | `MerchCard`, `ProductPage` | новый; pointer events + `setPointerCapture` |
| `MerchCard` | Карточка товара: изображение, название, цена, hover-затемнение/таймер | `product` | hover | `MerchCarousel`, `ProductPage` | новый |
| `ProductPage` | Страница товара: инфо + 360-просмотр | `product` | выбранный размер/ракурс | `ProductViewer360`, `ProductInfo` | новый |
| `ProductViewer360` | Вращение манекена/товара на 360°: последовательность кадров или 3D | кадры/модель (**не обнаружены**) | `angle`, `dragging` | требует новых ассетов; при 3D — новая зависимость (Three.js) | нового ничего нет |
| `ProductInfo` | Название, описание, размеры, цена, кнопки | `product` | — | `ProductPage` | новый |

### 10.5. TOUR

| Компонент | Ответственность | Данные | Состояние | Взаимодействие | Переиспользование |
|---|---|---|---|---|---|
| `TourPage` | Страница TOUR с полноэкранным видео-фоном и списком дат | новый `tour.json` (нет), `tour.mp4` (9:16, см. риск 4) | — | `TourIntro`, `TourDates`, `TourTable` | видео; данных/компонентов нет |
| `TourIntro` | Вступительный блок/заголовок TOUR | статический контент | — | — | новый |
| `TourDates` | Секция дат/городов, при необходимости скролл-переходы | `dates[]` | активная секция | `TourTable`, IntersectionObserver | `useSmoothWheelScroll` (осторожно) |
| `TourTable` | Таблица/список дат: город, площадка, дата, кнопка | `dates[]` | hover | `TourDates` | новый |

### 10.6. Единый глобальный экземпляр плеера

- `PlayerProvider` остаётся на уровне `App` над роутером/страницами; `GlobalPlayer` рендерится один раз вне переключаемых страниц. Никакой компонент страницы не создаёт `Audio`.
- `Audio` живёт в `PlayerContext` (`audioRef`), поэтому переходы HOME↔MUSIC↔MERCH↔TOUR (hash или History API без перезагрузки) не прерывают воспроизведение.
- `usePlayer()` раздаёт данные и команды всем страницам; `PlayerTrigger` вызывает `playTrack`/`playTrackFromQueue`.
- Выдвижной интерфейс — только визуальная оболочка `GlobalPlayer`; его открытие/закрытие можно хранить в `expanded` контекста или в локальном состоянии оболочки.
- При желании расширить `PlayerContext` (персистентность скорости/repeat) — делать это после стабилизации UI, не меняя текущие имена методов.

---

## 11. Проверка реализуемости механик

| # | Механика | Реализуемо на текущем стеке? | Есть ли ресурсы | Нужны дополнительные ресурсы | Ограничения |
|---|---|---|---|---|---|
| 1 | Три независимых видео на HOME | Да | `main_music.mp4` (3840×2160, 16:9, 59.94 fps, 14.765 с, 27.4 МБ), `main_merch.mp4` (2160×3840, 9:16, 29.97 fps, 4.404 с, 7.4 МБ), `main_tour.mp4` (1080×1920, 9:16, 29.97 fps, 14.948 с, 7.8 МБ); аудио нет у всех | Постеры (кадр из видео) и облегчённые версии (1080p/AV1/WebM) для мобильных; `muted playsInline loop` | Три декодера одновременно, 4K60 `main_music`, автоплей только при `muted`; останавливать вне вьюпорта |
| 2 | Полноэкранное видео на MERCH | Да | `merch.mp4` (3840×2160, 16:9, 23.976 fps, 6.381 с, 15.3 МБ, без аудио) | Постер, облегчённая версия; контент/текст поверх | 4K-декадa, вес 15 МБ, контраст текста поверх видео |
| 3 | Полноэкранное видео на TOUR | Да, но с оговоркой | `tour.mp4` (2160×3840, 9:16, 30 fps, 14.1 с, 35.6 МБ, без аудио) — **вертикальное, не 16:9** | Либо переэкспорт в 16:9, либо макет TOUR под вертикаль; постер/облегчённая версия | Несоответствие ТЗ (16:9); 35.6 МБ и 20 Мбит/с — тяжело для фона |
| 4 | Hover с затемнением и таймером 3 с | Да | — (новый UI) | — | Нужно учитывать `(hover: none)` для тача; таймер на `pointerenter/leave`, не путать с hover-locked каскада |
| 5 | Дискография с динамической сеткой 9:16 | Да | 7 обложек 1:1 (1024×1024, TRAUMATIZED 512×512), fallback `av1.webp` 1:1 | Обложки в 9:16 (кроп/новые исходники) или явный `object-fit: cover` с потерей полей; данные уже есть | Все имеющиеся обложки квадратные; «динамическая 9:16» потребует кропа или новых ассетов |
| 6 | Трек-листы с единым размером шрифта | Да | Весь каталог, 108 треков, макс. название 20 символов, `displayName` до 65 | — | Desk-шкала сейчас масштабируется от `--u1`, в `cascade.css` разные размеры для альбомов/синглов; нужен единый токен и проверка переполнения |
| 7 | Активный релиз и звуковая волна | Да | `currentTrack`, `isPlaying` в контексте; CSS-анимация `.vc-eq`/`Eq` уже есть | При желании — реальные пики аудио (не обнаружены) | Простая волна — CSS-бары; настоящая волна требует Web Audio API/`AnalyserNode` и аккуратности с `MediaElementSource` (меняет маршрут звука) |
| 8 | Глобальный выдвижной плеер | Да | Единый `Audio` в `PlayerContext`, логика транспорта/lyrics/скорости | Новый UI-компонент (`GlobalPlayer`), новые CSS | Не ломать API контекста и не создавать второй `Audio`; убрать DOM-зависимости навигатора |
| 9 | Карусель товаров с drag | Да (технически) | **Товаров/изображений/данных не обнаружено** | `merch.json`, изображения товаров, карточки/цены, постеры | Нет данных для наполнения; drag на таче должен различать горизонталь/вертикаль (`touch-action: pan-y`) |
| 10 | Вращение манекена на 360° | **Нет на текущих ресурсах** | 3D-модель (`glb/gltf/obj/fbx/usdz/blend`) — не обнаружена; последовательность кадров товара — не обнаружена | Либо 3D-модель + Three.js (новая зависимость), либо серия из 36–72 кадров (например, 1 кадр на 5–10°) + canvas/смена изображений | Без ассетов механику не сделать; 3D добавит вес и зависимость; серия кадров — вес изображений |
| 11 | Скролл-переход между секциями TOUR | Да | `IntersectionObserver`/`scroll` уже используются; `useSmoothWheelScroll` — пример инерции | Контент/даты TOUR, новые секции и CSS | Не включать инерцию колеса одновременно с новым scroll-хуком; учитывать `main`-контейнер и мобильный скролл |

---

## 12. Сборка и качество проекта

### 12.1. package.json и команды

```json
"scripts": {
  "dev": "vite",
  "predev": "npm run generate:navigator",
  "build": "vite build",
  "prebuild": "npm run generate:navigator",
  "preview": "vite preview",
  "generate:catalog": "node scripts/generate-catalog.js",
  "generate:navigator": "node scripts/generate-navigator-index.js"
}
```

- Запуск: `npm run dev` (`predev` перезаписывает `public/music/lyrics-index.json` и `best-index.json` — результат детерминирован для текущих файлов; проверено, что совпадает с уже лежащими).
- Production build: `npm run build` = `prebuild` (генерация индексов) + `vite build`. В `vite.config.js`: только `@vitejs/plugin-react`, `server.host = "0.0.0.0"`, `allowedHosts: ["recess-frostlike-kettle.ngrok-free.dev"]`. 
- Preview: `npm run preview` (`vite preview`).
- `generate:catalog` запускает `scripts/generate-catalog.js`; требует `ffprobe` в PATH и перезаписывает `src/data/discography.json` (см. риск 8 — текущий JSON не совпадает с выводом скрипта).
- `vite.config.ts`, `tsconfig*.json`, `.eslintrc*`, `eslint.config.*`, тестовые файлы/фреймворки, CI-конфиги — **не обнаружены**. Проверок типов, линта и автотестов нет.
- В `scripts/` лежит большое количество диагностических `.mjs/.js`-скриптов для CDP/браузера (`eval_*`, `diag_*`, `header_sweep*`, `test_*` и т.п.); они не подключены к npm-скриптам. `scripts/audit-music.mjs`, `check-urls.mjs`, `compare-dist.mjs` также не входят в сборку.

### 12.2. Результат production build

Команда: `npm run build` (выполнена 2026-12-29; до и после сверены sha256 `public/music/lyrics-index.json` и `public/music/best-index.json` — **без изменений**; `git status` после сборки содержит только прежние 5 untracked MP4; переписан только `dist/`, который в `.gitignore`):

```
> vogue-site@1.0.0 prebuild
> npm run generate:navigator
Lyrics indexed: 99
Best tracks indexed: 11

> vite v7.3.7 building client environment for production...
✓ 53 modules transformed.
dist/index.html                   2.61 kB │ gzip:   1.04 kB
dist/assets/index-cOJOS9uO.css  152.08 kB │ gzip:  26.66 kB
dist/assets/index-B36AExwx.js   371.04 kB │ gzip: 106.86 kB
✓ built in 2.82–3.03s
BUILD_EXIT=0
```

(В выводе сборки `✓ built in 3.03s`; CSS/JS-имена хешей после сборки: `index-cOJOS9uO.css`, `index-B36AExwx.js`.) Сборка успешна, ошибок/предупреждений Vite не вывела. `dist` в целом ≈ 540 МБ из-за копирования `public/music` и `public/covers`.

### 12.3. Доступные и отсутствующие проверки

- Доступно: `npm run build` (синтаксис/резолв модулей/production-бандл) и ручной запуск dev-сервера.
- Отсутствуют: линтер, typecheck, unit/e2e-тесты, проверка ссылок/битых ассетов в CI, проверка размера бандла/ассетов.

---

## 13. Список дополнительных ресурсов, которые понадобятся

1. **5 MP4 в Git**: закоммитить `main_music.mp4`, `main_merch.mp4`, `main_tour.mp4`, `merch.mp4`, `tour.mp4` (или залить на хостинг/CDN и сослаться) — сейчас они untracked.
2. **Исправленный/переэкспортированный `tour.mp4` в 16:9** (по ТЗ) либо согласованное решение оставить вертикальный фон и адаптировать макет TOUR.
3. **Облегчённые версии видео** (1080p/720p, AV1/WebM или H.264 low-bitrate) + **постеры** (`.webp/.jpg`) для всех пяти видео; особенно для `main_music` (4K60, 27 МБ), `merch` (4K, 15 МБ), `tour` (35.6 МБ).
4. **9:16-версии обложек** для дискографии (сейчас все обложки 1:1; 7 альбомных + fallback `av1`), либо согласие на `object-fit: cover` с обрезкой квадратов.
5. **Данные MERCH**: JSON со списком товаров (id, название, цена, размеры, изображения, описание, наличие) — не обнаружено.
6. **Изображения товаров MERCH** (карточки/галерея) — не обнаружено.
7. **Ассеты для 360°**: 3D-модель (`glb/gltf`) манекена/товара или последовательность кадров (36–72 изображения с шагом 5–10°) — не обнаружено; при 3D — библиотека Three.js (новая зависимость).
8. **Данные TOUR**: список дат/городов/площадок/ссылок на билеты — не обнаружено.
9. **Тексты песен для треков без Lyrics**: 7 LRC + 92 TXT в индексе на 108 треков; у 2025 (4 сингла) и 2026 синглов (3) текстов нет; у 2021 `д`Акоста` нет текста; при желании — LRC с таймкодами вместо TXT.
10. **Локальные шрифты** (`.woff2` для Unbounded, Onest, Manrope, IBM Plex Mono, UnifrakturMaguntia) для отказа от внешних Google Fonts — не обнаружены.
11. **Логотип/крест в векторе** (SVG) для масштабирования и анимаций: сейчас только PNG 435×705 + простой SVG-крест в `DrawCrossSplash`; отдельного SVG-логотипа нет.
12. **Данные/контент для HOME/MUSIC/TOUR/MERCH** (заголовки, описания, CTA, даты): сейчас есть только тексты HOME-блока TRAUMATIZED, bio в навигаторе и 2027-тизер; новых данных нет.
13. **Постер/превью для видео на HOME** (если понадобится состояние до загрузки/при ошибке).
14. **Решение по роутингу** (оставить `#/` или перейти на path-роуты с `_redirects`/fallback) — не технический ассет, но требуется до начала работ.

---

## 14. Пошаговый план дальнейшей разработки

**Шаг 0. Подготовка (без изменения дизайна).**
1. Решить судьбу 5 untracked MP4 (закоммитить или вынести), проверить `.gitignore`/деплой. С согласия пользователя создать ветку `feature/site-redesign` от `main` (`8a33e4e`), не от старых веток.
2. Зафиксировать решения: роуты (`#/` или path), сохраняем ли intro «Кино» и `DecodingTeaser` 2027, какой вид у TOUR (16:9 vs вертикаль).
3. Подготовить недостающие ассеты по разделу 13 (видео-версии/постеры, 9:16 обложки или правило кропа, данные MERCH/TOUR, 360-ассеты).

**Шаг 1. Фундамент.**
4. Вынести новые CSS-токены и стили в отдельные файлы/слои; не трогать старые селекторы `index.css`, `cascade.css`, `decoding.css` до переноса компонентов.
5. Расширить hash-роутер: добавить типы `music`, `merch`, `tour` (или оставить годы), сохранив обратную совместимость `#/YYYY`.
6. Оставить `PlayerProvider` без изменения API; подготовить `GlobalPlayer` + `PlayerTrigger` как обёртки над `usePlayer`.

**Шаг 2. Общие элементы.**
7. `GlobalNavigation` + `BrandCross`: перенести бренд, годы/разделы, `year-roll`, открытие навигатора; геометрию навигатора переделать на собственные refs/пропсы (без поиска `.site-header`/`.player-bar`).
8. `PageTransition`: решить, заменяет ли он intro «Кино»; сохранить `prefers-reduced-motion`.

**Шаг 3. MUSIC.**
9. `MusicPage`/`Discography`/`YearSection`/`ReleaseGrid`/`ReleaseCard` на данных `getCatalog()`; `ReleaseCard` — 9:16; убрать inline-костыли `CascadeYear`.
10. `TrackList`/`TrackRow`/`ActiveReleaseIndicator`: единый размер шрифта, проверка на BUSINESS CLASS (17 треков, название 16 символов) и `displayName` 65 символов; клик — `playTrack`; волна — CSS/`AnalyserNode` по решению.
11. Перенести/сохранить `TraumatizedScramble` в HOME, если нужен.

**Шаг 4. Глобальный плеер.**
12. Нижняя панель + выдвижной интерфейс: транспорт, seek, громкость, скорость, repeat, lyrics (вынести загрузку/синхронизацию из `Player.jsx` в хук), мобильный вариант; тултипы — отдельным элементом, без `::after`-конфликта.
13. Проверить переходы между всеми страницами: звук не прерывается, повторный клик не создаёт вторую сессию, состояние `isPlaying/currentTime` корректно.

**Шаг 5. HOME / MERCH / TOUR.**
14. `HomePage` + `HomeVideoSection/Card`: три видео (реальные файлы + постеры/облегчённые версии), IntersectionObserver пауза/play, muted+playsInline+loop.
15. `MerchPage`: фон `merch.mp4`, `MerchCarousel` (pointer drag, `touch-action`), `MerchCard`, `ProductPage`, `ProductInfo`, `ProductViewer360` — после получения данных/ассетов 360.
16. `TourPage`: фон (решить вопрос 16:9/9:16), `TourIntro`, `TourDates`, `TourTable`, scroll-переходы без конфликта с `useSmoothWheelScroll`.

**Шаг 6. Проверка и выпуск.**
17. Прогнать `npm run build`; вручную проверить desktop (≥1200 и 2560-референс), tablet/mobile (≤1199, 390×844, 768×1024, landscape 667×375), reduced-motion, keyboard/focus, отсутствие горизонтального скролла, битых обложек/шрифтов.
18. Проверить Range на деплое: `curl -I -H "Range: bytes=0-1023" <URL>/music/...` → `206` + `Content-Range`; перемотка в браузере; убедиться, что тип деплоя — Cloudflare Pages Functions (иначе `functions/` не применится — нужен Workers-формат).
19. Удалить мёртвые компоненты/стили (`AlbumBlock`, `TrackRow`, старые `.track-*`) только после полного переноса; зафиксировать изменения.

---

## Приложение. Что читалось и какие команды запускались

**Прочитаны файлы (полностью или фрагментами):**
- Корень: `package.json`, `package-lock.json` (фрагмент), `vite.config.js`, `index.html`, `.gitignore`, `public/_routes.json`, `functions/music/[[path]].js`.
- `src/`: `main.jsx`, `App.jsx`, `styles/index.css` (ключевые секции и все media/z-index/селекторы), `context/PlayerContext.jsx`, `hooks/useDurations.js`, `hooks/useHashRoute.js`, `hooks/useSmoothWheelScroll.js`, `utils/media.js`, `utils/lyricsSearch.js`, `utils/scramble.js`, `data/catalog.js`, `data/bio.js`, `data/discography.json` (анализ скриптом).
- Компоненты: `Header.jsx`, `Home.jsx`, `TraumatizedScramble.jsx`, `Player.jsx`, `MobilePlayer.jsx`, `VogueNavigator.jsx`, `YearPage.jsx`, `CascadeYear.tsx`, `AlbumBlock.jsx`, `TrackRow.jsx`, `DecodingTeaser.jsx`, `NeonCross.jsx`, `DrawCrossSplash.jsx`, `TelegramIcon.jsx`, `cascade.css`, `decoding.css`.
- Скрипты: `scripts/generate-navigator-index.js`, `scripts/generate-catalog.js`.
- Данные/индексы: `public/music/lyrics-index.json`, `public/music/best-index.json` (через Node-скрипты анализа).

**Запущенные команды (все — чтение/диагностика или сборка):**
- Git: `git branch -a -vv`, `git status --porcelain=v1 -b`, `git log --oneline -10 --decorate`, `git diff --stat`, `git diff --check`, `git stash list`, `git stash show --stat stash@{0|1}`, `git show --stat --oneline 8a33e4e`, `git log --oneline <ветка> -3`, `git diff main..adapt-desktop --stat`, `git diff main..adapt-mobile --stat`, `git merge-base main integration`, `git ls-files scripts/`, `ls .git | grep -E "MERGE|REBASE|CHERRY|BISECT|rebase-"`, `git log -1 --format=...`.
- Файловая диагностика: `wc -l`, `ls -la`, `du -sh`, `stat -c%s`, `md5sum`, `grep`/`sed` по CSS и коду, `find` шрифтов/3D-расширений.
- Анализ данных: временные Node-скрипты в системном temp (`stats.mjs`, `check.mjs`) — статистика `discography.json`, проверка существования всех `src`/`cover`, подсчёт MP3/LRC/TXT/DOCX/размеров, анализ индексов; после работы удалены.
- Медиа: `ffprobe` для 5 MP4 (потоки, кодеки, разрешение, FPS, длительность, битрейт, аудио) и для 30+ изображений (формат, ширина×высота), `ffprobe` для обложек альбомов.
- Сборка: `npm run build` (результат: успешно, см. раздел 12.2); сверка sha256 JSON-индексов до/после; `git status` после сборки.
- НЕ запускались: `npm install`, `npm run generate:catalog`, любые команды изменения кода/CSS/ресурсов, переключение веток, commit/merge/rebase/reset, dev-сервер (для аудита не требовался).

**Итог:** исходный код, CSS, компоненты, зависимости, конфигурация и ресурсы не изменялись; ветка `main` и Git-история не изменялись; единственный созданный файл — `REDESIGN_TECHNICAL_AUDIT.md`.

