// One person's space: home, goals and journal
import { db } from "./firebase-config.js";
import { tr } from "./lang.js";
import { openCalm, closeCalm } from "./calm.js";
import { el, button, input, today, tidy, editBox } from "./ui.js";
import { weekTotal, grade } from "./progress.js";
import { homeCards } from "./encourage.js";
import { examForm } from "./exams.js";
import { openShare } from "./share.js";
import { ask, savedPin, matches } from "./pin.js";
import { createDiary } from "./diary.js";
import { createHabits } from "./habits.js";
import { checklist, remind, openGoalsView } from "./today.js";
import { isBirthday, editBirthday } from "./birthday.js";
import { optionsOf } from "./encourage.js";
import { miniProgress, progressPage } from "./progress.js";
import { THEMES, THEME_NAMES, currentTheme, setTheme, usePerson } from "./theme.js";
import { lang } from "./lang.js";
import { collection, doc, addDoc, updateDoc, deleteDoc, onSnapshot }
  from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

export const KINDS = ["goals", "tasks", "journal", "parked"];
const box = document.getElementById("space");
let stops = [];

export function closeSpace() {
  stops.forEach((stop) => stop());
  stops = [];
  closeCalm();
  usePerson("");
  box.replaceChildren();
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

// A child needs the parent PIN before anything leaves the app
async function parentAgrees(uid) {
  const hash = await savedPin(uid);
  let error = "";
  while (hash) {
    const pin = await ask("Parent PIN", { error });
    if (pin === null) return false;
    if (await matches(uid, pin, hash)) return true;
    error = "Wrong PIN.";
  }
  return true;
}

// path: ["users", uid] or ["users", uid, "children", childId]
// mode: "adult", "juniors" or "kids". reading: a parent looking at a child's space
export function openSpace(path, mode, reading, name) {
  closeSpace();
  usePerson(path[path.length - 1]);
  const data = { goals: [], tasks: [], journal: [], parked: [] };
  const col = (kind) => collection(db, ...path, kind);
  const message = el("p", "", "error");
  const fail = (e) => { message.textContent = tr("Error: ") + (e.code || e.message); };
  const add = (kind, value) => addDoc(col(kind), { ...value, createdAt: Date.now() }).catch(fail);
  const change = (kind, id, value) => updateDoc(doc(db, ...path, kind, id), value).catch(fail);
  const remove = (kind, id) => deleteDoc(doc(db, ...path, kind, id)).catch(fail);
  const askRemove = (kind, id) => confirm(tr("Delete this?")) && remove(kind, id);
  
  const pages = { progress: el("section", "", "progress"), home: el("section"), journal: el("section"), goals: el("section"), history: el("section"), memories: el("section") };
  const lists = {};
  const list = (page, name, title) => {
    if (title) pages[page].append(el("h2", tr(title)));
    lists[name] = el("div");
    pages[page].append(lists[name]);
  };

  const taskForm = el("form");
  if (!reading) {
    // Home: add a task and park a distraction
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
    pages.home.append(el("p", new Date().toLocaleDateString(lang === "ml" ? "ml-IN" : "en-GB", { weekday: "long", day: "numeric", month: "long" }), "dateLine"));
  }
  // Marks and diagrams: a small card on Home, and the My Progress page
  let days = {};
  let family = {};
  let exams = [];
  let plan = null;
  let closeGoals = () => {};
  const view = { period: "week", mood: "", extra: "", optionsOpen: false };
  const home = el("div");
  const mini = el("div");
  const progress = el("div");
  const calm = () => openCalm(mode === "kids", () => habits.update(today(), { calm: true }));
  const big = () => optionsOf(family, mode).big;
  // "View my goals": marks after the last goal. With no goal yet, go and add one
  function viewGoals() {
    const active = data.goals.filter((g) => !g.done).sort((a, b) => b.createdAt - a.createdAt);
    if (!active.length) return tab("goals");
    closeGoals = openGoalsView(box, active, { big: big() }, () => habits.update(today(), { goals: true }));
  }
  const tab = (key) => { document.querySelector(`nav button[data-tab="${key}"]`).click(); scrollTo(0, 0); };
  function go(key) {
    if (key === "goals") viewGoals();
    else if (key === "calm") calm();
    else if (key === "diary") tab("journal");
    else if (key === "ikigai") habits.openRule();
    else if (key === "habits") habits.show();
    else taskForm.scrollIntoView();
  }
  const goalsButton = button(tr("🎯 My goals"), viewGoals, "plain");
  if (!reading) {
    pages.home.append(home, mini, goalsButton, button(tr("🌿 Calm minute"), calm, "plain"));
    pages.progress.append(button(tr("← Back to Home"), () => open("home"), "plain"));
  }
  pages.progress.append(progress);
  function drawProgress() {
    const all = { days, tasks: data.tasks, journal: data.journal };
    const ctx = { name, mode, reading, kids: mode === "kids", family, exams, plan, big: big(), view, redraw: drawProgress, actions };
    progress.replaceChildren(...progressPage(all, ctx));
    if (!reading) {
      mini.replaceChildren(miniProgress(all, name, () => { open("progress"); scrollTo(0, 0); }, isBirthday(family.birthday)));
      home.replaceChildren(...homeCards(all, ctx), checklist({ ...all, goals: data.goals }, ctx, go));
    }
  }

  const actions = {
    saveFamily: (patch) => habits.saveFamily(patch),
    editExam: (exam) => examForm(box, exam, (value) => habits.saveExam(exam && exam.id, value)),
    deleteExam: (exam) => confirm(tr("Delete this?")) && habits.deleteExam(exam.id),
    birthday: () => editBirthday(box, family.birthday, (birthday) => habits.saveFamily({ birthday })),
    share: async (certificate) => {
      try {
        const answer = await remind(box, { days, tasks: data.tasks, journal: data.journal, goals: data.goals }, { plan }, !reading);
        if (answer === "do") { open("home"); document.getElementById("checklist").scrollIntoView(); }
        if (answer !== "share") return;
        if (!reading && mode !== "adult" && !(await parentAgrees(path[1]))) return;
        const all = { days, tasks: data.tasks, journal: data.journal };
        const points = weekTotal(all);
        const start = new Date();
        start.setDate(start.getDate() - ((start.getDay() + 1) % 7));
        const thisWeek = (date) => date >= today(start.getTime()) && date <= today();
        // Says what is part of the week, without showing any of it
        const includes = [
          data.journal.some((j) => thisWeek(j.date)) && tr("Diary") + " ✓",
          data.goals.length && tr("Goals") + " ✓",
          exams.length && tr("Exam results") + " ✓"
        ].filter(Boolean).join(", ");
        await openShare(box, { name: name || "Chiraku", level: grade(points), points, includes, certificate, birthday: isBirthday(family.birthday) });
      } catch (error) {
        fail(error);
      }
    }
  };
  const habits = createHabits({ path, mode, reading, host: box, page: pages.home, journal: () => data.journal, onChange: (next, f, x, p) => { days = next; family = f; exams = x; plan = p; drawProgress(); } });
  if (!reading) pages.home.append(el("h2", tr("Today")), taskForm);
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
    const parkBox = el("details", "", "card fold");
    parkBox.append(el("summary", tr("🅿️ Park it")), parkForm);
    pages.home.append(parkBox);
  }
  list("home", "parked", reading ? "Parked" : "");
  if (!reading) pages.home.querySelector(".fold").append(lists.parked);

  // History of finished and deleted tasks
  const open = (name) => Object.entries(pages).forEach(([key, page]) => { page.hidden = !reading && key !== name; });
  if (!reading) {
    pages.home.append(button(tr("🕘 Task history"), () => { open("history"); scrollTo(0, 0); }, "plain"));
    pages.history.append(button(tr("← Back to Home"), () => open("home"), "plain"));
    // One look for every page
    const looks = el("div", "", "looks");
    const paint = () => [...looks.children].forEach((b, i) => {
      b.classList.toggle("picked", THEMES[i] === currentTheme());
      b.setAttribute("aria-pressed", THEMES[i] === currentTheme());
    });
    THEMES.forEach((name) => looks.append(button(tr(THEME_NAMES[name]), () => { setTheme(name); paint(); }, "chip")));
    paint();
    pages.home.append(looks);
  }
  list("history", "finished", "Finished tasks");
  list("history", "deleted", "Deleted tasks");

  const diary = createDiary({
    path, mode, reading, name, host: box, add, change, remove, fail,
    helping: () => ({ helper: optionsOf(family, mode).words, big: big() }),
    page: pages.journal, memoryPage: reading ? null : pages.memories
  });
  if (!reading) {
    pages.journal.append(button(tr("👨‍👩‍👧 Family memories"), () => { open("memories"); scrollTo(0, 0); }, "plain"));
    pages.memories.prepend(button(tr("← Back to diary"), () => open("journal"), "plain"));
  }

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
      tidy(card);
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

    diary.render(data.journal);
    drawProgress();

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
  stops.push(diary.stop, habits.stop, () => closeGoals());

  return open;
}
