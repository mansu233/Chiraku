// Today's guide: what is still open, and "View my goals" which gives marks after the last goal
import { tr, lang } from "./lang.js";
import { el, button, today } from "./ui.js";
import { PILLARS } from "./habits.js";
import { ikigaiMarks, ticked } from "./ikigai.js";
import { marks } from "./progress.js";
import { goalView } from "./goalart.js";

const SECONDS = 4; // each goal stays at least this long
const EVENING = 18;

// One row for each thing of the day. left = marks still to get
export function todayList(data, { plan }) {
  const date = today();
  const day = data.days[date] || {};
  const now = marks(date, data);
  const rows = [];

  const pillars = plan ? PILLARS.filter(([key]) => plan.actions[key] && (plan.actions[key].a || plan.actions[key].b)) : [];
  const waiting = pillars.filter(([key]) => !(day.done || {})[key]).length; // a skip is an answer too
  rows.push({
    key: "habits", picture: "✨", name: "My 4–4–1", left: plan ? waiting * 10 : 40,
    status: plan ? tr("{n} of {m} done", { n: now.habits / 10, m: pillars.length }) : tr("Not set up yet.")
  });
  const goals = data.goals.filter((g) => !g.done).length;
  rows.push({
    key: "goals", picture: "🎯", name: "View my goals", left: 5 - now.goals,
    status: now.goals ? "" : goals ? tr("Not yet") : tr("Add a goal")
  });
  rows.push({ key: "calm", picture: "🌿", name: "Calm minute", left: 5 - now.calm, status: now.calm ? "" : tr("Not yet") });
  rows.push({ key: "diary", picture: "📖", name: "Diary", left: 5 - now.diary, status: now.diary ? "" : tr("Not yet") });
  rows.push({ key: "ikigai", picture: "🌸", name: "Ikigai", left: 5 - ikigaiMarks(day), status: tr("{n} of 10 today", { n: ticked(day, date).length }) });

  const open = data.tasks.filter((t) => !t.deletedAt && !t.done && t.date <= date).length;
  const done = now.bonus / 5;
  rows.push({
    key: "tasks", picture: "✅", name: "Tasks (bonus)", left: 0, done: done > 0 && !open,
    status: done || open ? tr("{n} done, {m} left", { n: done, m: open }) : tr("No tasks yet")
  });
  const saved = (data.exams || []).length;
  rows.push({ key: "exams", picture: "📝", name: "Exam results", left: 0, status: saved ? tr("{n} saved", { n: saved }) : tr("Nothing yet") });
  return rows.filter((r) => (data.steps ? data.steps.includes(r.key) : r.key !== "exams"));
}

const stillOpen = (rows) => rows.filter((r) => r.left > 0);

export function checklist(data, ctx, go) {
  const rows = todayList(data, ctx);
  const open = stillOpen(rows);
  const card = el("div", "", "card checklist" + (ctx.big ? " big" : ""));
  card.id = "checklist";
  card.append(el("h3", tr("Today's steps")));
  if (!open.length) card.append(el("p", tr("🎉 All done today!"), "note"));
  else if (new Date().getHours() >= EVENING) card.append(el("p", tr(open.length === 1 ? "🌙 1 small step left today" : "🌙 {n} small steps left today", { n: open.length }), "note evening"));
  rows.forEach((row) => {
    const done = row.key === "exams" ? false : row.key === "tasks" ? row.done : !row.left; // results are not a task to finish
    const item = button("", () => go(row.key), "step" + (done ? " done" : ""));
    item.dataset.key = row.key;
    const text = el("span", "", "stepText");
    text.append(el("strong", tr(row.name)));
    if (row.status) text.append(el("small", row.status));
    item.append(el("span", row.picture, "stepPicture"), text, el("span", done ? "✓" : row.left ? "+" + row.left : "›", "stepMarks"));
    card.append(item);
  });
  return card;
}

// Before sharing: say what is still open. Resolves "share", "do" or "cancel"
export function remind(host, data, ctx, mayDo) {
  const open = stillOpen(todayList(data, ctx));
  if (!open.length) return Promise.resolve("share");
  return new Promise((resolve) => {
    const shade = el("div", "", "shade");
    const box = el("div", "", "card sheet center reminder");
    const end = (answer) => { shade.remove(); resolve(answer); };
    box.append(el("h3", tr("You still have {n} marks to get today", { n: open.reduce((n, r) => n + r.left, 0) })),
      el("p", open.map((r) => r.picture + " " + tr(r.name)).join(", ")));
    if (mayDo) box.append(button(tr("Do them now"), () => end("do")));
    box.append(button(tr("Share anyway"), () => end("share"), "plain"), button(tr("Cancel"), () => end("cancel"), "link"));
    shade.append(box);
    host.append(shade);
  });
}

// One goal at a time, large. Marks come only after the last one
export function openGoalsView(host, goals, { big, tasks }, onDone) {
  const shade = el("div", "", "shade");
  const box = el("div", "", "card sheet center goalsView" + (big ? " big" : ""));
  const voice = window.speechSynthesis;
  let at = 0, timer = null;
  const close = () => { clearInterval(timer); if (voice) voice.cancel(); shade.remove(); };

  function show() {
    const goal = goals[at];
    const last = at === goals.length - 1;
    let left = SECONDS;
    const next = button("", () => {
      if (!last) { at++; return show(); }
      close();
      onDone();
    });
    const label = () => {
      next.disabled = left > 0;
      next.textContent = tr(last ? "Done" : "Next") + (left > 0 ? " (" + left + ")" : "");
    };
    clearInterval(timer);
    timer = setInterval(() => { left--; label(); if (left <= 0) clearInterval(timer); }, 1000);
    label();
    box.replaceChildren(el("small", (at + 1) + " / " + goals.length), el("h2", goal.title, "goalTitle"), goalView(goal, tasks));
    if (goal.why) box.append(el("p", tr("Why: ") + goal.why));
    if (goal.step) box.append(el("p", tr("Next step: ") + goal.step));
    // Read aloud uses the phone's English voice
    if (big && lang === "en" && voice) box.append(button(tr("🔊 Read to me"), () => {
      voice.cancel();
      const line = new SpeechSynthesisUtterance([goal.title, goal.why, goal.step].filter(Boolean).join(". "));
      line.lang = "en-GB";
      line.rate = 0.85;
      voice.speak(line);
    }, "plain"));
    box.append(next, button(tr("Close"), close, "link"));
  }
  show();
  shade.append(box);
  host.append(shade);
  return close;
}
