// One look for every page: Morning sky (default), Night sky or Paper. Remembered for each person on this phone
export const THEMES = ["morning", "night", "paper"];
export const THEME_NAMES = { morning: "🌅 Morning sky", night: "🌙 Night sky", paper: "📄 Paper" };
const BAR = { morning: "#e9785c", night: "#0d1650", paper: "#8a5a33" };
let person = "";
let now = "morning";

const key = () => "chiraku-look:" + person;
export const currentTheme = () => now;

function apply(name) {
  now = THEMES.includes(name) ? name : "morning";
  document.documentElement.dataset.look = now;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = BAR[now];
}
export function usePerson(id) {
  person = id;
  let saved = "";
  try { saved = localStorage.getItem(key()); } catch { /* storage blocked */ }
  apply(saved);
}
export function setTheme(name) {
  apply(name);
  try { localStorage.setItem(key(), now); } catch { /* storage blocked */ }
}
