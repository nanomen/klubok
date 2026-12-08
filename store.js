import { initialProjects, initialComments } from "./data.js";
const fresh = {
  profile: {
    name: "Алиса Морозова",
    bio: "Вяжу для себя и близких. Люблю натуральную пряжу и спокойные цвета.",
    avatar: "assets/me.jpg",
  },
  likes: [],
  saves: [],
  savedPatterns: [],
  purchases: [],
  following: ["anna"],
  topics: [],
  posts: [],
  patterns: [],
  projects: initialProjects,
  comments: initialComments,
  reviews: {},
  read: false,
  joined: Date.now(),
};
let previous = {};
try {
  previous = JSON.parse(localStorage.getItem("klubok.v1") || "{}");
} catch {}
export const state = { ...structuredClone(fresh), ...previous };
export function save() {
  localStorage.setItem("klubok.v1", JSON.stringify(state));
}
export function toggle(key, id) {
  const items = state[key];
  state[key] = items.includes(id)
    ? items.filter((k) => k !== id)
    : [...items, id];
  save();
}
export const uid = (prefix) => prefix + "-" + crypto.randomUUID();
let db;
const urls = new Map();
export async function initMedia() {
  if (!window.indexedDB) return;
  db = await new Promise((resolve, reject) => {
    const req = indexedDB.open("klubok-media", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("files");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  await new Promise((resolve, reject) => {
    const tx = db.transaction("files");
    const cur = tx.objectStore("files").openCursor();
    cur.onsuccess = () => {
      const c = cur.result;
      if (c) {
        urls.set(c.key, URL.createObjectURL(c.value));
        c.continue();
      }
    };
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}
export async function putFile(file, kind) {
  if (!file || !file.size) return "";
  if (!db)
    throw Error("Хранилище недоступно. Разрешите хранение данных в браузере.");
  const ok =
    kind === "pdf"
      ? file.type === "application/pdf"
      : kind === "media"
        ? /^(image|video)\//.test(file.type)
        : file.type.startsWith(kind + "/");
  if (!ok) throw Error("Выберите файл подходящего формата.");
  const key = uid("media");
  await new Promise((resolve, reject) => {
    const tx = db.transaction("files", "readwrite");
    tx.objectStore("files").put(file, key);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(Error("Недостаточно места для файла."));
  });
  urls.set(key, URL.createObjectURL(file));
  return key;
}
export const src = (key) =>
  urls.get(key) ||
  (/^(assets|materials)\/[\w.-]+$/.test(key || "")
    ? key
    : "assets/green-yarn.webp");
