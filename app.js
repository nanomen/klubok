import {
  authors,
  categories,
  yarns,
  patterns as seedPatterns,
  steps,
  posts as seedPosts,
} from "./data.js";
import { state, save, toggle, uid, initMedia, putFile, src } from "./store.js";
import { icon as I } from "./icons.js";
const $ = (s) => document.querySelector(s),
  main = $("#main"),
  dlg = $("#modal");
const e = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const profile = (id) =>
  id === "me" ? state.profile : authors[id] || state.profile;
const posts = () => [...state.posts, ...seedPosts],
  patterns = () => [...state.patterns, ...seedPatterns];
const post = (id) => posts().find((p) => p.id === id),
  pat = (id) => patterns().find((p) => p.id === id),
  yarn = (id) => yarns.find((y) => y.id === id),
  project = (id) => state.projects.find((p) => p.id === id);
const access = (p) =>
  !p.price || p.author === "me" || state.purchases.includes(p.id);
const price = (p) =>
  p.price ? Number(p.price).toLocaleString("ru-RU") + " ₽" : "Бесплатно";
const photo = (key, alt = "", cls = "") =>
  `<img class="${cls}" src="${e(src(key))}" alt="${e(alt)}" loading="lazy">`;
const button = (act, label, cls = "", id = "", attrs = "") =>
  `<button type="button" class="${cls}" data-act="${act}" data-id="${e(id)}" ${attrs}>${label}</button>`;
const ib = (act, ic, label, id = "", cls = "icon-btn") =>
  button(
    act,
    I(ic, 19),
    cls,
    id,
    `aria-label="${e(label)}" title="${e(label)}"`,
  );
const empty = (msg, sub = "", extra = "") =>
  `<div class="empty">${I("yarn", 26)}<h3>${e(msg)}</h3><p>${e(sub)}</p>${extra}</div>`;
const opts = (items, selected = "", blank = "") =>
  (blank ? `<option value="">${e(blank)}</option>` : "") +
  items
    .map((v) => {
      const [k, t] = Array.isArray(v) ? v : [v, v];
      return `<option value="${e(k)}" ${k === selected ? "selected" : ""}>${e(t)}</option>`;
    })
    .join("");
const field = (label, input) =>
  `<label class="field">${e(label)}${input}</label>`;
const select = (label, name, items, val = "", blank = "") =>
  field(label, `<select name="${name}">${opts(items, val, blank)}</select>`);
const input = (label, name, val = "", type = "text", more = "") =>
  field(
    label,
    `<input type="${type}" name="${name}" value="${e(val)}" ${more}>`,
  );
const textarea = (label, name, val = "", more = "") =>
  field(label, `<textarea name="${name}" ${more}>${e(val)}</textarea>`);
const uploader = (label, name, accept, multi = false, required = false) =>
  field(
    label,
    `<input name="${name}" type="file" accept="${accept}" ${multi ? "multiple" : ""} ${required ? "required" : ""}>`,
  );
const finish = (label) =>
  `<div class="form-bottom">${button("close", "Отмена", "btn")}<button class="btn primary" type="submit">${e(label)}</button></div><div class="err" role="alert"></div>`;
const form = (name, body, id = "") =>
  `<form class="form" data-form="${name}" data-id="${e(id)}">${body}</form>`;
const prettyTime = (h) =>
  h === 2
    ? "2 часа назад"
    : h === 3
      ? "3 часа назад"
      : h < 24
        ? h + " часов назад"
        : "Вчера";
const postTime = (p) =>
  p.created
    ? new Intl.DateTimeFormat("ru-RU", {
        day: "numeric",
        month: "short",
      }).format(p.created)
    : prettyTime(p.hours);
const author = (id, sub = "") =>
  button(
    "author",
    photo(profile(id).avatar, "", "avatar") +
      `<span><strong>${e(profile(id).name)}</strong><span class="meta">${e(sub)}</span></span>`,
    "author",
    id,
  );
const progress = (n) =>
  `<div class="progress-row"><div class="progress" role="progressbar" aria-label="Готовность" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="100"><i style="width:${n}%"></i></div><small>${n}%</small></div>`;
const mediaRow = (act, id, img, title, sub) =>
  button(
    act,
    photo(img, "") +
      `<span><strong>${e(title)}</strong><small>${e(sub)}</small></span>` +
      I("right", 16),
    "media-row",
    id,
  );
const specs = (items) =>
  `<dl class="specs">${items
    .filter((x) => x[1])
    .map(([k, v]) => `<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`)
    .join("")}</dl>`;
const tags = (t) =>
  `<div class="tag-line">${t.map((x) => button("tag", "#" + e(x), "tag", x)).join("")}</div>`;
let feedTab = "foryou",
  profileTab = "posts",
  marketTab = "all",
  projectTab = "all",
  libraryTab = "all",
  searchQuery = "";
let feedFilter = {},
  catalogFilter = {},
  topic = "",
  view = "",
  arg = "",
  modalState = null,
  modalHistory = [],
  toastTimer;
const navs = [
  ["feed", "Лента", "feed"],
  ["patterns", "Схемы", "book"],
  ["market", "Маркет", "shop"],
  ["yarns", "Пряжа", "yarn"],
  ["projects", "Мои проекты", "folder"],
];
const titles = {
  feed: "Лента вдохновения",
  patterns: "Библиотека схем",
  market: "Маркет авторов",
  yarns: "Каталог пряжи",
  projects: "Мои проекты",
  profile: "Профиль",
};
function toast(msg) {
  if (dlg.open) {
    const el = dlg.querySelector(".inline-status");
    if (el) el.textContent = msg;
    return;
  }
  $("#toast").textContent = msg;
  $("#toast").classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("#toast").classList.remove("visible"), 2600);
}
function header() {
  const links = navs
    .map(([id, name, ic]) => {
      const current = view === id;
      const label =
        id === "projects"
          ? '<span class="nav-long">Мои </span>проекты'
          : e(name);
      return `<a class="nav-item ${current ? "active" : ""}" data-nav="${id}" href="#${id}" ${current ? 'aria-current="page"' : ""}>
      ${I(ic, 19)}<span>${label}</span>
    </a>`;
    })
    .join("");
  $("#header").innerHTML = `<div class="wrap header-inner">
    <a href="#feed" class="brand" aria-label="Клубок — главная"><img src="assets/logo.svg" alt="">Клубок</a>
    <nav class="main-nav" aria-label="Основная навигация">${links}</nav>
    <div class="header-tools">
      ${button("search", I("search", 17) + "<span>Найти в Клубке</span>", "header-search", "", 'aria-label="Поиск в Клубке"')}
      ${ib("notifications", "bell", "Уведомления", "", "icon-btn bell " + (state.read ? "" : "unread"))}
      <a class="account" href="#profile/me" aria-label="Мой профиль">${photo(state.profile.avatar, "", "avatar")}</a>
    </div>
  </div>`;
}
function actionBar(p) {
  return `<div class="actions">${button("like", I("heart", 18) + " " + (p.likes + Number(state.likes.includes(p.id))), "action " + (state.likes.includes(p.id) ? "liked" : ""), p.id, `aria-label="Нравится" aria-pressed="${state.likes.includes(p.id)}"`)}${button("comments", I("comment", 18) + " " + (state.comments[p.id] || []).length, "action", p.id, 'aria-label="Комментарии"')}${ib("share", "share", "Поделиться", p.id, "action")}${ib("save-post", "save", state.saves.includes(p.id) ? "Убрать из сохранённых" : "Сохранить публикацию", p.id, "action last " + (state.saves.includes(p.id) ? "selected" : ""))}</div>`;
}
function postCard(p) {
  const saved = state.saves.includes(p.id),
    liked = state.likes.includes(p.id);
  const media = p.video
    ? `<video muted playsinline preload="metadata" src="${e(src(p.img))}"></video>`
    : photo(p.img, p.title);
  const kind = p.kind === "В процессе" ? "В процессе" : p.tech;
  return `<article class="post">
    <div class="photo-wrap">
      ${button("post", media, "post-photo", p.id, 'aria-label="' + e(p.title) + '"')}
      ${button("save-post", I("save", 18), "pin-save " + (saved ? "selected" : ""), p.id, `aria-pressed="${saved}" aria-label="${saved ? "Убрать из сохранённых" : "Сохранить публикацию"}"`)}
      ${p.pattern ? button("pattern", I("book", 13) + "Схема", "photo-badge", p.pattern, 'aria-label="Открыть схему"') : ""}
    </div>
    <div class="post-copy">
      <div class="post-kicker"><span>${e(kind)}</span>${ib("post-menu", "more", "Действия с публикацией", p.id, "post-options")}</div>
      ${button("post", e(p.title), "post-title", p.id)}
      <div class="post-credit">
        ${button("author", photo(profile(p.author).avatar, "", "avatar") + "<span>" + e(profile(p.author).name) + "</span>", "pin-author", p.author)}
        ${button("like", I("heart", 15) + String(p.likes + Number(liked)), "action " + (liked ? "liked" : ""), p.id, `aria-label="Нравится" aria-pressed="${liked}"`)}
      </div>
    </div>
  </article>`;
}
function tab(act, id, label, active, ic = "") {
  return button(
    act,
    (ic ? I(ic, 16) : "") + e(label),
    "tab " + (active ? "active" : ""),
    id,
    `aria-pressed="${active}"`,
  );
}
function aside() {
  const pp = state.projects.filter((j) => j.progress < 100).slice(0, 2);
  return `<aside class="aside"><section class="panel"><div class="panel-head"><h2>${I("folder", 19)}Мои проекты</h2><a href="#projects" class="subtle-btn" aria-label="Все проекты">${I("right", 17)}</a></div>${pp.map((j) => button("project", photo(j.img, j.title) + `<span class="mini-info"><strong>${e(j.title)}</strong><small>${e(pat(j.pattern)?.tech || "Вязание")} · В работе</small>${progress(j.progress)}</span>`, "mini-project", j.id)).join("") || button("project-new", I("plus", 15) + " Начать проект", "btn soft")}</section><section class="panel"><div class="panel-head"><h2>${I("trending", 19)}Популярные теги</h2></div><div class="chips">${["спицы", "крючок", "кардиган", "амигуруми", "свитер", "пряжа", "процесс", "араны"].map((x, i) => button("tag", "#" + x, "chip c" + [0, 1, 3, 2, 4, 0, 1, 2][i], x)).join("")}</div></section><section class="panel"><div class="panel-head"><h2>${I("users", 19)}Авторы недели</h2></div>${["elena", "daria", "vera"].map((id, i) => `<div class="person-row">${author(id, ["Вязание крючком", "Трикотаж спицами", "Амигуруми"][i])}${ib("follow", state.following.includes(id) ? "check" : "plus", state.following.includes(id) ? "Отписаться" : "Подписаться", id, "round-follow " + (state.following.includes(id) ? "on" : ""))}</div>`).join("")}</section></aside>`;
}
function feed() {
  let items = posts().filter(
    (p) =>
      (!topic || p.tags.includes(topic)) &&
      (!feedFilter.tech || p.tech === feedFilter.tech) &&
      (!feedFilter.kind || p.kind === feedFilter.kind) &&
      (!feedFilter.saved || state.saves.includes(p.id)),
  );
  if (feedTab === "following")
    items = items.filter(
      (p) =>
        state.following.includes(p.author) ||
        p.tags.some((t) => state.topics.includes(t)),
    );
  if (feedTab === "popular")
    items.sort(
      (a, b) =>
        b.likes +
        Number(state.likes.includes(b.id)) -
        (a.likes + Number(state.likes.includes(a.id))),
    );
  if (feedTab === "foryou") {
    const interests = new Set(state.topics);
    for (const id of [...state.likes, ...state.saves]) {
      const liked = post(id);
      if (liked) liked.tags.forEach((t) => interests.add(t));
    }
    const interest = (p) =>
      p.author === "me" ? 100 : p.tags.filter((t) => interests.has(t)).length;
    items.sort((a, b) => interest(b) - interest(a));
  }
  const filters = Object.values(feedFilter).some(Boolean);
  const filterLabels = [
    feedFilter.tech,
    feedFilter.kind,
    feedFilter.saved ? "Сохранённые" : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const topicBanner = topic
    ? `<div class="community-banner"><strong>#${e(topic)}</strong>${button("subscribe-topic", state.topics.includes(topic) ? "Вы подписаны" : "Подписаться", "btn soft", topic)}${ib("clear-topic", "close", "Закрыть тему")}</div>`
    : "";
  return `<section class="season-feature" aria-labelledby="season-title">
    <div class="season-copy">
      <div class="season-label">${I("sparkle", 15)} Подборка сезона</div>
      <h2 id="season-title">Мягкая <em>зима</em></h2>
      <p>Объёмные косы, мягкая шерсть и схемы<br class="desktop-break"> для самых тёплых вещей.</p>
      <a class="btn primary season-link" href="#patterns/winter">Смотреть подборку ${I("arrow", 17)}</a>
    </div>
    <div class="season-image">
      <img class="cover-photo" src="assets/winter-editorial.webp" alt="Клубок натуральной шерсти в руках вязальщицы" fetchpriority="high"/>
      <div class="season-swatches" role="img" aria-label="Палитра подборки: каштановый, пыльная роза, песочный и молочный"><i></i><i></i><i></i><i></i></div>
    </div>
  </section>
  <section class="stream" aria-labelledby="feed-title">
    <div class="stream-heading"><h1 id="feed-title">Лента вдохновения</h1>
      ${button("compose", I("plus", 17) + "<span>Создать публикацию</span>", "btn compose-btn", "", 'aria-label="Создать публикацию"')}
    </div>
    <div class="feed-toolbar">
      <div class="tab-row">
        ${tab("feed-tab", "foryou", "Для вас", feedTab === "foryou")}
        ${tab("feed-tab", "following", "Подписки", feedTab === "following")}
        ${tab("feed-tab", "popular", "Популярное", feedTab === "popular")}
      </div>
      ${button("feed-filter", I("sliders", 15) + "Фильтры" + (filters ? " •" : ""), "btn filter-btn")}
    </div>
    ${topicBanner}
    ${filters ? `<div class="active-filters">${button("clear-filter", e(filterLabels) + " " + I("close", 13), "chip c0")}</div>` : ""}
    <div class="feed-grid">${items.map(postCard).join("") || empty("Пока нет публикаций", "Попробуйте изменить фильтры или подпишитесь на автора.", button("reset-feed", "Показать всю ленту", "btn soft"))}</div>
  </section>
  ${aside()}`;
}
function patternTile(p) {
  return `<article class="tile">${button("pattern", photo(p.img, p.title), "tile-image", p.id)}<div class="tile-body">${button("pattern", "<h2>" + e(p.title) + "</h2>", "tile-title", p.id)}<p>${e(p.tech)} · ${e(p.level)}</p><div class="tile-foot"><span class="price">${access(p) && p.price ? "В библиотеке" : price(p)}</span>${ib("save-pattern", "save", state.savedPatterns.includes(p.id) ? "Убрать схему" : "Сохранить схему", p.id, "action " + (state.savedPatterns.includes(p.id) ? "selected" : ""))}</div></div></article>`;
}
const selectedYarnColors = new Map();
function yarnTile(y) {
  const color = selectedYarnColors.get(y.id) || 0;
  const swatches = y.colors
    .map((name, i) =>
      button(
        "tile-color",
        "",
        "swatch" + (color === i ? " active" : ""),
        y.id,
        `style="--swatch:${y.hex[i]}" data-color="${i}" aria-label="${e(name)}" aria-pressed="${color === i}" title="${e(name)}"`,
      ),
    )
    .join("");
  return `<article class="tile yarn-tile">
    ${button("yarn", photo(y.colorPhotos[color], y.name + " · " + y.colors[color]), "tile-image", y.id)}
    <div class="tile-body">
      ${button("yarn", "<h2>" + e(y.brand + " " + y.name) + "</h2>", "tile-title", y.id)}
      <p>${e(y.fiber)}</p><div class="color-samples" role="group" aria-label="Оттенки ${e(y.name)}">${swatches}</div>
      <div class="tile-foot"><span>${y.length} м / ${y.weight} г</span><span class="price">≈ ${y.price} ₽</span></div>
    </div></article>`;
}
function projectTile(j) {
  return `<article class="project-card">${button("project", photo(j.img, j.title) + "<h2>" + e(j.title) + "</h2>", "", j.id)}<p>${e(j.progress === 100 ? "Завершён" : j.progress === 0 ? "Запланирован" : "В работе")}</p>${progress(j.progress)}</article>`;
}
const sectionHead = (title, sub, action = "") =>
  `<div class="section-head"><div><h1>${e(title)}</h1><p>${e(sub)}</p></div>${action}</div>`;
function catalog() {
  const isY = view === "yarns",
    isMarket = view === "market";
  const winter =
    view === "patterns" &&
    arg === "winter" &&
    catalogFilter.season === "Осень / зима";
  const subtitle = winter
    ? "Зимние модели из библиотеки схем Клубка."
    : isY
      ? "Состав, оттенки и подходящие схемы для каждого мотка."
      : isMarket
        ? "Схемы, видеоуроки и мастер-классы от авторов сообщества."
        : "Найдите модель для своего следующего проекта.";
  const action = isMarket
    ? button(
        "material-new",
        I("plus", 17) + "Опубликовать материал",
        "btn primary",
      )
    : "";
  let items = isY ? yarns : patterns();
  if (isMarket && marketTab !== "all")
    items = items.filter((p) =>
      marketTab === "free"
        ? !p.price
        : marketTab === "paid"
          ? p.price
          : p.format.includes("идео") || p.format === "Мастер-класс",
    );
  if (view === "patterns" && libraryTab !== "all")
    items = items.filter((p) =>
      libraryTab === "saved"
        ? state.savedPatterns.includes(p.id)
        : state.purchases.includes(p.id),
    );
  const q = searchQuery.trim().toLowerCase();
  items = items.filter(
    (p) =>
      Object.entries(catalogFilter).every(
        ([k, v]) =>
          !v || (k === "fiber" ? yarn(p.yarn)?.type === v : p[k] === v),
      ) &&
      (!q ||
        [
          p.title,
          p.name,
          p.brand,
          p.fiber,
          p.category,
          p.tech,
          p.desc,
          profile(p.author).name,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q)),
  );
  const tabs = isMarket
    ? ["all", "paid", "free", "video"]
        .map((v, i) =>
          tab(
            "market-tab",
            v,
            ["Все материалы", "Платные", "Бесплатные", "Видеоуроки"][i],
            v === marketTab,
          ),
        )
        .join("")
    : view === "patterns"
      ? ["all", "saved", "bought"]
          .map((v, i) =>
            tab(
              "library-tab",
              v,
              ["Все схемы", "Избранные", "Приобретённые"][i],
              v === libraryTab,
            ),
          )
          .join("")
      : "";
  return (
    sectionHead(winter ? "Мягкая зима" : titles[view], subtitle, action) +
    `<div class="catalog-tools"><div class="tab-row">${tabs}</div><label class="searchline">${I("search", 17)}<input id="catalog-search" placeholder="${isY ? "Найти пряжу" : "Найти схему"}" aria-label="Поиск в каталоге" value="${e(searchQuery)}"></label>${button("catalog-filter", I("sliders", 16) + "Фильтры", "btn")}</div>${Object.values(catalogFilter).some(Boolean) ? `<div class="active-filters">${button("reset-catalog", e(Object.values(catalogFilter).filter(Boolean).join(" · ")) + " " + I("close", 14), "chip c0")}</div>` : ""}<div class="catalog-grid">${items.map(isY ? yarnTile : patternTile).join("") || empty("Ничего не найдено", "Поменяйте запрос или добавьте материал в библиотеку.", button("reset-catalog", "Сбросить поиск", "btn soft"))}</div>`
  );
}
function projectsView() {
  const items = state.projects.filter(
    (j) =>
      projectTab === "all" ||
      (projectTab === "done" ? j.progress === 100 : j.progress < 100),
  );
  return (
    sectionHead(
      "Мои проекты",
      "Схемы, пряжа и заметки о том, что сейчас на спицах.",
      button("project-new", I("plus", 17) + "Новый проект", "btn primary"),
    ) +
    `<div class="tab-row profile-tabs">${["all", "active", "done"].map((v, i) => tab("project-tab", v, ["Все проекты", "В работе", "Завершённые"][i], v === projectTab)).join("")}</div><div class="projects-grid">${items.map(projectTile).join("") || empty("Здесь пока нет проектов", "Создайте проект или отметьте готовую работу.")}</div>`
  );
}
function profileView() {
  const id = arg || "me",
    me = id === "me",
    u = profile(id),
    mine = posts().filter((p) => p.author === id),
    materials = patterns().filter((p) => p.author === id);
  const choices = me
    ? [
        ["posts", "Публикации"],
        ["works", "Работы"],
        ["projects", "Проекты"],
        ["saved", "Сохранённые"],
        ["library", "Моя библиотека"],
        ["store", "Магазин"],
        ["reviews", "Отзывы"],
      ]
    : [
        ["posts", "Публикации"],
        ["works", "Работы"],
        ["store", "Магазин"],
        ["reviews", "Отзывы"],
      ];
  let content = "";
  if (profileTab === "projects")
    content =
      '<div class="projects-grid">' +
      state.projects.map(projectTile).join("") +
      "</div>";
  else if (profileTab === "store") {
    const sold = materials.filter((p) => state.purchases.includes(p.id));
    content =
      (me
        ? '<section class="section-box"><div class="panel-head"><h2>Кабинет автора</h2>' +
          button("material-new", I("plus", 15) + "Материал", "btn primary") +
          '</div><div class="metrics">' +
          [
            ["Материалы", materials.length],
            ["Демо-продажи", sold.length],
            ["Демо-доход", sold.reduce((a, p) => a + p.price, 0) + " ₽"],
          ]
            .map(
              ([k, v]) =>
                "<div><strong>" + v + "</strong><small>" + k + "</small></div>",
            )
            .join("") +
          "</div></section>"
        : "") +
      '<div class="catalog-grid">' +
      (materials.map(patternTile).join("") ||
        empty(
          "В магазине пока нет материалов",
          "Добавьте первую авторскую схему.",
        )) +
      "</div>";
  } else if (profileTab === "library") {
    const list = patterns().filter(
      (p) =>
        state.savedPatterns.includes(p.id) || state.purchases.includes(p.id),
    );
    content =
      '<div class="catalog-grid">' +
      (list.map(patternTile).join("") ||
        empty(
          "Библиотека пока пуста",
          "Сохраните схему или приобретите материал в маркете.",
        )) +
      "</div>";
  } else if (profileTab === "reviews") {
    const reviews = materials.flatMap((p) =>
      (state.reviews[p.id] || []).map((r) => ({ ...r, title: p.title })),
    );
    content =
      reviews
        .map(
          (r) =>
            '<div class="section-box"><strong>' +
            e(r.title) +
            "</strong> · " +
            r.rating +
            " ★<p>" +
            e(r.text) +
            "</p></div>",
        )
        .join("") ||
      empty(
        "Пока нет отзывов",
        "Здесь появятся оценки и отзывы о материалах автора.",
      );
  } else {
    let list =
      profileTab === "saved"
        ? posts().filter((p) => state.saves.includes(p.id))
        : profileTab === "works"
          ? mine.filter((p) => p.kind === "Готовая работа")
          : mine;
    content =
      '<div class="feed-grid profile-feed">' +
      (list.map(postCard).join("") ||
        empty(
          profileTab === "saved"
            ? "Здесь появятся сохранённые публикации"
            : "Пока нет публикаций",
          me ? "Поделитесь первой работой в ленте." : "",
          me && profileTab !== "saved"
            ? button("compose", "Создать публикацию", "btn soft")
            : "",
        )) +
      "</div>";
  }
  return `<div class="profile-head">${photo(u.avatar, "", "avatar")}<div><h1>${e(u.name)}</h1><p>${e(u.bio)}</p><div class="profile-stats"><span>${mine.length} публикаций</span>${me ? button("following-list", state.following.length + " подписок") : ""}${button("followers-list", (me ? 0 : Number(state.following.includes(id))) + " подписчиков", "", id)}</div></div>${me ? button("edit-profile", I("edit", 16) + "Редактировать", "btn") : button("follow", state.following.includes(id) ? "Вы подписаны" : "Подписаться", "btn soft", id)}</div><div class="tab-row profile-tabs">${choices.map(([v, n]) => tab("profile-tab", v, n, profileTab === v)).join("")}</div>${content}`;
}
// Measure the cards themselves so text wrapping and font or viewport changes keep the gallery packed.
const galleryObserver = new ResizeObserver((entries) => {
  for (const { target } of entries) {
    const gap =
      parseFloat(getComputedStyle(target.parentElement).columnGap) || 0;
    target.style.gridRowEnd =
      "span " + Math.ceil(target.getBoundingClientRect().height + gap);
  }
});
function render() {
  galleryObserver.disconnect();
  header();
  main.innerHTML =
    '<div class="wrap">' +
    (view === "feed"
      ? feed()
      : view === "projects"
        ? projectsView()
        : view === "profile"
          ? profileView()
          : catalog()) +
    "</div>";
  main
    .querySelectorAll(".feed-grid > .post, .feed-grid > .empty")
    .forEach((card) => galleryObserver.observe(card));
  document.title = (titles[view] || "Клубок") + " · Клубок";
}
function route() {
  const [name, id] = (location.hash.slice(1) || "feed").split("/").map((v) => {
    try {
      return decodeURIComponent(v);
    } catch {
      return "";
    }
  });
  const next = titles[name] ? name : "feed";
  if (view !== next || arg !== id) {
    searchQuery = "";
    catalogFilter = {};
    profileTab = "posts";
  }
  if (next === "patterns" && id === "winter") {
    catalogFilter = { season: "Осень / зима" };
    libraryTab = "all";
  }
  view = next;
  arg = id;
  closeDialog();
  render();
  window.scrollTo(0, 0);
  if (name === "post" && post(id)) openModal("post", id);
  if (name === "pattern" && pat(id)) openModal("pattern", id);
}
function go(name) {
  if (location.hash === "#" + name) route();
  else location.hash = name;
}
function closeDialog() {
  if (dlg.open) dlg.close();
  modalState = null;
  modalHistory = [];
}
function openModal(type, id = "", extra = null, remember = false) {
  if (remember && modalState) modalHistory.push(modalState);
  else if (!remember) modalHistory = [];
  if (type === "yarn" && extra === null)
    extra = selectedYarnColors.get(id) || 0;
  modalState = { type, id, extra };
  drawModal();
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
function drawModal() {
  if (!modalState) return;
  const { type, id, extra } = modalState;
  const result = modalContent(type, id, extra);
  if (!result) {
    closeDialog();
    return;
  }
  const [title, body] = result;
  dlg.dataset.view = type;
  const back = modalHistory.length
    ? ib("back", "arrow", "Назад", "", "icon-btn dialog-back")
    : "";
  dlg.innerHTML = `<div class="dialog-head">${back}<h2 id="dialog-title">${e(title)}</h2>${ib("close", "close", "Закрыть")}</div>
    <div class="dialog-body">${body}<div class="inline-status" aria-live="polite"></div></div>`;
  if (["post", "pattern", "yarn"].includes(type)) {
    const container = dlg.querySelector(".dialog-body");
    const image = container.querySelector(
      ":scope > .detail-img, :scope > video",
    );
    if (image) {
      const figure = document.createElement("figure");
      figure.className = "detail-art";
      figure.append(image);
      const content = document.createElement("div");
      content.className = "detail-copy";
      content.append(...container.childNodes);
      container.classList.add("detail-layout");
      container.append(figure, content);
      const start = content.querySelector(".detail-break");
      if (start) {
        const rest = document.createElement("div");
        rest.className = "detail-more";
        let node = start;
        while (node) {
          const next = node.nextSibling;
          rest.append(node);
          node = next;
        }
        container.append(rest);
      }
    }
  }
}
function comments(id) {
  const list = state.comments[id] || [];
  return `<h3 id="comments-title">Комментарии · ${list.length}</h3>${list.map((c) => `<div class="comment-item">${photo(profile(c.author).avatar, "", "avatar")}<div><strong>${e(profile(c.author).name)}</strong><p>${e(c.text)}</p></div></div>`).join("") || '<p class="note">Напишите первый комментарий.</p>'}<form class="comment-form" data-form="comment" data-id="${e(id)}"><input name="text" required maxlength="1200" placeholder="Ваш комментарий" aria-label="Ваш комментарий"><button class="btn primary" aria-label="Отправить комментарий">${I("arrow", 17)}</button><div class="err"></div></form>`;
}
const shopLink = (y) =>
  "https://www.ozon.ru/search/?text=" +
  encodeURIComponent("пряжа " + y.brand + " " + y.name);
function lessons(p) {
  if (p.lessons) return p.lessons;
  if (p.id === "bear")
    return [
      { title: "Голова и туловище", file: "materials/bear-body.mp4" },
      { title: "Лапки, уши и сборка", file: "materials/bear-details.mp4" },
    ];
  return ["Видеокурс", "Мастер-класс", "Видео и платная инструкция"].includes(
    p.format,
  )
    ? [
        { title: "Образец и плотность", file: "materials/gauge.mp4" },
        ...(p.format === "Мастер-класс"
          ? [{ title: "Расчёт расхода", file: "materials/weight.mp4" }]
          : []),
      ]
    : [];
}
function patternDetail(p) {
  const y = yarn(p.yarn),
    can = access(p),
    reviewList = state.reviews[p.id] || [],
    rating = reviewList.length
      ? (
          reviewList.reduce((a, r) => a + r.rating, 0) / reviewList.length
        ).toFixed(1)
      : "";
  const download = p.pdf
    ? `<a class="btn" href="${e(src(p.pdf))}" download="${e(p.title)}.pdf">${I("download", 15)}Скачать PDF</a>`
    : "";
  const guide = p.instructions
    ? p.instructions.split("\n").filter(Boolean)
    : steps[p.id] || [];
  const video = lessons(p)
    .filter(
      (l, i) => can || (p.format === "Видео и платная инструкция" && i === 0),
    )
    .map(
      (l) =>
        `<details><summary>${I("video", 16)} ${e(l.title)}</summary><video controls preload="none" src="${e(src(l.file))}"></video></details>`,
    )
    .join("");
  return [
    p.title,
    photo(p.img, p.title, "detail-img") +
      author(p.author, p.format) +
      `<p>${e(p.desc)}</p><div class="detail-actions">${can ? button("project-new", I("plus", 16) + "Начать проект", "btn primary", p.id) : button("checkout", "Приобрести за " + price(p), "btn primary", p.id)}${button("save-pattern", I("save", 16) + (state.savedPatterns.includes(p.id) ? "Сохранено" : "Сохранить"), "btn", p.id)}</div>` +
      specs([
        ["Техника", p.tech],
        ["Сложность", p.level],
        ["Размеры", p.sizes],
        ["Расход", p.amount],
        ["Инструменты", p.tools],
        ["Плотность на 10 × 10 см", p.gauge || y?.gauge],
        ["Сезон", p.season],
        ["Стиль", p.style],
      ]) +
      (y
        ? "<h3>Рекомендуемая пряжа</h3>" +
          mediaRow(
            "yarn",
            y.id,
            y.img,
            y.brand + " " + y.name,
            y.fiber + " · " + y.length + " м / " + y.weight + " г",
          )
        : "") +
      '<h3 class="detail-break">Инструкция</h3>' +
      (can
        ? '<ol class="instructions">' +
          guide.map((s) => "<li>" + e(s) + "</li>").join("") +
          "</ol>" +
          download
        : '<p class="note">Подробная инструкция станет доступна в личной библиотеке после демо-покупки.</p>') +
      (video ? "<h3>Видеоуроки</h3>" + video : "") +
      (p.author === "me" && p.price && !state.purchases.includes(p.id)
        ? '<div class="section-box"><h3>Кабинет автора</h3>' +
          button("checkout", "Проверить демо-покупку", "btn soft", p.id) +
          "</div>"
        : "") +
      "<h3>Отзывы" +
      (rating ? " · " + rating + " ★" : "") +
      "</h3>" +
      reviewList
        .map(
          (r) =>
            `<div class="comment-item">${photo(state.profile.avatar, "", "avatar")}<div><strong>${e(state.profile.name)} · ${r.rating} ★</strong><p>${e(r.text)}</p></div></div>`,
        )
        .join("") +
      (reviewList.length
        ? ""
        : '<p class="note">У этого материала пока нет отзывов.</p>') +
      (can && p.author !== "me"
        ? button("review", "Оставить отзыв", "text-btn", p.id)
        : ""),
  ];
}
function projectEditor(j) {
  return [
    j.title,
    photo(j.img, j.title, "detail-img") +
      (pat(j.pattern)
        ? mediaRow(
            "pattern",
            j.pattern,
            pat(j.pattern).img,
            pat(j.pattern).title,
            "Схема проекта",
          )
        : "") +
      '<hr class="divider">' +
      form(
        "project-edit",
        input("Название", "title", j.title, "text", 'required maxlength="80"') +
          select(
            "Схема",
            "pattern",
            patterns().map((p) => [p.id, p.title]),
            j.pattern,
            "Свободный проект",
          ) +
          select(
            "Пряжа",
            "yarn",
            yarns.map((y) => [y.id, y.brand + " " + y.name]),
            j.yarn,
            "Не выбрана",
          ) +
          field(
            "Готовность",
            `<div class="row"><input type="range" min="0" max="100" name="progress" value="${j.progress}" aria-label="Готовность проекта"><output id="progress-output">${j.progress}%</output></div>`,
          ) +
          '<fieldset class="stages"><legend>Этапы проекта</legend>' +
          [
            "Образец",
            "Основное полотно",
            "Сборка и отделка",
            "Влажная обработка",
          ]
            .map(
              (t, i) =>
                `<label><input type="checkbox" name="stage" value="${i}" ${(j.stages || []).includes(String(i)) ? "checked" : ""}> ${t}</label>`,
            )
            .join("") +
          '</fieldset><div class="form-grid">' +
          input("Время, ч", "hours", j.hours, "number", 'min="0" step="0.1"') +
          input("Расход, г", "grams", j.grams, "number", 'min="0" step="0.1"') +
          "</div>" +
          textarea("Заметки и расчёты", "notes", j.notes, 'maxlength="6000"') +
          uploader("Добавить фотографии процесса", "photos", "image/*", true) +
          (j.photos?.length
            ? '<div class="progress-photos">' +
              j.photos.map((k) => photo(k, "Фотография процесса")).join("") +
              "</div>"
            : "") +
          '<div class="form-bottom"><button class="btn" type="submit" name="intent" value="publish">Поделиться в ленте</button><button class="btn primary" type="submit">Сохранить</button></div><div class="err" role="alert"></div>',
        j.id,
      ),
  ];
}
function searchResults(q = "") {
  const normalize = (s) => s.toLocaleLowerCase("ru").replaceAll("ё", "е");
  const key = normalize(q.trim());
  const groups = [
    [
      "Публикации",
      posts().map((p) => [
        "post",
        p.id,
        p.img,
        p.title,
        p.tags.map((t) => "#" + t).join(" "),
      ]),
    ],
    [
      "Схемы",
      patterns().map((p) => ["pattern", p.id, p.img, p.title, p.category]),
    ],
    [
      "Пряжа",
      yarns.map((y) => ["yarn", y.id, y.img, y.brand + " " + y.name, y.fiber]),
    ],
    [
      "Авторы",
      Object.entries(authors).map(([k, u]) => [
        "author",
        k,
        u.avatar,
        u.name,
        "Автор сообщества",
      ]),
    ],
    [
      "Мои проекты",
      state.projects.map((j) => [
        "project",
        j.id,
        j.img,
        j.title,
        j.progress + "% готово",
      ]),
    ],
  ];
  const hits = groups
    .map(([g, items]) => [
      g,
      items
        .filter((a) => normalize(a.slice(3).join(" ")).includes(key))
        .slice(0, key ? 8 : 2),
    ])
    .filter(([, items]) => items.length);
  return (
    hits
      .map(
        ([g, items]) =>
          "<h3>" + g + "</h3>" + items.map((a) => mediaRow(...a)).join(""),
      )
      .join("") ||
    empty("Ничего не найдено", "Попробуйте другое название или тег.")
  );
}
function modalContent(type, id, extra) {
  if (type === "post") {
    const p = post(id);
    if (!p) return null;
    const pp = pat(p.pattern),
      y = yarn(p.yarn);
    return [
      p.title,
      author(p.author, postTime(p)) +
        (p.video
          ? `<video controls src="${e(src(p.img))}"></video>`
          : photo(p.img, p.title, "detail-img")) +
        "<p>" +
        e(p.body) +
        "</p>" +
        tags(p.tags) +
        (p.repost
          ? '<p class="note">Репост работы ' +
            e(profile(post(p.repost)?.author).name) +
            "</p>"
          : "") +
        (pp || y ? '<h3 class="detail-break">К этой работе</h3>' : "") +
        (pp
          ? mediaRow("pattern", pp.id, pp.img, pp.title, "Схема · " + pp.tech)
          : "") +
        (y
          ? mediaRow("yarn", y.id, y.img, y.brand + " " + y.name, y.fiber)
          : "") +
        actionBar(p) +
        comments(p.id),
    ];
  }
  if (type === "pattern") return pat(id) ? patternDetail(pat(id)) : null;
  if (type === "yarn") {
    const y = yarn(id),
      color = Number(extra) || 0;
    if (!y) return null;
    return [
      y.brand + " " + y.name,
      photo(
        y.colorPhotos[color],
        y.brand + " " + y.name + " · " + y.colors[color],
        "detail-img",
      ) +
        '<span class="badge">' +
        e(y.brand) +
        "</span><h3>Цвет · " +
        e(y.colors[color]) +
        '</h3><div class="color-row">' +
        y.colors
          .map((c, i) =>
            button(
              "yarn-color",
              "",
              `swatch ${color === i ? "active" : ""}`,
              i,
              `style="--swatch:${y.hex[i]}" aria-pressed="${color === i}" aria-label="${e(c)}" title="${e(c)}"`,
            ),
          )
          .join("") +
        "</div>" +
        specs([
          ["Состав", y.fiber],
          ["Метраж и вес", y.length + " м / " + y.weight + " г"],
          ["Инструменты", y.tools],
          ["Плотность на 10 × 10 см", y.gauge],
          ["Сезон", y.season],
          ["Ориентир цены", y.price + " ₽ / моток"],
        ]) +
        `<a class="btn primary" href="${shopLink(y)}" target="_blank" rel="noopener">Найти в магазине ${I("arrow", 15)}</a><h3 class="detail-break">Подходящие схемы</h3>` +
        patterns()
          .filter((p) => p.yarn === id)
          .map((p) =>
            mediaRow("pattern", p.id, p.img, p.title, p.tech + " · " + p.level),
          )
          .join("") +
        '<h3>Похожие варианты</h3><p class="note">Сравните плотность выстиранных образцов перед заменой пряжи.</p>' +
        y.similar
          .map((k) => {
            const a = yarn(k);
            return mediaRow(
              "yarn",
              a.id,
              a.img,
              a.brand + " " + a.name,
              a.length + " м / " + a.weight + " г · " + a.fiber,
            );
          })
          .join(""),
    ];
  }
  if (type === "feed-filter")
    return [
      "Фильтры ленты",
      form(
        "feed-filter",
        select(
          "Техника",
          "tech",
          ["Спицы", "Крючок"],
          feedFilter.tech,
          "Все техники",
        ) +
          select(
            "Тип публикации",
            "kind",
            ["Готовая работа", "В процессе"],
            feedFilter.kind,
            "Все публикации",
          ) +
          `<label><input type="checkbox" name="saved" ${feedFilter.saved ? "checked" : ""}> Только сохранённые</label>` +
          finish("Применить"),
      ),
    ];
  if (type === "catalog-filter") {
    const cf = catalogFilter,
      isY = view === "yarns";
    return [
      "Фильтры каталога",
      form(
        "catalog-filter",
        (isY
          ? select(
              "Производитель",
              "brand",
              ["DROPS", "Пехорка"],
              cf.brand,
              "Все производители",
            ) +
            select(
              "Тип пряжи",
              "type",
              ["Шерсть", "Хлопок", "Альпака"],
              cf.type,
              "Все типы",
            )
          : select(
              "Тип изделия",
              "category",
              categories,
              cf.category,
              "Все изделия",
            ) +
            select(
              "Техника",
              "tech",
              ["Спицы", "Крючок"],
              cf.tech,
              "Все техники",
            ) +
            select(
              "Сложность",
              "level",
              ["Начальный", "Средний", "Продвинутый"],
              cf.level,
              "Все уровни",
            ) +
            select(
              "Стиль",
              "style",
              ["Араны", "Базовый", "Бохо", "Классика"],
              cf.style,
              "Все стили",
            ) +
            select(
              "Тип пряжи",
              "fiber",
              ["Шерсть", "Хлопок", "Альпака"],
              cf.fiber,
              "Все типы",
            )) +
          select(
            "Сезон",
            "season",
            ["Осень / зима", "Весна / лето", "Демисезон", "Круглый год"],
            cf.season,
            "Любой сезон",
          ) +
          finish("Показать результаты"),
      ),
    ];
  }
  if (type === "compose") {
    const j = extra || {},
      p = pat(j.pattern);
    return [
      "Новая публикация",
      form(
        "compose",
        input(
          "Название работы",
          "title",
          j.title,
          "text",
          'required maxlength="100"',
        ) +
          textarea(
            "О работе",
            "body",
            j.notes || "",
            'required maxlength="4000" placeholder="Что вы вяжете и чем хотите поделиться?"',
          ) +
          uploader("Фотография или видео", "media", "image/*,video/*") +
          (j.img
            ? '<p class="note">Добавлена фотография проекта. Можно выбрать другую.</p>'
            : '<p class="note">Можно использовать фотографию выбранной схемы.</p>') +
          '<div class="form-grid">' +
          select("Техника", "tech", ["Спицы", "Крючок"], p?.tech) +
          select(
            "Состояние",
            "kind",
            ["Готовая работа", "В процессе"],
            j.progress === undefined || j.progress === 100
              ? "Готовая работа"
              : "В процессе",
          ) +
          "</div>" +
          select(
            "Прикрепить схему",
            "pattern",
            patterns().map((p) => [p.id, p.title]),
            j.pattern,
            "Без схемы",
          ) +
          select(
            "Использованная пряжа",
            "yarn",
            yarns.map((y) => [y.id, y.brand + " " + y.name]),
            j.yarn,
            "Без пряжи",
          ) +
          input(
            "Теги через запятую",
            "tags",
            "",
            "text",
            'maxlength="150" placeholder="спицы, кардиган"',
          ) +
          finish("Опубликовать"),
      ),
    ];
  }
  if (type === "project-new") {
    const p = pat(id);
    return [
      "Новый проект",
      form(
        "project-new",
        input(
          "Название проекта",
          "title",
          p?.title,
          "text",
          'required maxlength="80" placeholder="Например, мой первый кардиган"',
        ) +
          select(
            "Схема",
            "pattern",
            patterns().map((p) => [p.id, p.title]),
            id,
            "Свободный проект",
          ) +
          select(
            "Пряжа",
            "yarn",
            yarns.map((y) => [y.id, y.brand + " " + y.name]),
            p?.yarn,
            "Выберите пряжу",
          ) +
          textarea("Заметки", "notes", "", 'maxlength="6000"') +
          uploader("Фотография проекта", "cover", "image/*") +
          finish("Создать проект"),
      ),
    ];
  }
  if (type === "project")
    return project(id) ? projectEditor(project(id)) : null;
  if (type === "checkout") {
    const p = pat(id);
    return [
      "Демо-покупка",
      mediaRow("pattern", id, p.img, p.title, profile(p.author).name) +
        specs([
          ["Материал", p.format],
          ["Стоимость", price(p)],
        ]) +
        '<p class="info-line">Это демонстрационная покупка без оплаты. Материал сохранится в вашей библиотеке в этом браузере.</p><div class="form-bottom">' +
        button("buy", "Подтвердить демо-покупку", "btn primary", id) +
        "</div>",
    ];
  }
  if (type === "review")
    return [
      "Отзыв о материале",
      form(
        "review",
        select("Оценка", "rating", ["5", "4", "3", "2", "1"]) +
          textarea("Ваш отзыв", "text", "", 'required maxlength="1500"') +
          finish("Отправить отзыв"),
        id,
      ),
    ];
  if (type === "post-menu") {
    const p = post(id);
    return [
      "Действия с публикацией",
      '<div class="menu-list">' +
        button("comments", I("comment") + "Комментарии", "", id) +
        button("author", I("user") + "Профиль автора", "", p.author) +
        (p.author !== "me"
          ? button(
              "follow",
              I("users") +
                (state.following.includes(p.author)
                  ? "Отписаться"
                  : "Подписаться на автора"),
              "",
              p.author,
            )
          : "") +
        button(
          "save-post",
          I("save") +
            (state.saves.includes(id)
              ? "Убрать из сохранённых"
              : "Сохранить публикацию"),
          "",
          id,
        ) +
        button("share", I("share") + "Поделиться", "", id) +
        "</div>",
    ];
  }
  if (type === "share") {
    const p = post(id),
      url = new URL(location.href);
    url.hash = "post/" + id;
    return [
      "Поделиться публикацией",
      "<h3>" +
        e(p.title) +
        "</h3>" +
        (!seedPosts.some((a) => a.id === id)
          ? '<p class="note">Эта публикация хранится в вашем браузере. Для других устройств можно скопировать текст.</p>'
          : "") +
        input(
          "Ссылка на публикацию",
          "share-url",
          url.href,
          "url",
          "readonly",
        ) +
        '<div class="detail-actions">' +
        button("copy-link", I("link", 16) + "Скопировать ссылку", "btn", id) +
        button("copy-text", "Скопировать текст", "btn", id) +
        "</div>" +
        button(
          "repost",
          I("share", 16) + "Репост в мой профиль",
          "btn soft",
          id,
        ),
    ];
  }
  if (type === "search")
    return [
      "Найти в Клубке",
      '<input id="global-search" class="search-field" aria-label="Поиск" placeholder="Работа, схема, пряжа или автор" autofocus><div class="result-list" id="results">' +
        searchResults() +
        "</div>",
    ];
  if (type === "notifications")
    return [
      "Уведомления",
      mediaRow(
        "pattern",
        "hat",
        pat("hat").img,
        "Шапка «Сирень»",
        "Бесплатная схема от Анны Левиной",
      ) +
        mediaRow(
          "project",
          "j1",
          project("j1")?.img || pat("cardigan").img,
          "Продолжить проект",
          "Открыть дневник кардигана «Облако»",
        ),
    ];
  if (type === "edit-profile")
    return [
      "Редактировать профиль",
      form(
        "edit-profile",
        input(
          "Имя",
          "name",
          state.profile.name,
          "text",
          'required maxlength="60"',
        ) +
          textarea("О себе", "bio", state.profile.bio, 'maxlength="350"') +
          uploader("Новая фотография", "avatar", "image/*") +
          finish("Сохранить"),
      ),
    ];
  if (type === "following-list")
    return [
      "Мои подписки",
      state.following
        .map((k) =>
          mediaRow(
            "author",
            k,
            profile(k).avatar,
            profile(k).name,
            "Автор сообщества",
          ),
        )
        .join("") +
        state.topics
          .map((k) => button("tag", "#" + e(k), "chip c0", k))
          .join("") || empty("Пока нет подписок"),
    ];
  if (type === "followers-list")
    return [
      "Подписчики",
      id !== "me" && state.following.includes(id)
        ? mediaRow(
            "author",
            "me",
            state.profile.avatar,
            state.profile.name,
            "Подписчик",
          )
        : empty("Пока нет подписчиков"),
    ];
  if (type === "material-new")
    return [
      "Опубликовать материал",
      form(
        "material-new",
        input("Название", "title", "", "text", 'required maxlength="100"') +
          textarea("Описание модели", "desc", "", 'required maxlength="2000"') +
          select("Формат", "format", [
            "PDF-инструкция",
            "Видео и платная инструкция",
            "Мастер-класс",
            "Видеокурс",
          ]) +
          input(
            "Цена, ₽ (0 — бесплатно)",
            "price",
            "0",
            "number",
            'min="0" step="1" max="1000000" required',
          ) +
          '<div class="form-grid">' +
          select("Тип изделия", "category", categories) +
          select("Техника", "tech", ["Спицы", "Крючок"]) +
          '</div><div class="form-grid">' +
          select("Сложность", "level", [
            "Начальный",
            "Средний",
            "Продвинутый",
          ]) +
          select("Сезон", "season", [
            "Круглый год",
            "Демисезон",
            "Весна / лето",
            "Осень / зима",
          ]) +
          "</div>" +
          select("Стиль", "style", ["Базовый", "Классика", "Бохо", "Араны"]) +
          select(
            "Рекомендуемая пряжа",
            "yarn",
            yarns.map((y) => [y.id, y.brand + " " + y.name]),
          ) +
          '<div class="form-grid">' +
          input("Размеры", "sizes", "", "text", "required") +
          input(
            "Расход пряжи",
            "amount",
            "",
            "text",
            'required placeholder="300 г"',
          ) +
          "</div>" +
          input("Инструменты", "tools", "", "text", "required") +
          input("Плотность на 10 × 10 см", "gauge", "", "text", "required") +
          textarea(
            "Инструкция, каждый шаг с новой строки",
            "instructions",
            "",
            'maxlength="30000"',
          ) +
          uploader("Фото готового изделия", "cover", "image/*", false, true) +
          uploader("PDF-инструкция", "pdf", ".pdf,application/pdf") +
          uploader("Видеоуроки по порядку", "videos", "video/*", true) +
          finish("Опубликовать"),
      ),
    ];
  return null;
}
function update() {
  render();
  if (dlg.open) drawModal();
}
function changeTab(name, id) {
  if (name === "feed-tab") feedTab = id;
  if (name === "market-tab") marketTab = id;
  if (name === "project-tab") projectTab = id;
  if (name === "profile-tab") profileTab = id;
  if (name === "library-tab") libraryTab = id;
  render();
}
document.addEventListener("click", async (ev) => {
  const el = ev.target.closest("[data-act]");
  if (!el) return;
  const a = el.dataset.act,
    id = el.dataset.id;
  const inModal = dlg.contains(el);
  if (a.endsWith("-tab")) {
    changeTab(a, id);
    return;
  }
  if (a === "close") {
    closeDialog();
    return;
  }
  if (a === "back") {
    modalState = modalHistory.pop();
    drawModal();
    dlg.scrollTop = 0;
    return;
  }
  if (a === "author") {
    closeDialog();
    profileTab = "posts";
    go("profile/" + id);
    return;
  }
  if (a === "tag") {
    topic = id;
    feedTab = "foryou";
    feedFilter = {};
    closeDialog();
    go("feed");
    return;
  }
  if (a === "clear-topic") {
    topic = "";
    render();
    return;
  }
  if (a === "subscribe-topic") {
    toggle("topics", id);
    render();
    return;
  }
  if (a === "clear-filter" || a === "reset-feed") {
    feedFilter = {};
    if (a === "reset-feed") {
      topic = "";
      feedTab = "foryou";
    }
    render();
    return;
  }
  if (a === "reset-catalog" && view === "patterns" && arg === "winter") {
    libraryTab = "all";
    go("patterns");
    return;
  }
  if (a === "reset-catalog") {
    catalogFilter = {};
    searchQuery = "";
    marketTab = "all";
    libraryTab = "all";
    render();
    return;
  }
  if (a === "like") {
    toggle("likes", id);
    update();
    return;
  }
  if (a === "save-post" || a === "save-pattern") {
    const key = a === "save-post" ? "saves" : "savedPatterns";
    toggle(key, id);
    update();
    toast(
      state[key].includes(id)
        ? "Сохранено в профиле"
        : "Удалено из сохранённых",
    );
    return;
  }
  if (a === "follow") {
    toggle("following", id);
    update();
    toast(
      state.following.includes(id)
        ? "Вы подписались на автора"
        : "Подписка отменена",
    );
    return;
  }
  if (a === "comments") {
    if (modalState?.type !== "post" || modalState?.id !== id)
      openModal("post", id);
    $("#comments-title")?.scrollIntoView({ block: "center" });
    dlg.querySelector("[name=text]")?.focus({ preventScroll: true });
    return;
  }
  if (a === "tile-color") {
    selectedYarnColors.set(id, Number(el.dataset.color));
    render();
    main
      .querySelector(
        `[data-act="tile-color"][data-id="${CSS.escape(id)}"][data-color="${el.dataset.color}"]`,
      )
      ?.focus({ preventScroll: true });
    return;
  }
  if (a === "yarn-color") {
    modalState.extra = Number(id);
    selectedYarnColors.set(modalState.id, Number(id));
    update();
    dlg
      .querySelector('[data-act="yarn-color"][aria-pressed="true"]')
      ?.focus({ preventScroll: true });
    return;
  }
  if (a === "buy") {
    const p = pat(id);
    if (!p || !p.price || state.purchases.includes(id)) return;
    state.purchases.push(id);
    save();
    render();
    openModal("pattern", id);
    toast("Материал добавлен в вашу библиотеку");
    return;
  }
  if (a === "copy-link" || a === "copy-text") {
    const p = post(id),
      val =
        a === "copy-link"
          ? dlg.querySelector("[name=share-url]").value
          : p.title + "\n\n" + p.body;
    try {
      await navigator.clipboard.writeText(val);
      toast("Скопировано");
    } catch {
      const box = document.createElement("textarea");
      box.value = val;
      dlg.querySelector(".dialog-body").append(box);
      box.select();
      toast("Выделенный текст можно скопировать");
    }
    return;
  }
  if (a === "repost") {
    const orig = post(id);
    if (state.posts.some((p) => p.repost === id)) {
      toast("Репост уже есть в вашем профиле");
      return;
    }
    state.posts.unshift({
      ...orig,
      id: uid("p"),
      author: "me",
      repost: id,
      created: Date.now(),
      likes: 0,
    });
    save();
    closeDialog();
    render();
    toast("Репост опубликован в профиле");
    return;
  }
  if (a === "notifications") {
    state.read = true;
    save();
    header();
  }
  openModal(a, id, null, inModal);
});
document.addEventListener("input", (ev) => {
  if (ev.target.id === "global-search")
    $("#results").innerHTML = searchResults(ev.target.value);
  if (ev.target.id === "catalog-search") {
    searchQuery = ev.target.value;
    const pos = ev.target.selectionStart;
    render();
    const search = $("#catalog-search");
    search.focus();
    search.setSelectionRange(pos, pos);
  }
  if (ev.target.name === "progress" && $("#progress-output"))
    $("#progress-output").textContent = ev.target.value + "%";
});
document.addEventListener("change", (ev) => {
  const sel = ev.target;
  if (sel.name === "stage") {
    const f = sel.closest("form");
    const done = f.querySelectorAll('input[name="stage"]:checked').length * 25;
    f.elements.progress.value = done;
    $("#progress-output").textContent = done + "%";
    return;
  }
  if (sel.name !== "pattern" || !sel.value) return;
  const p = pat(sel.value);
  const f = sel.closest("form");
  if (!p || !f) return;
  if (f.elements.yarn) f.elements.yarn.value = p.yarn;
  if (f.elements.tech) f.elements.tech.value = p.tech;
  if (f.dataset.form === "project-new" && !f.elements.title.value)
    f.elements.title.value = p.title;
});
document.addEventListener("submit", async (ev) => {
  const f = ev.target.closest("[data-form]");
  if (!f) return;
  ev.preventDefault();
  const n = f.dataset.form,
    id = f.dataset.id,
    fd = new FormData(f),
    v = (k) => String(fd.get(k) || "").trim(),
    file = (k) => fd.get(k),
    btn = ev.submitter;
  if (btn) btn.disabled = true;
  const err = f.querySelector(".err");
  try {
    if (n === "feed-filter") {
      feedFilter = {
        tech: v("tech"),
        kind: v("kind"),
        saved: !!fd.get("saved"),
      };
      closeDialog();
      render();
      return;
    }
    if (n === "catalog-filter") {
      catalogFilter = Object.fromEntries(fd.entries());
      closeDialog();
      render();
      return;
    }
    if (n === "comment") {
      if (!v("text")) throw Error("Введите комментарий.");
      (state.comments[id] ||= []).push({ author: "me", text: v("text") });
      save();
      update();
      $("#comments-title")?.scrollIntoView({ block: "center" });
      return;
    }
    if (n === "review") {
      if (!v("text")) throw Error("Напишите отзыв.");
      state.reviews[id] = [{ rating: Number(v("rating")), text: v("text") }];
      save();
      openModal("pattern", id);
      toast("Отзыв сохранён");
      return;
    }
    if (n === "compose") {
      const p = pat(v("pattern")),
        j = modalState.extra || {};
      const uploaded = await putFile(file("media"), "media");
      if (!uploaded && !p && !j.img)
        throw Error("Добавьте фото, видео или выберите схему для обложки.");
      if (!v("title") || !v("body"))
        throw Error("Укажите название и описание работы.");
      state.posts.unshift({
        id: uid("p"),
        author: "me",
        title: v("title"),
        body: v("body"),
        pattern: p?.id || "",
        yarn: v("yarn"),
        kind: v("kind"),
        tech: v("tech"),
        img: uploaded || j.img || p.img,
        video: uploaded && file("media").type.startsWith("video/"),
        tags: [
          ...new Set(
            v("tags")
              .split(/[,\s#]+/)
              .map((t) => t.toLowerCase())
              .filter(Boolean),
          ),
        ].slice(0, 8),
        likes: 0,
        created: Date.now(),
      });
      save();
      closeDialog();
      feedTab = "foryou";
      topic = "";
      feedFilter = {};
      go("feed");
      toast("Публикация добавлена в ленту");
      return;
    }
    if (n === "project-new") {
      if (!v("title")) throw Error("Введите название проекта.");
      const p = pat(v("pattern")),
        y = yarn(v("yarn")),
        cover = await putFile(file("cover"), "image");
      const j = {
        id: uid("j"),
        title: v("title"),
        pattern: p?.id || "",
        yarn: y?.id || "",
        notes: v("notes"),
        img: cover || p?.img || y?.img || "assets/green-yarn.webp",
        progress: 0,
        hours: 0,
        grams: 0,
        photos: [],
      };
      state.projects.unshift(j);
      save();
      closeDialog();
      projectTab = "all";
      if (view === "projects") render();
      else go("projects");
      toast("Проект создан");
      return;
    }
    if (n === "project-edit") {
      if (!v("title")) throw Error("Введите название проекта.");
      const j = project(id),
        added = [];
      for (const image of fd.getAll("photos")) {
        const k = await putFile(image, "image");
        if (k) added.push(k);
      }
      Object.assign(j, {
        title: v("title"),
        pattern: v("pattern"),
        yarn: v("yarn"),
        hours: Number(v("hours")),
        grams: Number(v("grams")),
        notes: v("notes"),
        progress: Number(v("progress")),
        stages: fd.getAll("stage"),
        photos: [...(j.photos || []), ...added],
      });
      save();
      render();
      if (btn?.value === "publish") {
        openModal("compose", "", { ...j, img: j.photos.at(-1) || j.img });
        return;
      }
      closeDialog();
      toast("Проект сохранён");
      return;
    }
    if (n === "edit-profile") {
      if (!v("name")) throw Error("Укажите имя.");
      const avatar = await putFile(file("avatar"), "image");
      state.profile = {
        name: v("name"),
        bio: v("bio"),
        avatar: avatar || state.profile.avatar,
      };
      save();
      closeDialog();
      render();
      toast("Профиль обновлён");
      return;
    }
    if (n === "material-new") {
      const vs = fd.getAll("videos").filter((v) => v.size),
        format = v("format");
      if (
        (format === "PDF-инструкция" ||
          format === "Видео и платная инструкция") &&
        !file("pdf")?.size
      )
        throw Error("Для этого формата прикрепите PDF-инструкцию.");
      if (
        ["Видеокурс", "Видео и платная инструкция"].includes(format) &&
        !vs.length
      )
        throw Error("Для этого формата добавьте видеоурок.");
      if (format === "Видео и платная инструкция" && Number(v("price")) <= 0)
        throw Error("Укажите цену подробной инструкции.");
      if (!v("instructions") && !file("pdf")?.size && !vs.length)
        throw Error("Добавьте шаги, PDF или видеоурок.");
      const cover = await putFile(file("cover"), "image"),
        pdf = await putFile(file("pdf"), "pdf"),
        ls = [];
      for (const vid of vs)
        ls.push({
          title: vid.name.replace(/\.[^.]+$/, ""),
          file: await putFile(vid, "video"),
        });
      const p = {
        id: uid("pattern"),
        author: "me",
        img: cover,
        pdf,
        lessons: ls,
        price: Number(v("price")),
      };
      for (const k of [
        "title",
        "desc",
        "format",
        "category",
        "tech",
        "level",
        "season",
        "style",
        "yarn",
        "sizes",
        "amount",
        "tools",
        "gauge",
        "instructions",
      ])
        p[k] = v(k);
      state.patterns.unshift(p);
      save();
      closeDialog();
      marketTab = "all";
      searchQuery = "";
      catalogFilter = {};
      if (view === "market") render();
      else go("market");
      toast("Материал опубликован");
      return;
    }
  } catch (ex) {
    if (err)
      err.textContent =
        ex.name === "QuotaExceededError"
          ? "В хранилище браузера закончилось место."
          : ex.message || "Не удалось сохранить изменения.";
  } finally {
    if (btn) btn.disabled = false;
  }
});
dlg.addEventListener("click", (ev) => {
  if (ev.target === dlg) {
    const r = dlg.getBoundingClientRect();
    if (
      ev.clientX < r.left ||
      ev.clientX > r.right ||
      ev.clientY < r.top ||
      ev.clientY > r.bottom
    )
      closeDialog();
  }
});
dlg.addEventListener("cancel", () => {
  modalState = null;
  modalHistory = [];
});
window.addEventListener("hashchange", route);
window.addEventListener("storage", (ev) => {
  if (ev.key === "klubok.v1" && !dlg.open) location.reload();
});
try {
  await initMedia();
} catch {}
route();
