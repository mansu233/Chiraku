// A short, silent celebration when a step of the day is finished, and a bigger one when all are done
import { tr } from "./lang.js";
import { el, button, today } from "./ui.js";
import { marks, bird, grade } from "./progress.js";
import { ikigaiMarks } from "./ikigai.js";

const memory = {}; // used if the phone blocks storage
function load(id) {
  try { return JSON.parse(localStorage.getItem("chiraku-cheered:" + id)) || memory[id]; }
  catch { return memory[id]; }
}
function keep(id, value) {
  memory[id] = value;
  try { localStorage.setItem("chiraku-cheered:" + id, JSON.stringify(value)); } catch { /* remembered until the app closes */ }
}

// Which rows of today's list are newly finished? Each is cheered only once a day
export function news(id, rows, data) {
  const now = marks(today(), data);
  const earned = { habits: now.habits, goals: now.goals, calm: now.calm, diary: now.diary, ikigai: ikigaiMarks(data.days[today()] || {}), tasks: now.bonus };
  const finished = rows.filter((r) => r.key !== "exams" && earned[r.key] > 0 && (r.key === "tasks" ? r.done : !r.left));
  const all = rows.some((r) => earned[r.key] > 0) && rows.every((r) => !r.left);
  let seen = load(id);
  if (!seen || seen.date !== today()) seen = { date: today(), keys: [], all: false };
  const fresh = finished.filter((r) => !seen.keys.includes(r.key));
  const big = all && !seen.all;
  if (!fresh.length && !big) return null;
  keep(id, { date: today(), keys: [...seen.keys, ...fresh.map((r) => r.key)], all: seen.all || all });
  return { big, names: fresh.map((r) => tr(r.name)), marks: fresh.reduce((n, r) => n + earned[r.key], 0), week: now };
}

function confetti() {
  const layer = el("div", "", "confetti");
  layer.setAttribute("aria-hidden", "true");
  const pieces = ["🎊", "🎈", "🎉", "✨"];
  for (let i = 0; i < 28; i++) {
    const piece = el("span", pieces[i % pieces.length]);
    piece.style.left = (i * 37) % 100 + "%";
    piece.style.animationDelay = (i % 7) / 10 + "s";
    layer.append(piece);
  }
  return layer;
}

// share: shown with the big celebration
export function celebrate(host, found, { points, steps, share }) {
  const shade = el("div", "", "shade cheerShade");
  const box = el("div", "", "card sheet center cheerBox");
  box.setAttribute("role", "status");
  const close = () => { clearTimeout(timer); shade.remove(); };
  let timer = null;
  if (found.big) {
    box.append(bird(grade(points, steps), "large", true), el("h3", tr("🎊 All steps done today!")), el("p", tr("This week: {n} marks", { n: points })));
    box.append(button(tr("📤 Share"), () => { close(); share(); }), button(tr("Close"), close, "plain"));
  } else {
    box.append(el("p", "🎉", "bigStar"), el("h3", tr("{list} done!", { list: found.names.join(", ") })), el("p", "+" + found.marks, "cheerMarks"));
    shade.onclick = close;
    timer = setTimeout(close, 2500);
  }
  shade.append(confetti(), box);
  host.append(shade);
  return close;
}
