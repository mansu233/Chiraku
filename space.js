// One person's space: home, goals and journal
import { db } from "./firebase-config.js";
import { tr } from "./lang.js";
import { openCalm, closeCalm } from "./calm.js";
import { el, button, input, today, tidy, editBox } from "./ui.js";
import { weekTotal, grade } from "./progress.js";
import { homeCards } from "./encourage.js";
import { examForm, examsCard } from "./exams.js";
import { news, celebrate } from "./celebrate.js";
import { todayList } from "./today.js";
import { openShare } from "./share.js";
import { ask, savedPin, matches } from "./pin.js";
import { createDiary } from "./diary.js";
import { createHabits } from "./habits.js";
import { stepsShown, withExams } from "./steps.js";
import { goalView, picturePicker } from "./goalart.js";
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
  window.onpopstate = null;
  document.body.classList.remove("windowed");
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
// allowed: the steps the admin (or the parent's admin) lets this person use
export function openSpace(path, mode, reading, name, { allowed, birthday } = {}) {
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
  
  const pages = { progress: el("section", "", "progress"), home: el("section"), habits: el("section"), ikigai: el("section"), tasks: el("section"),
    journal: el("section"), goals: el("section"), exams: el("section"), history: el("section"), memories: el("section") };
  const lists = {};
  const list = (page, name, title) => {
    if (title) pages[page].append(el("h2", tr(title)));
    lists[name] = el("div");
    pages[page].append(lists[name]);
  };

  const taskForm = el("form");
  if (!reading) {
    // Add a task and park a distraction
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
  // A child gets what the parent ticked, out of what the parent has
  // Exam results start off: the admin turns them on for a member, a parent for a child
  const steps = () => withExams(stepsShown(allowed, mode === "adult" ? null : family.steps),
    (family.options || {}).exams === true || ((mode === "adult" ? allowed : family.steps) || []).includes("exams"));
  // Birthday typed when registering counts until it is changed in the app
  const born = () => (family.birthday === undefined ? birthday : family.birthday);
  const own = () => ({ ...family, birthday: born() });
  let closeGoals = () => {};
  const view = { period: "week", mood: "", extra: "", optionsOpen: false };
  const home = el("div");
  const mini = el("div");
  const progress = el("div");
  const calm = () => openCalm(mode === "kids", () => habits.update(today(), { calm: true }));
  const big = () => optionsOf(family, mode).big;
  // "View my goals": marks after the last goal
  function viewGoals() {
    const active = data.goals.filter((g) => !g.done).sort((a, b) => b.createdAt - a.createdAt);
    if (active.length) closeGoals = openGoalsView(box, active, { big: big(), tasks: data.tasks }, () => habits.update(today(), { goals: true }));
  }
  // Each step of the day opens its own window
  function go(key) {
    if (key === "calm") return calm();
    open(key === "diary" ? "journal" : key);
    if (key === "goals" && !(days[today()] || {}).goals) viewGoals();
    if (key === "ikigai") habits.openRule();
  }
  if (!reading) pages.home.append(home, mini);
  pages.progress.append(progress);
  const examList = el("div");
  pages.exams.append(examList);

  // Celebrate newly finished steps, once Home is in view with nothing on top of it
  let waiting = null, closeCheer = () => {};
  function maybeCheer() {
    if (reading || pages.home.hidden || !optionsOf(family, mode).cheer) return;
    clearTimeout(waiting);
    waiting = setTimeout(() => {
      if (pages.home.hidden) return;
      if (document.querySelector(".shade, .writer, #pinBox:not([hidden])")) return maybeCheer();
      const all = { days, tasks: data.tasks, journal: data.journal, goals: data.goals, exams, steps: steps() };
      const found = news(path[path.length - 1], todayList(all, { plan }), all);
      if (found) closeCheer = celebrate(box, found, { points: weekTotal(all), steps: all.steps, share: () => actions.share(false) });
    }, 600);
  }
  function drawProgress() {
    const all = { days, tasks: data.tasks, journal: data.journal, steps: steps() };
    const ctx = { name, mode, reading, kids: mode === "kids", family: own(), exams, plan, big: big(), view, redraw: drawProgress, actions };
    progress.replaceChildren(...progressPage(all, ctx));
    if (!reading) {
      mini.replaceChildren(miniProgress(all, name, () => open("progress"), isBirthday(born())));
      home.replaceChildren(...homeCards(all, ctx), checklist({ ...all, goals: data.goals, exams }, ctx, go));
    }
    const on = steps().includes("exams");
    // A child sees the results; the parent adds and changes them
    examList.replaceChildren(...(on ? [examsCard(exams, reading || mode === "adult", actions)] : []));
    maybeCheer();
  }

  const actions = {
    saveFamily: (patch) => habits.saveFamily(patch),
    editExam: (exam) => examForm(box, exam, (value) => habits.saveExam(exam && exam.id, value)),
    deleteExam: (exam) => confirm(tr("Delete this?")) && habits.deleteExam(exam.id),
    birthday: () => editBirthday(box, born(), (birthday) => habits.saveFamily({ birthday })),
    share: async (certificate) => {
      try {
        const answer = await remind(box, { days, tasks: data.tasks, journal: data.journal, goals: data.goals, steps: steps() }, { plan }, !reading);
        if (answer === "do") { open("home"); document.getElementById("checklist").scrollIntoView(); }
        if (answer !== "share") return;
        if (!reading && mode !== "adult" && !(await parentAgrees(path[1]))) return;
        const all = { days, tasks: data.tasks, journal: data.journal, steps: steps() };
        const points = weekTotal(all);
        const start = new Date();
        start.setDate(start.getDate() - ((start.getDay() + 1) % 7));
        const thisWeek = (date) => date >= today(start.getTime()) && date <= today();
        // Says what is part of the week, without showing any of it
        const includes = [
          data.journal.some((j) => thisWeek(j.date)) && tr("Diary") + " ✓",
          data.goals.length && tr("Goals") + " ✓",
          steps().includes("exams") && exams.length && tr("Exam results") + " ✓"
        ].filter(Boolean).join(", ");
        await openShare(box, { name: name || "Chiraku", level: grade(points, steps()), points, includes, certificate, birthday: isBirthday(born()) });
      } catch (error) {
        fail(error);
      }
    }
  };
  const habits = createHabits({ path, mode, reading, host: box, page: pages.habits, ikigaiPage: pages.ikigai, journal: () => data.journal, onChange: (next, f, x, p) => { days = next; family = f; exams = x; plan = p; drawProgress(); } });
  if (!reading) pages.tasks.append(el("h2", tr("Today")), taskForm);
  list("tasks", "tasks", reading ? "Tasks" : "");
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
    pages.tasks.append(parkBox);
  }
  list("tasks", "parked", reading ? "Parked" : "");
  if (!reading) pages.tasks.querySelector(".fold").append(lists.parked);

  // Windows. Home is the start; a parent reading sees everything on one page
  const open = (name) => {
    Object.entries(pages).forEach(([key, page]) => { page.hidden = !reading && key !== name; });
    const windowed = !reading && name !== "home" && name !== "family";
    document.body.classList.toggle("windowed", windowed);
    if (name === "home") maybeCheer();
    // So the phone's Back button closes the window instead of leaving the app
    if (windowed && !(history.state && history.state.chiraku)) history.pushState({ chiraku: true }, "");
    scrollTo(0, 0);
  };
  const back = () => (history.state && history.state.chiraku ? history.back() : open("home"));
  if (!reading) {
    // The diary writing page uses Back too: going back to this window must not leave it
    window.onpopstate = () => { if (!(history.state && (history.state.chiraku || history.state.writer))) open("home"); };
    // History of finished and deleted tasks
    pages.tasks.append(button(tr("🕘 Task history"), () => open("history"), "plain"));
    pages.history.append(button(tr("← Back to tasks"), () => open("tasks"), "plain"));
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
    pages.journal.append(button(tr("👨‍👩‍👧 Family memories"), () => open("memories"), "plain"));
    ["progress", "habits", "ikigai", "tasks", "journal", "goals", "exams"].forEach((key) => pages[key].prepend(button(tr("← Back to Home"), back, "plain back")));
    pages.memories.prepend(button(tr("← Back to diary"), () => open("journal"), "plain"));
  }

  if (!reading) {
    // Goals
    const form = el("form");
    const title = input(tr("My goal"), 100);
    const why = input(tr("Why does it matter to me?"), 200);
    const date = input("", 0, "date");
    const step = input(tr("My next small step"), 200);
    const picker = picturePicker({}, () => title.value);
    title.oninput = picker.draw;
    title.required = true;
    lists.goalForm = form;
    form.append(title, why, el("label", tr("Target date")), date, step, picker.node, el("button", tr("+ Add goal")));
    form.onsubmit = (e) => {
      e.preventDefault();
      if (!title.value.trim()) return;
      add("goals", { title: title.value.trim(), why: why.value.trim(), target: date.value, step: step.value.trim(), done: false, ...picker.value() });
      form.reset();
      picker.clear();
    };
    lists.goalFull = el("p", "", "note");
    lists.viewGoals = button(tr("🎯 View my goals"), viewGoals);
    pages.goals.append(el("h2", tr("My goals")), lists.viewGoals, lists.goalFull, form);
  }
  list("goals", "goals", reading ? "Goals" : "");
  if (!reading) {
    pages.goals.append(lists.goalFull, lists.goalForm); // your goals first, a new one below
  }

  // The colour, drawing or photo of an existing goal
  function changePicture(goal) {
    const shade = el("div", "", "shade");
    const form = el("form");
    const picker = picturePicker(goal, () => goal.title);
    form.append(el("h3", goal.title), picker.node, el("button", tr("Save")), button(tr("Cancel"), () => shade.remove(), "plain"));
    form.onsubmit = (e) => { e.preventDefault(); change("goals", goal.id, picker.value()); shade.remove(); };
    shade.append(form);
    box.append(shade);
  }
  // A small step moves the picture along its road
  function smallStep(goal) {
    if (!steps().includes("tasks")) return add("tasks", { text: goal.step || goal.title, goalId: goal.id, date: today(), done: true, doneAt: Date.now() });
    open("tasks");
    lists.goalPick.value = goal.id;
    const text = taskForm.querySelector("input");
    text.value = goal.step || "";
    text.focus();
  }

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
      card.append(el("h3", (g.done ? "🏆 " : "🎯 ") + g.title), goalView(g, data.tasks));
      if (g.why) card.append(el("p", tr("Why: ") + g.why));
      if (g.target) card.append(el("p", tr("By: ") + g.target));
      if (g.step && !g.done) card.append(el("p", tr("Next step: ") + g.step));
      if (reading) return;
      if (!g.done) card.append(
        button(tr(steps().includes("tasks") ? "➕ Today's small step" : "✅ I did a small step"), () => smallStep(g)),
        button(tr("I did it!"), () => change("goals", g.id, { done: true })));
      else card.append(button(tr("Reopen"), () => {
        if (data.goals.filter((x) => !x.done).length >= (mode === "kids" ? 1 : 3)) alert(tr("Finish a goal first."));
        else change("goals", g.id, { done: false });
      }));
      card.append(button(tr("🎨 Picture"), () => changePicture(g), "plain"));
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
      lists.viewGoals.hidden = !active.length;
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
  stops.push(diary.stop, habits.stop, () => closeGoals(), () => { clearTimeout(waiting); closeCheer(); });

  return open;
}
