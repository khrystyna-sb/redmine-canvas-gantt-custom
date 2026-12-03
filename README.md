# Canvas Gantt Custom для Redmine

<a id="redmine-canvas-gantt"></a><a id="why-this-plugin"></a><a id="key-benefits"></a><a id="overview"></a><a id="highlights"></a>

## Що додано в нашій збірці

Гілка за замовчуванням **`custom`** містить збірку `0.20.0-custom.2` на базі Canvas Gantt `b272f91`. [Коміт збірки `26b3238`](https://github.com/khrystyna-sb/redmine-canvas-gantt-custom/commit/26b32385796098f05314f86ce40f68a734e31715)

- **Color by Status.** У **Settings → Display → Color by → Status** діє оновлена палітра. **Reopened**, **In Progress** і **Ready for Review** мають спільний м’який синій колір, **Ready for QA** — фіолетовий, **Blocked** — бурштиновий. Для цих кольорів використано домішку 30% білого. Палітра підтримує користувацькі статуси. Виконана частина смуги має зелену заливку, а колір статусу видно по верхньому краю навіть при 100% виконання. Обидва PNG-експорти відтворюють цей вигляд. Кольори, змінені в легенді, зберігаються в браузері. Щоб повернути оновлені стандартні кольори поверх збережених, натисніть **Reset status colors**.

- **Дедлайни релізів.** Увімкніть **Ver. → Show version headers**. Синій ромб із датою відкриває стандартну сторінку версії Redmine, де дедлайн можна змінити через **Edit** за наявності права керувати версіями. Зелений відрізок нижче показує діапазон дат задач і підзадач. Маркер видно й у згорнутому рядку версії.

<a id="окремі-тестові-гілки"></a>

## Версії та гілки для перенесення

| Гілка GitHub | Що містить | Стан |
| --- | --- | --- |
| [`custom`](https://github.com/khrystyna-sb/redmine-canvas-gantt-custom/tree/custom) | `0.20.0-custom.2`: палітра статусів, зелений прогрес і дедлайни релізів | Основна гілка. Коміт збірки для розгортання — [`26b3238`](https://github.com/khrystyna-sb/redmine-canvas-gantt-custom/commit/26b32385796098f05314f86ce40f68a734e31715). |
| [`fix/status-mode-hatching`](https://github.com/khrystyna-sb/redmine-canvas-gantt-custom/tree/fix/status-mode-hatching) | У **Color by Status** смуги, маркери та обидва PNG без червоного штрихування. Штрихування показується в **Default**. | Окрема гілка для приймання на базі `0.20.0-custom.2`. |
| [`feature/custom-fields-support`](https://github.com/khrystyna-sb/redmine-canvas-gantt-custom/tree/feature/custom-fields-support) | Фільтрація та групування за додатковими полями Redmine | Окрема гілка розробки. |

Палітра, ручний вибір статусів і зелений прогрес увійшли до `custom` через PR №1–3. Дедлайни релізів увійшли через PR №4. Гілки `preview/status-palette`, `fix/manual-status-filter`, `fix/green-status-progress`, `feature/release-milestones-019` та `integration/release-milestones` залишилися від цих робіт.

Версія в `custom` описує збірку в репозиторії. Фактичний коміт на проді звірте в історії розгортання GitLab або в записі DevOps. У **Administration → Plugins** можна звірити номер версії. Для перенесення зафіксуйте обидва значення в описі Merge Request.

Якщо корпоративний репозиторій містить кілька плагінів, перенесіть виправлення в окрему гілку від його актуальної основної гілки. Для встановленої збірки `0.20.0-custom.2` застосуйте патч коміту `c5160ba` до каталогу Canvas Gantt і відкрийте Merge Request для перевірки на тестовому стенді.

<a id="installation"></a><a id="requirements"></a><a id="supported-browsers"></a><a id="security-and-impact"></a><a id="enable-canvas-gantt-in-a-project"></a><a id="встановлення-гілки-custom-через-git"></a>

## Встановлення через Git

Потрібні Git і доступ на читання репозиторію. Гілка `custom` містить зібраний інтерфейс. Node.js і міграції БД для цього оновлення не потрібні.

Для приймання виправлення зі штрихуванням на тестовому стенді підставте `branch='fix/status-mode-hatching'` у команді нижче.

1. На тестовому стенді зупиніть Redmine, зробіть резервну копію БД і перемістіть наявний каталог плагіна за межі `plugins/` для відкату.
2. З кореня Redmine виконайте команди.

   ```sh
   branch='custom'
   git clone --branch "$branch" --single-branch \
     https://github.com/khrystyna-sb/redmine-canvas-gantt-custom.git \
     plugins/redmine_canvas_gantt
   git -C plugins/redmine_canvas_gantt rev-parse HEAD
   ```

   Для Docker використовуйте каталог на хості, який монтується як `plugins/redmine_canvas_gantt`, або додайте плагін на штатному етапі складання образу.
3. Запишіть SHA. Якщо розгортання має окремий крок публікації статичних файлів, виконайте його. Запустіть Redmine та звірте версію плагіна в **Administration → Plugins**.
4. Перевірте **Administration → Settings → API → Enable REST web service**. У проєкті увімкніть **Settings → Modules → Canvas Gantt**. У **Administration → Roles and permissions** надайте потрібним ролям **View Canvas Gantt** (`view_canvas_gantt`). Для керування базовими планами потрібне окреме право `manage_canvas_gantt_baseline`.

<a id="upgrade"></a><a id="rollback"></a><a id="uninstall"></a><a id="baseline-snapshots"></a>

## Оновлення та відкат

Якщо ваш пайплайн розгортає `preview/status-palette`, перемкніть джерело на `custom`. Ця гілка містить і палітру, і дедлайни. Для ручної інсталяції з ZIP, іншого репозиторію або іншої гілки скористайтеся кроками встановлення через Git.

**Оновлення чинного Git-клону гілки `custom`.** Зупиніть Redmine, зробіть резервну копію БД і запишіть поточний SHA. Перевірте шлях `origin`, гілку й чистоту робочого каталогу.

```sh
git -C plugins/redmine_canvas_gantt remote get-url origin
git -C plugins/redmine_canvas_gantt branch --show-current
git -C plugins/redmine_canvas_gantt rev-parse HEAD
git -C plugins/redmine_canvas_gantt status --short
```

Якщо гілка правильна, а `status --short` нічого не вивів, виконайте `git -C plugins/redmine_canvas_gantt pull --ff-only`. Запишіть новий SHA, за потреби оновіть статичні файли й запустіть Redmine.

**Відкат.** Зупиніть Redmine. Після заміни каталогу поверніть збережений `plugins/redmine_canvas_gantt`. Після Git-оновлення, за чистого робочого каталогу, виконайте `git -C plugins/redmine_canvas_gantt switch --detach ПОПЕРЕДНІЙ_SHA`, підставивши записаний SHA. Для подальшого оновлення після відкату поверніться на потрібну гілку через `git switch`. За потреби відновіть відповідні статичні файли й запустіть Redmine. Щоб зберегти базові плани, залиште запис налаштувань плагіна в БД. Завдання `redmine_canvas_gantt:uninstall` видаляє цей запис.

<a id="verification"></a>

## Перевірка на тестовому стенді

Збірка `0.20.0-custom.2` пройшла перевірки сумісності в GitHub Actions на Redmine `6.0.6`, `6.1.2` і `7.0.0`. Базову збірку `0.20.0-custom.1` і попередню збірку дедлайнів окремо перевіряли на Redmine `6.1.1.stable`. Після оновлення виконайте перевірки нижче на своєму тестовому стенді. [Результати CI](https://github.com/khrystyna-sb/redmine-canvas-gantt-custom/actions/runs/47128514336)

- Під звичайною роллю відкрийте діаграму, збережений запит і збережіть зміну тестової задачі. Перед перенесенням на робочий Redmine перевірте SSO та спільні запити через Query Share, якщо вони використовуються.
- Увімкніть **Color by Status**, перевірте палітру в діаграмі, **Export PNG** і **Export full PNG**. Виберіть статуси галочками в меню **Status** і відкрийте збережений запит із власним фільтром статусів.
- Увімкніть **Show version headers** і знайдіть версію з датою релізу. Згорніть задачі та відкрийте версію за маркером. Змініть дату версії в Redmine й оновіть діаграму. Маркер має переміститися, а діапазон дат задач має лишитися тим самим.

<a id="demo"></a><a id="usage"></a><a id="work-timer"></a><a id="workload-display-settings-and-export"></a><a id="shared-views-filters-and-query-parameters"></a>
<a id="configuration"></a><a id="data-payload-safety-limits"></a><a id="business-calendars"></a><a id="detailed-calendars-with-yaml"></a><a id="one-global-holiday-list-with-csv"></a><a id="generate-yaml-holiday-files"></a><a id="reload-behavior"></a><a id="compatibility-note"></a>
<a id="docker-quick-start"></a><a id="start-the-stack"></a><a id="load-initial-data"></a><a id="stop-the-stack"></a><a id="development"></a>

[Журнал змін](CHANGELOG.md) · [Результати тестів `0.20.0-custom.1`](TESTING.md) · [Англійський посібник Canvas Gantt](https://tiohsa.github.io/redmine_canvas_gantt/en/)
