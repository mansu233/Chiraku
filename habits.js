// My 4-4-1: four life pillars, one small action for each, and one guiding word.
// Plan A is the full habit, Plan B a tiny version. Both count. Nothing is ever marked as missed.
import { db } from "./firebase-config.js";
import { collection, doc, setDoc, onSnapshot }
  from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import { tr, lang } from "./lang.js";
import { el, button, today, editBox } from "./ui.js";
import { coachBox } from "./coach.js";

// key, picture, name for grown-ups and juniors, name for young children
export const PILLARS = [
  ["health", "❤️", "Health", "Health"],
  ["family", "🤝", "Relationships", "Family and friends"],
  ["growth", "🌱", "Career and growth", "Learn and play"],
  ["duty", "🧺", "Money and duties", "Helping at home"]
];

export function createHabits({ path, mode, reading, host, page, journal }) {
  const kids = mode === "kids";
  const ref = (id) => doc(db, ...path, "habits", id);
  const label = (p) => p[1] + " " + tr(kids ? p[3] : p[2]);
  const box = el("div", "", "card habits" + (kids ? " big" : ""));
  const problem = el("p", "", "error");
  let plan = null;
  let days = {};
  let ready = false;
  page.append(box);

  const fail = (e) => {
    problem.textContent = e.code === "permission-denied"
      ? tr("4–4–1 needs the new Firebase rules. Please ask the admin to publish them.")
      : tr("Error: ") + (e.code || e.message);
    box.prepend(problem);
  };
  const save = (id, value) => setDoc(ref(id), value).catch(fail);

  function editPlan() {
    const old = plan || { word: "", actions: {} };
    const fields = [{ key: "word", label: "My guiding word (like Kindness or Peace)", value: old.word, max: 30 }];
    PILLARS.forEach((p) => {
      const action = old.actions[p[0]] || {};
      fields.push(
        { key: p[0] + "A", label: label(p) + " · " + tr("full action (Plan A)"), value: action.a, max: 100 },
        { key: p[0] + "B", label: label(p) + " · " + tr("tiny action, 1–5 minutes (Plan B)"), value: action.b, max: 100 });
    });
    editBox(host, "My 4–4–1", fields, (v) => {
      const actions = {};
      PILLARS.forEach(([key]) => { actions[key] = { a: v[key + "A"] || "", b: v[key + "B"] || "" }; });
      if (!v.word) return "Please type your guiding word.";
      if (!Object.values(actions).some((x) => x.a || x.b)) return "Please fill in at least one action.";
      save("plan", { word: v.word, actions });
    });
  }

  function tick(key, choice) {
    const date = today();
    const done = { ...((days[date] || {}).done) };
    if (done[key] === choice) delete done[key];
    else done[key] = choice;
    save(date, { date, done });
  }

  function render() {
    box.replaceChildren(el("h3", tr("My 4–4–1")));
    if (problem.textContent) box.prepend(problem);
    if (!ready) return;
    if (!plan) {
      if (reading) return box.append(el("p", tr("Not set up yet.")));
      box.append(el("p", tr(kids ? "Ask a grown-up to help you set it up. 😊" : "One guiding word and four small daily actions. No deadlines.")),
        button(tr("Set up my 4–4–1"), editPlan));
      return;
    }
    const done = (days[today()] || {}).done || {};
    box.append(el("p", "✨ " + plan.word, "word handwriting"));
    PILLARS.forEach((p) => {
      const action = plan.actions[p[0]] || {};
      if (!action.a && !action.b) return;
      const row = el("div", "", "pillar" + (done[p[0]] ? " won" : ""));
      row.append(el("strong", label(p)));
      if (action.a) row.append(el("p", (kids ? "⭐ " : "A: ") + action.a));
      if (action.b) row.append(el("p", (kids ? "🌱 " : "B: ") + action.b, "tiny"));
      if (reading) {
        row.append(el("small", done[p[0]] ? tr("✅ Done today (Plan {x})", { x: done[p[0]] }) : ""));
      } else {
        const choices = el("div", "", "actions");
        [["A", action.a, "⭐ I did it!", "Plan A ✓"], ["B", action.b, "🌱 Tiny one!", "Plan B ✓"]].forEach(([choice, text, child, grown]) => {
          if (!text) return;
          const b = button(tr(kids ? child : grown), () => tick(p[0], choice), done[p[0]] === choice ? "picked" : "plain");
          b.setAttribute("aria-pressed", done[p[0]] === choice);
          choices.append(b);
        });
        row.append(choices);
      }
      box.append(row);
    });

    const feathers = Object.values(days).filter((d) => Object.keys(d.done || {}).length).length;
    if (feathers) box.append(el("p", tr("🪶 4–4–1 feathers: {n}", { n: feathers }), "wing"));
    const cheer = cheerFor(done);
    if (cheer) box.append(cheer);
    if (!reading) box.append(button(tr("Change my 4–4–1"), editPlan, "link"));
    // Only a parent can copy words out of the app
    if (mode === "adult" || reading) {
      box.append(button(tr("📋 Copy for AI coach"), () => coachBox(host, {
        mode, lang, plan, days, journal: journal()
      }), "plain"));
    }
  }

  // Built-in cheer in three parts: guiding word, wins, one gentle next step
  function cheerFor(done) {
    const wins = PILLARS.filter((p) => done[p[0]]);
    if (!wins.length || reading) return null;
    const rest = PILLARS.filter((p) => !done[p[0]] && plan.actions[p[0]] && (plan.actions[p[0]].a || plan.actions[p[0]].b));
    const node = el("div", "", "note cheer");
    node.setAttribute("role", "status");
    node.append(
      el("p", tr(kids ? "🎉 Hooray! You were a “{word}” star today!" : "✨ Today you lived your word: “{word}”.", { word: plan.word })),
      el("p", tr(kids ? "🌟 You did: {list}" : "Wins: {list}", { list: wins.map(label).join(", ") })));
    if (rest.length) {
      const next = plan.actions[rest[0][0]];
      node.append(el("p", tr(kids ? "🌈 Next time you can try: {step}" : "If you like, next: {step}", { step: next.b || next.a })));
    } else node.append(el("p", tr(kids ? "🤗 Big hug! Sweet dreams." : "Everything for today. Enjoy your rest.")));
    return node;
  }

  const stop = onSnapshot(collection(db, ...path, "habits"), (snap) => {
    const all = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
    plan = all.plan && all.plan.actions ? all.plan : null;
    delete all.plan;
    days = all;
    ready = true;
    problem.textContent = "";
    render();
  }, fail);
  render();
  return { stop };
}
