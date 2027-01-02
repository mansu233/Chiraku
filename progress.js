// Marks, the growing bird and simple diagrams. Marks only add up: nothing is ever taken away for a skip
import { tr, lang } from "./lang.js";
import { el, button, today } from "./ui.js";
import { PILLARS } from "./habits.js";
import { ikigaiMarks } from "./ikigai.js";

const DAY_MAX = 75;
const JAR = 30;
const won = (x) => x === "A" || x === "B";

// Plan A or B 10 each, finished task 5 each (up to 5 a day), each Ikigai rule ½, diary 5
export function marks(date, { days, tasks, journal }) {
  const day = days[date] || {};
  const parts = {
    habits: Object.values(day.done || {}).filter(won).length * 10,
    tasks: Math.min(5, tasks.filter((t) => t.done && today(t.doneAt || t.createdAt) === date).length) * 5,
    ikigai: ikigaiMarks(day),
    diary: journal.some((j) => j.date === date) ? 5 : 0
  };
  return { ...parts, total: parts.habits + parts.tasks + parts.ikigai + parts.diary };
}

const shift = (date, by) => today(new Date(date + "T12:00:00").getTime() + by * 86400000);
// A week runs from Saturday to Friday
const weekStart = (date) => shift(date, -((new Date(date + "T12:00:00").getDay() + 1) % 7));
const week = (start, data) => Array.from({ length: 7 }, (_, i) => {
  const date = shift(start, i);
  return { date, ...marks(date, data) };
});
const sum = (list) => list.reduce((total, d) => total + d.total, 0);

const WING = "M82 418C62 262 176 112 448 82C446 128 416 160 366 170C398 176 416 176 430 172C416 222 372 252 312 254C340 266 356 268 372 266C350 312 306 338 248 332C270 348 286 352 298 352C254 408 176 432 82 418Z";
const wing = (x, y, s, turn, colour) => `<path transform="translate(${x} ${y}) rotate(${turn}) scale(${s})" fill="${colour}" d="${WING}"/>`;
const eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#17335c"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.35}" fill="#fff"/>`;
const beak = (x, y, s) => `<path d="M${x} ${y - s}L${x + s * 2} ${y}L${x} ${y + s}Z" fill="#ffb020"/>`;
const feet = (x, y) => `<path d="M${x} ${y}v7m-4 0h8M${x + 14} ${y}v7m-4 0h8" stroke="#ffb020" stroke-width="3" fill="none" stroke-linecap="round"/>`;
const star = (x, y, r) => `<path transform="translate(${x} ${y}) scale(${r / 10})" fill="#ffd23f" d="M0-10L2.9-3.1 10-3.1 4.3 1.5 6.2 8.5 0 4.3-6.2 8.5-4.3 1.5-10-3.1-2.9-3.1Z"/>`;

// points needed in a week, English name, picture
export const BIRDS = [
  [0, "Chick", `<circle cx="50" cy="57" r="20" fill="#fff"/>${eye(44, 53, 3.4)}${eye(57, 53, 3.4)}<path d="M46 60h9l-4.5 6z" fill="#ffb020"/><path d="M46 38q2-9 8-8q-4 3-3 8" fill="#fff"/><path d="M22 68q28 16 56 0q-4 20-28 20t-28-20z" fill="#c9986b"/><path d="M27 74q22 10 46 0M33 81q18 6 34 0" stroke="#8a5a33" stroke-width="2" fill="none"/>`],
  [150, "Growing bird", `${feet(40, 74)}<path d="M26 58q-12-2-14-14q12 2 20 6z" fill="#fff"/><ellipse cx="47" cy="56" rx="24" ry="20" fill="#fff"/><circle cx="62" cy="40" r="15" fill="#fff"/>${eye(66, 38, 3.2)}${beak(75, 43, 4.5)}${wing(29, 43, 0.065, 8, "#9fd0f8")}`],
  [300, "Strong bird", `${feet(42, 76)}<path d="M28 64L6 70l6-10-10-4 26-4z" fill="#fff"/><ellipse cx="48" cy="59" rx="27" ry="19" fill="#fff"/><circle cx="68" cy="43" r="15" fill="#fff"/>${eye(72, 40, 3.2)}${beak(81, 46, 5)}${wing(16, 13, 0.12, 0, "#8cc6f6")}`],
  [450, "Chiraku", `<path d="M30 66L6 82l4-14-9-3 25-10z" fill="#fff"/><path d="M22 62q20-18 50-12q8-14 20-9q6 4 4 12q-10 22-38 22q-22 1-36-13z" fill="#fff"/>${eye(86, 49, 2.8)}${beak(95, 54, 3.5)}${wing(2, -6, 0.16, -4, "#fff")}${star(16, 18, 8)}${star(84, 18, 5)}`]
];

const grade = (total) => BIRDS.reduce((best, b, i) => (total >= b[0] ? i : best), 0);

function bird(number, className) {
  const node = el("div", "", "bird " + (className || ""));
  node.setAttribute("role", "img");
  node.setAttribute("aria-label", tr(BIRDS[number][1]));
  node.innerHTML = `<svg viewBox="-2 -2 104 104">${BIRDS[number][2]}</svg>`; // fixed pictures only
  return node;
}

function ring(total) {
  const node = el("div", "", "ring");
  node.style.setProperty("--part", Math.min(100, total / DAY_MAX * 100) + "%");
  node.append(el("span", total + "/" + DAY_MAX));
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

// The small card on Home
export function miniProgress(data, open) {
  const now = marks(today(), data).total;
  const total = sum(week(weekStart(today()), data));
  const node = button("", open, "card mini");
  const text = el("span", "", "miniText");
  text.append(el("strong", tr(BIRDS[grade(total)][1])), el("small", tr("This week: {n} marks", { n: total })), el("small", tr("My Progress") + " ›"));
  node.append(bird(grade(total), "small"), text, ring(now));
  return node;
}

export function progressPage(data, kids) {
  const start = weekStart(today());
  const days = week(start, data);
  const total = sum(days);
  const level = grade(total);
  const nodes = [el("h2", tr("My Progress"))];

  const head = el("div", "", "card center");
  head.append(bird(level, kids ? "huge" : "large"), el("h3", tr(BIRDS[level][1])), el("p", tr("This week: {n} marks", { n: total })));
  if (kids && total) head.append(el("p", tr("🎉 Well done, little bird!")));
  if (level < BIRDS.length - 1) head.append(el("small", tr("{n} more marks and your bird grows", { n: BIRDS[level + 1][0] - total })));
  const stages = el("div", "", "stages");
  BIRDS.forEach((b, i) => {
    const item = el("div", "", i === level ? "now" : "");
    item.append(bird(i), el("small", tr(b[1])), el("small", b[0] + "+"));
    stages.append(item);
  });
  head.append(stages);
  nodes.push(head);

  const now = marks(today(), data);
  const todayCard = el("div", "", "card center");
  todayCard.append(el("h3", tr("Today")), ring(now.total),
    line(tr("My 4–4–1"), now.habits, 40), line(tr("Tasks"), now.tasks, 25),
    line(tr("Ikigai"), now.ikigai, 5), line(tr("Diary"), now.diary, 5));
  nodes.push(todayCard);

  const chart = el("div", "", "card");
  const bars = el("div", "", "bars");
  days.forEach((d) => {
    const column = el("div", "", d.date === today() ? "now" : "");
    const bar = el("i");
    bar.style.height = Math.round(d.total / DAY_MAX * 100) + "px";
    column.append(el("small", d.total ? String(d.total) : ""), bar,
      el("small", new Date(d.date + "T12:00:00").toLocaleDateString(lang === "ml" ? "ml-IN" : "en-GB", { weekday: "narrow" })));
    bars.append(column);
  });
  chart.append(el("h3", tr("This week")), bars);
  nodes.push(chart);

  const areas = el("div", "", "card");
  areas.append(el("h3", tr("4 areas: days this week")));
  PILLARS.forEach((p) => {
    const count = days.filter((d) => won(((data.days[d.date] || {}).done || {})[p[0]])).length;
    areas.append(line(p[1] + " " + tr(kids ? p[3] : p[2]), count, 7, p[0]));
  });
  nodes.push(areas, jar(data.days, kids));

  const past = [];
  for (let i = 1; i <= 8; i++) {
    const first = shift(start, -7 * i);
    const points = sum(week(first, data));
    if (points) past.push([first, points]);
  }
  if (past.length) {
    const card = el("div", "", "card");
    card.append(el("h3", tr("Past weeks")));
    past.forEach(([first, points]) => {
      const row = el("div", "", "pastWeek");
      row.append(bird(grade(points), "tiny"), el("span", first), el("strong", String(points)));
      card.append(row);
    });
    nodes.push(card);
  }

  const how = el("details", "", "card");
  how.append(el("summary", tr("How marks work")),
    el("p", tr("Plan A or Plan B: 10 each. Task done: 5 each, up to 5 a day. Ikigai: ½ for each rule ticked, 5 for all 10. Diary: 5. A skip takes nothing away.")),
    el("p", tr("A new week starts on Saturday.")));
  nodes.push(how);
  return nodes;
}

// Every Plan A, Plan B or Ikigai step is one vote for who you are becoming. The jar never empties by itself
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
