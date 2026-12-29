// One person's space: home, goals and journal
import { db } from "./firebase-config.js";
import { tr } from "./lang.js";
import { openCalm, closeCalm } from "./calm.js";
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
  closeCalm();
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
function today(time = Date.now()) {
  const d = new Date(time);
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

// fields: { key, label, value, type: "text" | "area" | "date" | "select", max, options }
function editBox(parent, title, fields, save) {
  const shade = el("div", "", "shade");
  const form = el("form");
  const error = el("p", "", "error");
  const inputs = {};
  form.append(el("h3", tr(title)), error);
  for (const f of fields) {
    let node;
    if (f.type === "select") {
      node = el("select");
      node.append(...f.options.map(([value, label, own]) => new Option(own ? label : tr(label), value)));
    } else node = input("", f.max, f.type);
    node.value = f.value || "";
    const label = el("label", tr(f.label));
    label.append(node);
    inputs[f.key] = node;
    form.append(label);
  }
  form.append(el("button", tr("Save")), button(tr("Cancel"), () => shade.remove(), "plain"));
  form.onsubmit = (e) => {
    e.preventDefault();
    const values = Object.fromEntries(Object.entries(inputs).map(([k, n]) => [k, n.value.trim()]));
    const problem = save(values);
    if (problem) error.textContent = tr(problem);
    else shade.remove();
  };
  shade.append(form);
  parent.append(shade);
}

function askTwoMinutes(parent, park, doNow) {
  const shade = el("div", "", "shade");
  const form = el("form");
  form.append(el("h3", tr("Can you act on this in 2 minutes?")),
    button(tr("Yes, I'll do it now"), () => {
      doNow();
      form.replaceChildren(el("h3", tr("Do it now, then come back. 👍")), button(tr("OK"), () => shade.remove()));
    }),
    button(tr("No, park it"), () => { park(); shade.remove(); }, "plain"),
    button(tr("Cancel"), () => shade.remove(), "link"));
  shade.append(form);
  parent.append(shade);
}

// path: ["users", uid] or ["users", uid, "children", childId]
// mode: "adult", "juniors" or "kids". reading: a parent looking at a child's space
export function openSpace(path, mode, reading) {
  closeSpace();
  const data = { goals: [], tasks: [], journal: [], parked: [] };
  const col = (kind) => collection(db, ...path, kind);
  const message = el("p", "", "error");
  const fail = (e) => { message.textContent = tr("Error: ") + (e.code || e.message); };
  const add = (kind, value) => addDoc(col(kind), { ...value, createdAt: Date.now() }).catch(fail);
  const change = (kind, id, value) => updateDoc(doc(db, ...path, kind, id), value).catch(fail);
  const remove = (kind, id) => deleteDoc(doc(db, ...path, kind, id)).catch(fail);
  const askRemove = (kind, id) => confirm(tr("Delete this?")) && remove(kind, id);
  const canDelete = !reading && mode === "adult";

  const pages = { home: el("section"), journal: el("section"), goals: el("section"), history: el("section") };
  const lists = {};
  const list = (page, name, title) => {
    if (title) pages[page].append(el("h2", tr(title)));
    lists[name] = el("div");
    pages[page].append(lists[name]);
  };

  if (!reading) {
    // Home: add a task and park a distraction
    const taskForm = el("form");
    const taskText = input(tr("A task for today"), 200);
    const goalPick = el("select");
    lists.goalPick = goalPick;
    taskText.required = true;
    taskForm.append(taskText, goalPick, el("button", tr("+ Add task")));
    taskForm.onsubmit = (e) => {
      e.preventDefault();
      if (!taskText.value.trim()) return;
      add("tasks", { text: taskText.value.trim(), goalId: goalPick.value, date: today(), done: false });
      taskForm.reset();
    };
    pages.home.append(button(tr("🌿 Calm minute"), () => openCalm(mode === "kids"), "plain"), el("h2", tr("Today")), taskForm);
  }
  list("home", "tasks", reading ? "Tasks" : "");
  if (!reading) {
    const parkForm = el("form");
    const thought = input(tr("Something distracting you? Park it here"), 200);
    thought.required = true;
    parkForm.append(thought, el("button", tr("🅿️ Park it"), "plain"));
    parkForm.onsubmit = (e) => {
      e.preventDefault();
      if (!thought.value.trim()) return;
      const value = thought.value.trim();
      const park = () => { add("parked", { text: value }); parkForm.reset(); };
      if (mode === "kids") return park();
      askTwoMinutes(box, park, () => parkForm.reset());
    };
    pages.home.append(el("h2", tr("Park it")), parkForm);
  }
  list("home", "parked", reading ? "Parked" : "");

  // History of finished and deleted tasks
  const open = (name) => Object.entries(pages).forEach(([key, page]) => { page.hidden = !reading && key !== name; });
  if (!reading) {
    pages.home.append(button(tr("🕘 Task history"), () => { open("history"); scrollTo(0, 0); }, "plain"));
    pages.history.append(button(tr("← Back to Home"), () => open("home"), "plain"));
  }
  list("history", "finished", "Finished tasks");
  list("history", "deleted", "Deleted tasks");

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
    const text = input(tr("Write in English or Malayalam"), 5000, "area");
    const idea = el("p", "", "note");
    idea.hidden = true;
    let next = 0;
    const ideas = mode === "kids" ? IDEAS : [...IDEAS, "Will this matter in 10 days, 10 months, 10 years?"];
    form.append(el("p", tr("How do you feel?")), faces,
      button(tr("💡 Ideas"), () => { idea.hidden = false; idea.textContent = tr(ideas[next++ % ideas.length]); }, "plain"),
      idea, text, el("button", tr("Save")));
    form.onsubmit = (e) => {
      e.preventDefault();
      if (!feeling && !text.value.trim()) { message.textContent = tr("Pick a face or write something."); return; }
      message.textContent = "";
      add("journal", { text: text.value.trim(), feeling, date: today() });
      form.reset();
      feeling = "";
      idea.hidden = true;
      [...faces.children].forEach((c) => c.classList.remove("picked"));
    };
    pages.journal.append(el("h2", tr("Journal")), form);
  }
  lists.wing = el("p");
  pages.journal.append(lists.wing);
  list("journal", "journal", reading ? "Journal" : "");

  if (!reading) {
    // Goals
    const form = el("form");
    const title = input(tr("My goal"), 100);
    const why = input(tr("Why does it matter to me?"), 200);
    const date = input("", 0, "date");
    const step = input(tr("My next small step"), 200);
    title.required = true;
    lists.goalForm = form;
    form.append(title, why, el("label", tr("Target date")), date, step, el("button", tr("+ Add goal")));
    form.onsubmit = (e) => {
      e.preventDefault();
      if (!title.value.trim()) return;
      add("goals", { title: title.value.trim(), why: why.value.trim(), target: date.value, step: step.value.trim(), done: false });
      form.reset();
    };
    lists.goalFull = el("p", "", "note");
    pages.goals.append(el("h2", tr("My goals")), lists.goalFull, form);
  }
  list("goals", "goals", reading ? "Goals" : "");

  function fill(name, items, empty, draw) {
    lists[name].replaceChildren();
    if (!items.length) lists[name].append(el("p", tr(empty), "empty"));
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
    const live = data.tasks.filter((t) => !t.deletedAt);
    const tasks = live.filter((t) => t.date === now || !t.done).sort(newest);
    fill("tasks", tasks, "Nothing for today.", (card, t) => {
      const goal = data.goals.find((g) => g.id === t.goalId);
      const old = t.date < now && !t.done;
      card.append(el("p", (t.done ? "✅ " : "⬜ ") + t.text));
      if (goal) card.append(el("small", tr("Goal: ") + goal.title));
      if (old || reading) card.append(el("small", " " + t.date));
      if (reading) return;
      if (old) card.append(button(tr("Move to today"), () => change("tasks", t.id, { date: now })));
      else card.append(button(tr(t.done ? "Not done yet" : "Done"), () => change("tasks", t.id, { done: !t.done, doneAt: t.done ? null : Date.now() })));
      card.append(
        button(tr("Edit"), () => editBox(box, "Edit task", [
          { key: "text", label: "Task", value: t.text, max: 200 },
          { key: "date", label: "Date", value: t.date, type: "date" },
          { key: "goalId", label: "Goal", value: t.goalId, type: "select",
            options: [["", "No goal"], ...data.goals.map((g) => [g.id, g.title, true])] }
        ], (v) => {
          if (!v.text || !v.date) return "Please fill in the task and date.";
          change("tasks", t.id, v);
        }), "plain"),
        button(tr("Drop"), () => confirm(tr("Move this task to history?")) && change("tasks", t.id, { deletedAt: Date.now() }), "plain"));
    });

    const doneTime = (t) => t.doneAt || t.createdAt;
    fill("finished", live.filter((t) => t.done).sort((a, b) => doneTime(b) - doneTime(a)), "No finished tasks yet.", (card, t) => {
      card.append(el("p", "✅ " + t.text), el("small", tr("Finished: ") + (t.doneAt ? today(t.doneAt) : t.date)));
    });

    fill("deleted", data.tasks.filter((t) => t.deletedAt).sort((a, b) => b.deletedAt - a.deletedAt), "No deleted tasks.", (card, t) => {
      card.append(el("p", (t.done ? "✅ " : "⬜ ") + t.text), el("small", tr("Deleted: ") + today(t.deletedAt)));
      if (!reading) card.append(button(tr("Restore"), () => change("tasks", t.id, { deletedAt: null })));
      // Only the parent can erase: in their own space, or while reading a child's
      if (reading || mode === "adult") card.append(button(tr("Delete forever"), () => askRemove("tasks", t.id), "plain"));
    });

    fill("parked", [...data.parked].sort(newest), "Nothing parked.", (card, p) => {
      card.append(el("p", p.text));
      if (reading) return;
      card.append(
        button(tr("Make it a task"), () => {
          add("tasks", { text: p.text, goalId: "", date: now, done: false });
          remove("parked", p.id);
        }),
        button(tr("Clear"), () => remove("parked", p.id), "plain"));
    });

    const count = data.journal.length;
    lists.wing.textContent = count ? tr("🪶 My wing: {n} feathers", { n: count }) : "";
    fill("journal", [...data.journal].sort(newest), "Your story starts here.", (card, j) => {
      card.append(el("small", j.date + (j.edited ? tr(" · edited") : "")), el("p", ((j.feeling || "") + " " + j.text).trim(), "entry"));
      if (j.star) card.append(el("p", tr("⭐ A star from your parent")));
      if (j.note) card.append(el("p", "💬 " + j.note, "note"));
      if (reading) card.append(
        button(tr(j.star ? "Remove star" : "⭐ Give a star"), () => change("journal", j.id, { star: !j.star })),
        button(tr("💬 Write a kind note"), () => {
          const note = prompt(tr("Your note"), j.note || "");
          if (note !== null) change("journal", j.id, { note: note.trim().slice(0, 300) });
        }, "plain"));
      const editable = () => mode === "adult" || j.date === today();
      if (!reading && editable()) card.append(button(tr("Edit"), () => editBox(box, "Edit entry", [
        { key: "feeling", label: "Feeling", value: j.feeling, type: "select",
          options: [["", "No face"], ...FACES.map((f) => [f, f, true])] },
        { key: "text", label: "Entry", value: j.text, type: "area", max: 5000 }
      ], (v) => {
        if (!editable()) return "This entry can only be changed on the day it was written.";
        if (!v.feeling && !v.text) return "Pick a face or write something.";
        change("journal", j.id, { ...v, edited: true });
      }), "plain"));
      if (canDelete) card.append(button(tr("Delete"), () => askRemove("journal", j.id), "plain"));
    });

    const goals = [...data.goals].sort(newest);
    fill("goals", goals, "No goals yet.", (card, g) => {
      card.append(el("h3", (g.done ? "🏆 " : "🎯 ") + g.title));
      if (g.why) card.append(el("p", tr("Why: ") + g.why));
      if (g.target) card.append(el("p", tr("By: ") + g.target));
      if (g.step && !g.done) card.append(el("p", tr("Next step: ") + g.step));
      if (reading) return;
      if (!g.done) card.append(button(tr("I did it!"), () => change("goals", g.id, { done: true })));
      else card.append(button(tr("Reopen"), () => {
        if (data.goals.filter((x) => !x.done).length >= (mode === "kids" ? 1 : 3)) alert(tr("Finish a goal first."));
        else change("goals", g.id, { done: false });
      }));
      card.append(button(tr("Edit"), () => editBox(box, "Edit goal", [
        { key: "title", label: "My goal", value: g.title, max: 100 },
        { key: "why", label: "Why it matters", value: g.why, max: 200 },
        { key: "target", label: "Target date", value: g.target, type: "date" },
        { key: "step", label: "Next small step", value: g.step, max: 200 }
      ], (v) => {
        if (!v.title) return "Please type your goal.";
        change("goals", g.id, v);
      }), "plain"));
      card.append(button(tr("Delete"), () => askRemove("goals", g.id), "plain"));
    });

    if (!reading) {
      const active = goals.filter((g) => !g.done);
      const limit = mode === "kids" ? 1 : 3;
      lists.goalForm.hidden = active.length >= limit;
      lists.goalFull.hidden = active.length < limit;
      lists.goalFull.textContent = tr("Focus: finish a goal before adding another (up to {n}).", { n: limit });
      const chosen = lists.goalPick.value;
      lists.goalPick.replaceChildren(new Option(tr("No goal"), ""), ...active.map((g) => new Option(g.title, g.id)));
      lists.goalPick.value = active.some((g) => g.id === chosen) ? chosen : "";
    }
  }

  box.append(message, ...Object.values(pages));

  stops = KINDS.map((kind) => onSnapshot(col(kind), (snap) => {
    data[kind] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    show();
  }, fail));
  show();

  return open;
}
