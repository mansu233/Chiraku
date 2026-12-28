// One person's space: home, goals and journal
import { db } from "./firebase-config.js";
import { collection, doc, addDoc, updateDoc, deleteDoc, onSnapshot }
  from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

export const KINDS = ["goals", "tasks", "journal", "parked"];
const FACES = ["😄", "🙂", "😐", "😟", "😢"];
const IDEAS = [
  "One good thing today", "One thing I tried", "One small step for tomorrow",
  "What did I learn? Explain it to a 5-year-old", "What did I do well?",
  "What was hard? What did it teach me?", "What am I thankful for?"
];

const box = document.getElementById("space");
let stops = [];

export function closeSpace() {
  stops.forEach((stop) => stop());
  stops = [];
  box.replaceChildren();
}

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function button(label, action, className) {
  const node = el("button", label, className);
  node.type = "button";
  node.onclick = action;
  return node;
}
function input(placeholder, max, type = "text") {
  const node = el(type === "area" ? "textarea" : "input");
  if (type !== "area") node.type = type;
  node.placeholder = placeholder;
  if (max) node.maxLength = max;
  return node;
}
function today() {
  const d = new Date();
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

// path: ["users", uid] or ["users", uid, "children", childId]
// mode: "adult", "juniors" or "kids". reading: a parent looking at a child's space
export function openSpace(path, mode, reading) {
  closeSpace();
  const data = { goals: [], tasks: [], journal: [], parked: [] };
  const col = (kind) => collection(db, ...path, kind);
  const message = el("p", "", "error");
  const fail = (e) => { message.textContent = "Error: " + (e.code || e.message); };
  const add = (kind, value) => addDoc(col(kind), { ...value, createdAt: Date.now() }).catch(fail);
  const change = (kind, id, value) => updateDoc(doc(db, ...path, kind, id), value).catch(fail);
  const remove = (kind, id) => deleteDoc(doc(db, ...path, kind, id)).catch(fail);
  const askRemove = (kind, id) => confirm("Delete this?") && remove(kind, id);
  const canDelete = !reading && mode === "adult";

  const pages = { home: el("section"), journal: el("section"), goals: el("section") };
  const lists = {};
  const list = (page, name, title) => {
    if (title) pages[page].append(el("h2", title));
    lists[name] = el("div");
    pages[page].append(lists[name]);
  };

  if (!reading) {
    // Home: add a task and park a distraction
    const taskForm = el("form");
    const taskText = input("A task for today", 200);
    const goalPick = el("select");
    lists.goalPick = goalPick;
    taskText.required = true;
    taskForm.append(taskText, goalPick, el("button", "+ Add task"));
    taskForm.onsubmit = (e) => {
      e.preventDefault();
      if (!taskText.value.trim()) return;
      add("tasks", { text: taskText.value.trim(), goalId: goalPick.value, date: today(), done: false });
      taskForm.reset();
    };
    pages.home.append(el("h2", "Today · ഇന്ന്"), taskForm);
  }
  list("home", "tasks", reading ? "Tasks" : "");
  if (!reading) {
    const parkForm = el("form");
    const thought = input("Something distracting you? Park it here", 200);
    thought.required = true;
    parkForm.append(thought, el("button", "🅿️ Park it", "plain"));
    parkForm.onsubmit = (e) => {
      e.preventDefault();
      if (!thought.value.trim()) return;
      add("parked", { text: thought.value.trim() });
      parkForm.reset();
    };
    pages.home.append(el("h2", "Park it"), parkForm);
  }
  list("home", "parked", reading ? "Parked" : "");

  if (!reading) {
    // Journal
    let feeling = "";
    const form = el("form");
    const faces = el("div", "", "faces");
    FACES.forEach((face) => {
      const b = button(face, () => {
        feeling = face;
        [...faces.children].forEach((c) => c.classList.toggle("picked", c === b));
      }, "face");
      faces.append(b);
    });
    const text = input("Write in English or Malayalam", 5000, "area");
    const idea = el("p", "", "note");
    idea.hidden = true;
    let next = 0;
    form.append(el("p", "How do you feel?"), faces,
      button("💡 Ideas", () => { idea.hidden = false; idea.textContent = IDEAS[next++ % IDEAS.length]; }, "plain"),
      idea, text, el("button", "Save"));
    form.onsubmit = (e) => {
      e.preventDefault();
      if (!feeling && !text.value.trim()) { message.textContent = "Pick a face or write something."; return; }
      message.textContent = "";
      add("journal", { text: text.value.trim(), feeling, date: today() });
      form.reset();
      feeling = "";
      idea.hidden = true;
      [...faces.children].forEach((c) => c.classList.remove("picked"));
    };
    pages.journal.append(el("h2", "Journal · ഡയറി"), form);
  }
  lists.wing = el("p");
  pages.journal.append(lists.wing);
  list("journal", "journal", reading ? "Journal" : "");

  if (!reading) {
    // Goals
    const form = el("form");
    const title = input("My goal", 100);
    const why = input("Why does it matter to me?", 200);
    const date = input("", 0, "date");
    const step = input("My next small step", 200);
    title.required = true;
    lists.goalForm = form;
    form.append(title, why, el("label", "Target date"), date, step, el("button", "+ Add goal"));
    form.onsubmit = (e) => {
      e.preventDefault();
      if (!title.value.trim()) return;
      add("goals", { title: title.value.trim(), why: why.value.trim(), target: date.value, step: step.value.trim(), done: false });
      form.reset();
    };
    lists.goalFull = el("p", "", "note");
    pages.goals.append(el("h2", "My goals · ലക്ഷ്യങ്ങൾ"), lists.goalFull, form);
  }
  list("goals", "goals", reading ? "Goals" : "");

  function fill(name, items, empty, draw) {
    lists[name].replaceChildren();
    if (!items.length) lists[name].append(el("p", empty, "empty"));
    items.forEach((item) => {
      const card = el("div", "", "card");
      draw(card, item);
      const buttons = [...card.querySelectorAll(":scope > button")];
      if (buttons.length) {
        const row = el("div", "", "actions");
        row.append(...buttons);
        card.append(row);
      }
      lists[name].append(card);
    });
  }

  function show() {
    const now = today();
    const newest = (a, b) => b.createdAt - a.createdAt;

    // Today's tasks, plus unfinished ones from earlier days
    const tasks = data.tasks.filter((t) => reading || t.date === now || !t.done).sort(newest);
    fill("tasks", tasks, "Nothing for today.", (card, t) => {
      const goal = data.goals.find((g) => g.id === t.goalId);
      const old = t.date < now && !t.done;
      card.append(el("p", (t.done ? "✅ " : "⬜ ") + t.text));
      if (goal) card.append(el("small", "Goal: " + goal.title));
      if (old || reading) card.append(el("small", " " + t.date));
      if (reading) return;
      if (old) card.append(button("Move to today", () => change("tasks", t.id, { date: now })));
      else card.append(button(t.done ? "Not done yet" : "Done", () => change("tasks", t.id, { done: !t.done })));
      card.append(button("Drop", () => askRemove("tasks", t.id), "plain"));
    });

    fill("parked", [...data.parked].sort(newest), "Nothing parked.", (card, p) => {
      card.append(el("p", p.text));
      if (reading) return;
      card.append(
        button("Make it a task", () => {
          add("tasks", { text: p.text, goalId: "", date: now, done: false });
          remove("parked", p.id);
        }),
        button("Clear", () => remove("parked", p.id), "plain"));
    });

    const count = data.journal.length;
    lists.wing.textContent = count ? "🪶 My wing: " + count + (count === 1 ? " feather" : " feathers") : "";
    fill("journal", [...data.journal].sort(newest), "Your story starts here.", (card, j) => {
      card.append(el("small", j.date), el("p", ((j.feeling || "") + " " + j.text).trim(), "entry"));
      if (j.star) card.append(el("p", "⭐ A star from your parent"));
      if (j.note) card.append(el("p", "💬 " + j.note, "note"));
      if (reading) card.append(
        button(j.star ? "Remove star" : "⭐ Give a star", () => change("journal", j.id, { star: !j.star })),
        button("💬 Write a kind note", () => {
          const note = prompt("Your note", j.note || "");
          if (note !== null) change("journal", j.id, { note: note.trim().slice(0, 300) });
        }, "plain"));
      if (canDelete) card.append(button("Delete", () => askRemove("journal", j.id), "plain"));
    });

    const goals = [...data.goals].sort(newest);
    fill("goals", goals, "No goals yet.", (card, g) => {
      card.append(el("h3", (g.done ? "🏆 " : "🎯 ") + g.title));
      if (g.why) card.append(el("p", "Why: " + g.why));
      if (g.target) card.append(el("p", "By: " + g.target));
      if (g.step && !g.done) card.append(el("p", "Next step: " + g.step));
      if (reading) return;
      if (!g.done) card.append(
        button("Change next step", () => {
          const step = prompt("My next small step", g.step || "");
          if (step !== null) change("goals", g.id, { step: step.trim().slice(0, 200) });
        }),
        button("I did it!", () => change("goals", g.id, { done: true })));
      card.append(button("Delete", () => askRemove("goals", g.id), "plain"));
    });

    if (!reading) {
      const active = goals.filter((g) => !g.done);
      const limit = mode === "kids" ? 1 : 3;
      lists.goalForm.hidden = active.length >= limit;
      lists.goalFull.hidden = active.length < limit;
      lists.goalFull.textContent = "Focus: finish a goal before adding another (up to " + limit + ").";
      const chosen = lists.goalPick.value;
      lists.goalPick.replaceChildren(new Option("No goal", ""), ...active.map((g) => new Option(g.title, g.id)));
      lists.goalPick.value = active.some((g) => g.id === chosen) ? chosen : "";
    }
  }

  box.append(message, ...Object.values(pages));

  stops = KINDS.map((kind) => onSnapshot(col(kind), (snap) => {
    data[kind] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    show();
  }, fail));
  show();

  return (name) => Object.entries(pages).forEach(([key, page]) => { page.hidden = !reading && key !== name; });
}
