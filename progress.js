// Marks, the growing bird and diagrams for a week, a month or a year. Marks only add up
import { tr, lang } from "./lang.js";
import { el, button, today } from "./ui.js";
import { PILLARS } from "./habits.js";
import { ikigaiMarks } from "./ikigai.js";
import { optionsOf, beatText, notesCard, parentCards, optionsCard } from "./encourage.js";
import { examsCard } from "./exams.js";
import { isBirthday } from "./birthday.js";
import { mainMax } from "./steps.js";

const BONUS_MAX = 25;       // today's tasks, 5 each
const JAR = 30;
const won = (x) => x === "A" || x === "B";

export function marks(date, { days, tasks, journal, steps }) {
  const day = days[date] || {};
  const parts = {
    habits: Object.values(day.done || {}).filter(won).length * 10,
    ikigai: ikigaiMarks(day),
    diary: journal.some((j) => j.date === date) ? 5 : 0,
    calm: day.calm ? 5 : 0,
    goals: day.goals ? 5 : 0,
    bonus: Math.min(5, tasks.filter((t) => t.done && today(t.doneAt || t.createdAt) === date).length) * 5
  };
  Object.keys(parts).forEach((key) => { if (steps && !steps.includes(key === "bonus" ? "tasks" : key)) parts[key] = 0; }); // hidden steps give nothing
  const main = parts.habits + parts.ikigai + parts.diary + parts.calm + parts.goals;
  return { ...parts, main, total: main + parts.bonus };
}

export const shift = (date, by) => today(new Date(date + "T12:00:00").getTime() + by * 86400000);
// A week runs from Saturday to Friday
export const weekStart = (date) => shift(date, -((new Date(date + "T12:00:00").getDay() + 1) % 7));
const span = (first, last) => {
  const list = [];
  for (let date = first; date <= last; date = shift(date, 1)) list.push(date);
  return list;
};
const total = (first, last, data) => span(first, last).reduce((n, date) => n + marks(date, data).total, 0);
export const weekTotal = (data, start = weekStart(today())) => total(start, shift(start, 6), data);

const WING = "M82 418C62 262 176 112 448 82C446 128 416 160 366 170C398 176 416 176 430 172C416 222 372 252 312 254C340 266 356 268 372 266C350 312 306 338 248 332C270 348 286 352 298 352C254 408 176 432 82 418Z";
const wing = (x, y, s, turn, colour) => `<path transform="translate(${x} ${y}) rotate(${turn}) scale(${s})" fill="${colour}" d="${WING}"/>`;
const eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#17335c"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.35}" fill="#fff"/>`;
const beak = (x, y, s) => `<path d="M${x} ${y - s}L${x + s * 2} ${y}L${x} ${y + s}Z" fill="#ffb020"/>`;
const feet = (x, y) => `<path d="M${x} ${y}v7m-4 0h8M${x + 14} ${y}v7m-4 0h8" stroke="#ffb020" stroke-width="3" fill="none" stroke-linecap="round"/>`;
const star = (x, y, r) => `<path transform="translate(${x} ${y}) scale(${r / 10})" fill="#ffd23f" d="M0-10L2.9-3.1 10-3.1 4.3 1.5 6.2 8.5 0 4.3-6.2 8.5-4.3 1.5-10-3.1-2.9-3.1Z"/>`;

// marks needed in a week, English name, picture
export const BIRDS = [
  [0, "Chick", `<circle cx="50" cy="57" r="20" fill="#fff"/>${eye(44, 53, 3.4)}${eye(57, 53, 3.4)}<path d="M46 60h9l-4.5 6z" fill="#ffb020"/><path d="M46 38q2-9 8-8q-4 3-3 8" fill="#fff"/><path d="M22 68q28 16 56 0q-4 20-28 20t-28-20z" fill="#c9986b"/><path d="M27 74q22 10 46 0M33 81q18 6 34 0" stroke="#8a5a33" stroke-width="2" fill="none"/>`],
  [120, "Growing bird", `${feet(40, 74)}<path d="M26 58q-12-2-14-14q12 2 20 6z" fill="#fff"/><ellipse cx="47" cy="56" rx="24" ry="20" fill="#fff"/><circle cx="62" cy="40" r="15" fill="#fff"/>${eye(66, 38, 3.2)}${beak(75, 43, 4.5)}${wing(29, 43, 0.065, 8, "#9fd0f8")}`],
  [240, "Strong bird", `${feet(42, 76)}<path d="M28 64L6 70l6-10-10-4 26-4z" fill="#fff"/><ellipse cx="48" cy="59" rx="27" ry="19" fill="#fff"/><circle cx="68" cy="43" r="15" fill="#fff"/>${eye(72, 40, 3.2)}${beak(81, 46, 5)}${wing(16, 13, 0.12, 0, "#8cc6f6")}`],
  [360, "Chiraku", `<path d="M30 66L6 82l4-14-9-3 25-10z" fill="#fff"/><path d="M22 62q20-18 50-12q8-14 20-9q6 4 4 12q-10 22-38 22q-22 1-36-13z" fill="#fff"/>${eye(86, 49, 2.8)}${beak(95, 54, 3.5)}${wing(2, -6, 0.16, -4, "#fff")}${star(16, 18, 8)}${star(84, 18, 5)}`]
];

// With fewer steps there are fewer marks to win, so the bird needs fewer too
export const needed = (i, steps) => Math.round(BIRDS[i][0] * mainMax(steps) / 60);
export const grade = (points, steps) => BIRDS.reduce((best, b, i) => (points >= needed(i, steps) ? i : best), 0);

// A party hat, placed on each bird's head
const HATS = [[50, 37], [61, 27], [68, 30], [86, 41]];
export const hat = (number) => {
  const [x, y] = HATS[number];
  return `<path d="M${x - 10} ${y}L${x + 2} ${y - 24}L${x + 12} ${y}Z" fill="#ff5d8f"/><path d="M${x - 5} ${y - 10}L${x + 8} ${y - 9}" stroke="#ffd23f" stroke-width="3"/><circle cx="${x + 2}" cy="${y - 25}" r="3.5" fill="#ffd23f"/>`;
};

export function bird(number, className, party) {
  const node = el("div", "", "bird " + (className || ""));
  node.setAttribute("role", "img");
  node.setAttribute("aria-label", tr(BIRDS[number][1]));
  node.innerHTML = `<svg viewBox="-2 -2 104 104">${BIRDS[number][2]}${party ? hat(number) : ""}</svg>`; // fixed pictures only
  return node;
}

function ring(value, max) {
  const node = el("div", "", "ring");
  node.style.setProperty("--part", Math.min(100, value / max * 100) + "%");
  node.append(el("span", value + "/" + max));
  return node;
}

function line(label, value, max, className) {
  const node = el("div", "", "meter " + (className || ""));
  const track = el("div", "", "track");
  const fill = el("i");
  fill.style.width = Math.min(100, value / max * 100) + "%";
  track.append(fill);
  node.append(el("span", label), el("small", value + "/" + max), track);
  return node;
}

const title = (name) => (name ? tr("{name}'s progress", { name }) : tr("My Progress"));

// The small card on Home
export function miniProgress(data, name, open, party) {
  const now = marks(today(), data);
  const points = weekTotal(data);
  const node = button("", open, "card mini");
  const text = el("span", "", "miniText");
  text.append(el("strong", tr(BIRDS[grade(points, data.steps)][1])), el("small", tr("This week: {n} marks", { n: points })), el("small", title(name) + " ›"));
  node.append(bird(grade(points, data.steps), "small", party), text, ring(now.main, mainMax(data.steps)));
  return node;
}

// ---- week, month and year ----
const iso = (y, m, d) => today(new Date(y, m, d, 12).getTime());
const LOCALE = () => (lang === "ml" ? "ml-IN" : "en-GB");

// A period: its first and last day, and the bars inside it
function period(kind, back) {
  const now = new Date(today() + "T12:00:00");
  const y = now.getFullYear(), m = now.getMonth();
  if (kind === "week") {
    const first = shift(weekStart(today()), -7 * back);
    return { first, last: shift(first, 6), bars: span(first, shift(first, 6)).map((d) => [new Date(d + "T12:00:00").toLocaleDateString(LOCALE(), { weekday: "narrow" }), d, d]) };
  }
  if (kind === "month") {
    const first = iso(y, m - back, 1), last = iso(y, m - back + 1, 0);
    const bars = [];
    for (let from = first; from <= last; from = shift(from, 7)) {
      const to = shift(from, 6) < last ? shift(from, 6) : last;
      bars.push([Number(from.slice(8)) + "–" + Number(to.slice(8)), from, to]);
    }
    return { first, last, bars };
  }
  const year = y - back;
  return { first: iso(year, 0, 1), last: iso(year, 11, 31), bars: Array.from({ length: 12 }, (_, i) =>
    [new Date(year, i, 1).toLocaleDateString(LOCALE(), { month: "narrow" }), iso(year, i, 1), iso(year, i + 1, 0)]) };
}

// Daily average, counting from the first day that ever had marks. null if the period is before that
function average({ first, last }, data, since) {
  const from = first > since ? first : since;
  const to = last < today() ? last : today();
  if (!since || from > to) return null;
  return Math.round(total(from, to, data) / span(from, to).length * 10) / 10;
}

function periodCard(data, view, redraw) {
  const card = el("div", "", "card");
  const tabs = el("div", "", "chips");
  [["week", "Week"], ["month", "Month"], ["year", "Year"]].forEach(([kind, label]) => {
    const tab = button(tr(label), () => { view.period = kind; redraw(); }, "chip" + (view.period === kind ? " picked" : ""));
    tab.setAttribute("aria-pressed", view.period === kind);
    tabs.append(tab);
  });
  const now = period(view.period, 0);
  const values = now.bars.map(([, from, to]) => total(from, to, data));
  const top = Math.max(...values, 1);
  const bars = el("div", "", "bars");
  now.bars.forEach(([label, from, to], i) => {
    const column = el("div", "", from <= today() && today() <= to ? "now" : "");
    const bar = el("i");
    bar.style.height = Math.round(values[i] / top * 100) + "px";
    column.append(el("small", values[i] ? String(values[i]) : ""), bar, el("small", label));
    bars.append(column);
  });
  card.append(tabs, bars, el("p", tr("Total: {n} marks", { n: total(now.first, now.last, data) })));

  // Improvement: only compared with your own past
  const dates = [...Object.keys(data.days), ...data.journal.map((j) => j.date), ...data.tasks.filter((t) => t.done).map((t) => today(t.doneAt || t.createdAt))];
  const since = dates.filter((d) => d && d <= today() && marks(d, data).total).sort()[0];
  const mine = average(now, data, since), before = average(period(view.period, 1), data, since);
  if (mine !== null) card.append(el("p", tr("Daily average: {n}", { n: mine })));
  if (before === null) card.append(el("small", tr("Nothing earlier to compare with yet.")));
  else {
    card.append(el("small", tr("Before: {n} a day", { n: before })));
    if (mine > before) card.append(el("p", tr("📈 Up by {n} a day. Well done!", { n: mine - before }), "note"));
  }
  return card;
}

// ctx: { name, kids, mode, reading, family, exams, view, redraw, actions }
export function progressPage(data, ctx) {
  const { kids, mode, reading, family, view, redraw, actions } = ctx;
  const options = optionsOf(family, mode);
  const start = weekStart(today());
  const points = weekTotal(data);
  const level = grade(points, data.steps);
  const max = mainMax(data.steps);
  const on = (key) => !data.steps || data.steps.includes(key);
  const nodes = [el("h2", title(ctx.name))];

  const head = el("div", "", "card center");
  head.append(bird(level, kids ? "huge" : "large", isBirthday(family.birthday)), el("h3", tr(BIRDS[level][1])), el("p", tr("This week: {n} marks", { n: points })));
  if (kids && points) head.append(el("p", tr("🎉 Well done, little bird!")));
  if (options.beat) { const beat = beatText(data); if (beat) head.append(el("p", beat, "note")); }
  if (level < BIRDS.length - 1) head.append(el("small", tr("{n} more marks and your bird grows", { n: needed(level + 1, data.steps) - points })));
  const stages = el("div", "", "stages");
  BIRDS.forEach((b, i) => {
    const item = el("div", "", i === level ? "now" : "");
    item.append(bird(i), el("small", tr(b[1])), el("small", needed(i, data.steps) + "+"));
    stages.append(item);
  });
  head.append(stages, button(tr("📤 Share"), () => actions.share(false)));
  if (options.cert && level === BIRDS.length - 1) head.append(button(tr("🏅 Share certificate"), () => actions.share(true), "plain"));
  nodes.push(head);
  if (reading) nodes.push(...parentCards(data, ctx));

  const now = marks(today(), data);
  const todayCard = el("div", "", "card center");
  todayCard.append(el("h3", tr("Today")), ring(now.main, max));
  if (now.bonus) todayCard.append(el("p", tr("+ {n} bonus from tasks", { n: now.bonus })));
  [["habits", "My 4–4–1", 40], ["ikigai", "Ikigai", 5], ["diary", "Diary", 5], ["calm", "Calm minute", 5], ["goals", "Goals viewed", 5]]
    .forEach(([key, label, of]) => { if (on(key)) todayCard.append(line(tr(label), now[key], of)); });
  if (on("tasks")) todayCard.append(line(tr("Tasks (bonus)"), now.bonus, BONUS_MAX, "bonus"));
  nodes.push(todayCard, periodCard(data, view, redraw));
  if (options.note) { const notes = notesCard(data, start); if (notes) nodes.push(notes); }

  const areas = el("div", "", "card");
  areas.append(el("h3", tr("4 areas: days this week")));
  PILLARS.forEach((p) => {
    const count = span(start, shift(start, 6)).filter((d) => won(((data.days[d] || {}).done || {})[p[0]])).length;
    areas.append(line(p[1] + " " + tr(kids ? p[3] : p[2]), count, 7, p[0]));
  });
  if (on("habits")) nodes.push(areas);
  nodes.push(jar(data.days, kids));

  if (options.exams) nodes.push(examsCard(ctx.exams, reading || mode === "adult", actions));

  const past = [];
  for (let i = 1; i <= 8; i++) {
    const first = shift(start, -7 * i);
    const sum = weekTotal(data, first);
    if (sum) past.push([first, sum]);
  }
  if (past.length) {
    const card = el("div", "", "card");
    card.append(el("h3", tr("Past weeks")));
    past.forEach(([first, sum]) => {
      const row = el("div", "", "pastWeek");
      row.append(bird(grade(sum, data.steps), "tiny"), el("span", first), el("strong", String(sum)));
      card.append(row);
    });
    nodes.push(card);
  }

  // A child cannot change the options; a parent does it from "Read entries"
  if (reading || mode === "adult") nodes.push(optionsCard(ctx));

  const how = el("details", "", "card");
  how.append(el("summary", tr("How marks work")),
    el("p", tr("Main marks, 60 a day: 4–4–1 Plan A or B 10 each, Ikigai ½ for each rule, Diary 5, Calm minute 5, View my goals 5.")),
    ...(max === 60 ? [] : [el("p", tr("Your steps add up to {n} marks a day, and the bird levels are adjusted to match.", { n: max }))]),
    el("p", tr("Bonus: 5 for each finished task, up to 25. A skip takes nothing away. A new week starts on Saturday.")));
  nodes.push(how);
  return nodes;
}

// Every Plan A, Plan B or day of Ikigai is one vote for who you are becoming. The jar never empties by itself
function jar(days, kids) {
  const votes = Object.values(days).reduce((n, d) => n + Object.values(d.done || {}).filter(won).length + (d.ikigai ? 1 : 0), 0);
  const full = Math.floor(votes / JAR);
  const inside = votes && votes % JAR === 0 ? JAR : votes % JAR;
  const node = el("div", "", "card jarBox");
  const glass = el("div", "", "jar");
  glass.setAttribute("aria-hidden", "true");
  for (let i = 0; i < inside; i++) glass.append(el("span", kids ? "⭐" : "", kids ? "" : "bead"));
  node.append(glass, el("p", tr(kids ? "⭐ Stars in my jar: {n}" : "🫙 Identity votes: {n}", { n: votes })));
  if (full) node.append(el("small", tr("🏆 Jars filled: {n}", { n: full })));
  return node;
}
