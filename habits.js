// My 4-4-1: four life pillars, one small action for each, and one guiding word.
// Plan A is the full habit, Plan B a tiny version. Both count. A skip is neutral and nothing is lost.
import { db } from "./firebase-config.js";
import { collection, doc, setDoc, deleteDoc, onSnapshot }
  from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import { tr, lang } from "./lang.js";
import { el, button, today, editBox } from "./ui.js";
import { coachBox } from "./coach.js";
import { optionsOf } from "./encourage.js";
import { ruleList, ruleNumber, words, ticked } from "./ikigai.js";

// key, picture, name for grown-ups and juniors, name for young children
export const PILLARS = [
  ["health", "❤️", "Health", "Health"],
  ["family", "🤝", "Relationships", "Family and friends"],
  ["growth", "🌱", "Career and growth", "Learn and play"],
  ["duty", "🧺", "Money and duties", "Helping at home"]
];

export function createHabits({ path, mode, reading, host, page, journal, onChange }) {
  const kids = mode === "kids";
  const ref = (id) => doc(db, ...path, "habits", id);
  const label = (p) => p[1] + " " + tr(kids ? p[3] : p[2]);
  const box = el("div", "", "card habits" + (kids ? " big" : ""));
  const problem = el("p", "", "error");
  let plan = null;
  let days = {};
  let ready = false;
  let family = {};
  let exams = [];
  const voice = window.speechSynthesis;
  let openKey = ""; // which of the four tiles is open
  const ikigai = el("details", "", "card ikigai");
  const view = { open: -2, hide: false, shown: new Set() }; // -2: open today's rule
  if (!reading) page.append(ikigai); // a child's own card, not needed when a parent reads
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
        { heading: label(p) },
        { key: p[0] + "A", label: "Full action (Plan A)", value: action.a, max: 100 },
        { key: p[0] + "B", label: "Tiny action, under 2 minutes (Plan B)", value: action.b, max: 100 },
        { key: p[0] + "V", label: "Who I am (like: I am an active person)", value: action.vision, max: 100, more: true },
        { key: p[0] + "C", label: "When I do it (like: after morning tea)", value: action.cue, max: 80, more: true });
      if (mode === "adult") {
        fields.push({ key: p[0] + "R", label: "How is this going now? (1–10)", value: action.rating, type: "select", more: true,
          options: [["", "Not rated"], ...Array.from({ length: 10 }, (_, i) => [String(i + 1), String(i + 1)])] });
      }
    });
    editBox(host, "My 4–4–1", fields, (v) => {
      const actions = {};
      PILLARS.forEach(([key]) => {
        actions[key] = { a: v[key + "A"], b: v[key + "B"], vision: v[key + "V"], cue: v[key + "C"], rating: v[key + "R"] || "" };
      });
      if (!v.word) return "Please type your guiding word.";
      if (!Object.values(actions).some((x) => x.a || x.b)) return "Please fill in at least one action.";
      save("plan", { word: v.word, actions });
    });
  }

  // Add something to a day without losing what is already there
  function update(date, patch) {
    if (ready) save(date, { ...days[date], date, done: (days[date] || {}).done || {}, ...patch });
  }

  // choice: "A", "B" or "S" (skip). Tapping the same one again clears it
  function tick(key, choice) {
    const date = today();
    const done = { ...((days[date] || {}).done) };
    if (done[key] === choice) delete done[key];
    else done[key] = choice;
    save(date, { ...days[date], date, done });
  }

  const won = (choice) => choice === "A" || choice === "B";
  const has = (key) => !!(plan.actions[key] && (plan.actions[key].a || plan.actions[key].b));

  // Was the last mark before today a skip? Then invite a fresh start
  function skippedLast(key) {
    const earlier = Object.keys(days).filter((date) => date < today() && (days[date].done || {})[key]).sort();
    return earlier.length > 0 && days[earlier[earlier.length - 1]].done[key] === "S";
  }

  function speak(text) {
    voice.cancel();
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = "en-GB";
    speech.rate = 0.85;
    voice.speak(speech);
  }

  function read() {
    const lines = ["My word is " + plan.word + "."];
    const done = (days[today()] || {}).done || {};
    PILLARS.forEach((p) => {
      if (!has(p[0])) return;
      const action = plan.actions[p[0]];
      lines.push((kids ? p[3] : p[2]) + ". " + (action.a || action.b) + ".");
      if (action.a && action.b) lines.push("Or a tiny one: " + action.b + ".");
      if (won(done[p[0]])) lines.push("You did it!");
    });
    speak(lines.join(" "));
  }

  // All 10 rules to tick each day; today's one is highlighted. Ticks start clear the next day
  function drawIkigai() {
    const date = today();
    const number = ruleNumber(date);
    const done = ticked(days[date], date);
    if (view.open === -2) view.open = number;
    const summary = el("summary");
    const name = view.hide && !view.shown.has(number) ? "• • •" : words(number)[0];
    summary.append(el("small", tr("🌸 Today's Ikigai rule")), el("strong", name),
      el("small", tr("{n} of 10 today", { n: done.length })));
    const onTick = (i) => {
      if (!ready) return;
      const now = ticked(days[date], date);
      const next = now.includes(i) ? now.filter((x) => x !== i) : [...now, i];
      if (next.includes(i) && optionsOf(family).note) view.open = i; // invite a line about it
      save(date, { ...days[date], date, done: (days[date] || {}).done || {}, ikigai: next.length ? next : false });
    };
    const onRead = kids && lang === "en" && voice ? (i) => speak(words(i).join(" ")) : null;
    const note = optionsOf(family).note ? {
      text: (i) => ((days[date] || {}).notes || {})[i] || "",
      save: (i, text) => {
        const notes = { ...((days[date] || {}).notes), [i]: text };
        if (!text) delete notes[i];
        update(date, { notes });
      }
    } : null;
    ikigai.replaceChildren(summary, ...ruleList({ today: number, done, view, redraw: drawIkigai, onTick, onRead, note }));
  }

  function render() {
    drawIkigai();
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
    // Read aloud uses the phone's English voice
    if (kids && !reading && lang === "en" && voice) box.append(button(tr("🔊 Read to me"), read, "plain"));
    const tiles = el("div", "", "tiles");
    let detail = null;
    PILLARS.forEach((p) => {
      if (!has(p[0])) return;
      const action = plan.actions[p[0]];
      const mark = done[p[0]];
      const fresh = !reading && !mark && skippedLast(p[0]);
      const tile = button("", () => { openKey = openKey === p[0] ? "" : p[0]; render(); },
        "tile " + p[0] + (won(mark) ? " won" : "") + (openKey === p[0] ? " open" : ""));
      tile.setAttribute("aria-expanded", openKey === p[0]);
      tile.append(el("span", p[1], "tilePicture"), el("strong", tr(kids ? p[3] : p[2])),
        el("small", won(mark) ? "✓ " + (kids ? "⭐" : mark) : mark ? (kids ? "😴" : tr("Skip")) : fresh ? "🌱" : "·"));
      tiles.append(tile);
      if (openKey !== p[0]) return;
      const row = el("div", "", "pillar " + p[0] + (won(mark) ? " won" : ""));
      row.append(el("strong", label(p)));
      if (action.vision) row.append(el("p", "“" + action.vision + "”", "vision handwriting"));
      if (action.cue) row.append(el("p", "⏰ " + action.cue, "tiny"));
      if (fresh) row.append(el("p", tr("🌱 Fresh start: try the tiny one?"), "fresh"));
      if (action.a) row.append(el("p", (kids ? "⭐ " : "A: ") + action.a));
      if (action.b) row.append(el("p", (kids ? "🌱 " : "B: ") + action.b, "tiny"));
      if (action.rating && mode === "adult") row.append(el("small", tr("My rating: {n}/10", { n: action.rating })));
      if (reading) {
        const said = won(mark) ? tr("✅ Done today (Plan {x})", { x: mark }) : mark ? tr("Skipped today") : "";
        row.append(el("small", said));
      } else {
        const choices = el("div", "", "actions");
        [["A", action.a, "⭐ I did it!", "Plan A ✓"], ["B", action.b, "🌱 Tiny one!", "Plan B ✓"], ["S", true, "😴 Not today", "Skip"]]
          .forEach(([choice, show, child, grown]) => {
            if (!show) return;
            const b = button(tr(kids ? child : grown), () => tick(p[0], choice),
              (mark === choice ? "picked" : "plain") + (choice === "S" ? " skip" : ""));
            b.setAttribute("aria-pressed", mark === choice);
            choices.append(b);
          });
        row.append(choices);
      }
      detail = row;
    });
    box.append(tiles);
    if (detail) box.append(detail);
    else if (!Object.keys(done).length) box.append(el("p", tr("Tap a tile to open it."), "hint"));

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
    const wins = PILLARS.filter((p) => won(done[p[0]]));
    if (!wins.length || reading) return null;
    const rest = PILLARS.filter((p) => !done[p[0]] && has(p[0]));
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
    // One collection holds the plan, the family settings, exam results and one record per day
    plan = all.plan && all.plan.actions ? all.plan : null;
    family = all.family || {};
    exams = Object.entries(all).filter(([id]) => id.startsWith("exam_")).map(([id, x]) => ({ ...x, id }));
    days = Object.fromEntries(Object.entries(all).filter(([id]) => /^\d{4}-\d{2}-\d{2}$/.test(id)));
    ready = true;
    problem.textContent = "";
    render();
    if (onChange) onChange(days, family, exams, plan);
  }, fail);
  render();
  return {
    openRule: () => { ikigai.open = true; ikigai.scrollIntoView(); },
    show: () => box.scrollIntoView(),
    stop: () => { stop(); if (voice) voice.cancel(); },
    update,
    saveFamily: (patch) => (ready ? save("family", { ...family, ...patch }) : null),
    saveExam: (id, value) => save(id || "exam_" + Date.now(), value),
    deleteExam: (id) => deleteDoc(ref(id)).catch(fail)
  };
}
