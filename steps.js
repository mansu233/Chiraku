// The daily steps. The admin chooses them for members, and a parent for each child
import { tr } from "./lang.js";
import { el, button } from "./ui.js";

// key, picture, name, marks a day
export const STEPS = [
  ["habits", "✨", "My 4–4–1", 40],
  ["goals", "🎯", "View my goals", 5],
  ["calm", "🌿", "Calm minute", 5],
  ["diary", "📖", "Diary", 5],
  ["ikigai", "🌸", "Ikigai", 5],
  ["tasks", "✅", "Tasks (bonus)", 0],
  ["exams", "📝", "Exam results", 0] // starts off, gives no marks
];
export const ALL = STEPS.map((s) => s[0]).filter((key) => key !== "exams"); // the steps everyone starts with
export const withExams = (steps, on) => (on ? [...steps, "exams"] : steps);

// The steps found in every list given. An empty or missing list means all of them
export const stepsShown = (...lists) => {
  const shown = ALL.filter((key) => lists.every((list) => !Array.isArray(list) || !list.length || list.includes(key)));
  return shown.length ? shown : ALL;
};
// Main marks possible in a day with these steps
export const mainMax = (steps) => STEPS.reduce((n, s) => n + (!steps || steps.includes(s[0]) ? s[3] : 0), 0) || 60;

// Tick boxes. allowed: what can be offered. save gets the ticked keys
export function chooseSteps(host, title, allowed, current, save) {
  const shade = el("div", "", "shade");
  const form = el("form");
  const error = el("p", "", "error");
  form.append(el("h3", title), el("p", tr("Ticked steps are shown. Hiding a step deletes nothing."), "note"), error);
  const ticks = STEPS.filter((s) => allowed.includes(s[0])).map(([key, picture, name]) => {
    const row = el("label", "", "option");
    const tick = el("input");
    tick.type = "checkbox";
    tick.value = key;
    tick.checked = current.includes(key);
    row.append(tick, el("span", picture + " " + tr(name)));
    form.append(row);
    return tick;
  });
  form.append(el("button", tr("Save")), button(tr("Cancel"), () => shade.remove(), "plain"));
  form.onsubmit = (e) => {
    e.preventDefault();
    const chosen = ticks.filter((t) => t.checked).map((t) => t.value);
    // At least one step that gives main marks, so the bird can grow
    if (!chosen.some((key) => key !== "tasks" && key !== "exams")) { error.textContent = tr("Keep at least one step that gives marks."); return; }
    shade.remove();
    save(chosen);
  };
  shade.append(form);
  host.append(shade);
}
