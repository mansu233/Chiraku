// Birthdays: day and month are enough. Saved with the person's family settings
import { tr, lang } from "./lang.js";
import { el, today, editBox } from "./ui.js";

const leap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const two = (n) => String(n).padStart(2, "0");

// 29 February is celebrated on 28 February in other years
export function isBirthday(birthday, date = today()) {
  if (!birthday || !birthday.day || !birthday.month) return false;
  let md = two(birthday.month) + "-" + two(birthday.day);
  if (md === "02-29" && !leap(Number(date.slice(0, 4)))) md = "02-28";
  return date.slice(5) === md;
}

const monthName = (m) => new Date(2024, m - 1, 1, 12).toLocaleDateString(lang === "ml" ? "ml-IN" : "en-GB", { month: "long" });

// Three boxes to fill in: used when adding a child and when changing a birthday
export function birthdayFields(value = {}) {
  const numbers = (n) => Array.from({ length: n }, (_, i) => [String(i + 1), String(i + 1), true]);
  return [
    { key: "day", label: "Day", type: "select", value: String(value.day || ""), options: [["", "—", true], ...numbers(31)] },
    { key: "month", label: "Month", type: "select", value: String(value.month || ""), options: [["", "—", true], ...Array.from({ length: 12 }, (_, i) => [String(i + 1), monthName(i + 1), true])] },
    { key: "year", label: "Year (optional)", value: value.year ? String(value.year) : "", max: 4 }
  ];
}

// Returns { birthday } or { problem }. Empty day and month means no birthday
export function readBirthday({ day, month, year }) {
  if (!day && !month && !year) return { birthday: null };
  const d = Number(day), m = Number(month), y = year ? Number(year) : 0;
  if (!d || !m || d > new Date(y || 2024, m, 0).getDate()) return { problem: "Please choose a correct day and month." };
  if (year && !(y >= 1900 && y <= Number(today().slice(0, 4)))) return { problem: "Please check the year, or leave it empty." };
  return { birthday: y ? { day: d, month: m, year: y } : { day: d, month: m } };
}

export function editBirthday(host, value, save) {
  editBox(host, "🎂 Birthday", birthdayFields(value || {}), (v) => {
    const { birthday, problem } = readBirthday(v);
    if (problem) return problem;
    save(birthday);
  });
}

export function balloons(text, small) {
  const card = el("div", "", "card center birthdayCard");
  card.append(el("p", "🎈🎂🎈", "bigStar"), el("h3", text));
  if (small) card.append(el("p", small));
  return card;
}
