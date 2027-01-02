// Gentle ways to keep going: beat your own week, "I did it in real life", stars, a family promise and Friday time.
// Each one can be switched on or off. Nothing here compares one person with another.
import { tr, lang } from "./lang.js";
import { el, button, input, today } from "./ui.js";
import { weekStart, shift, marks, weekTotal, grade, BIRDS } from "./progress.js";
import { words } from "./ikigai.js";
import { isBirthday, balloons } from "./birthday.js";

export const OPTIONS = [
  ["beat", "Beat your own week", true],
  ["note", "“I did it in real life” lines", true],
  ["star", "Stars from a parent", true],
  ["promise", "Family promise", true],
  ["cert", "Bird certificate", true],
  ["friday", "Friday family time", true],
  ["cheer", "Celebrations 🎉", true],
  ["words", "Diary word helper", (mode) => !!mode && mode !== "adult"],
  ["big", "Large pictures and buttons", (mode) => mode === "kids"]
];
const FOR_CHILD_ONLY = ["star", "promise"];
// Some start on or off depending on whose page it is; a parent can change any of them
export const optionsOf = (family, mode) => Object.fromEntries(OPTIONS.map(([key, , on]) =>
  [key, (family.options || {})[key] ?? (typeof on === "function" ? on(mode) : on)]));

// this week so far against the same days of last week
export function beatText(data) {
  const start = weekStart(today());
  const last = shift(start, -7);
  let mine = 0, before = 0;
  for (let i = 0; i < 7 && shift(start, i) <= today(); i++) {
    mine += marks(shift(start, i), data).total;
    before += marks(shift(last, i), data).total;
  }
  if (before && mine > before) return tr("🎯 {n} marks more than this time last week!", { n: mine - before });
  const whole = weekTotal(data, last);
  return whole ? tr("🎯 Your own mark to beat: {n} from last week", { n: whole }) : "";
}

// The lines written this week about doing a rule in real life
export function notesCard(data, start) {
  const rows = [];
  for (let i = 6; i >= 0; i--) {
    const date = shift(start, i);
    Object.entries((data.days[date] || {}).notes || {}).forEach(([rule, text]) => {
      if (words(Number(rule))) rows.push([date, words(Number(rule))[0], text]);
    });
  }
  if (!rows.length) return null;
  const card = el("div", "", "card");
  card.append(el("h3", tr("In real life this week")));
  rows.forEach(([date, rule, text]) => card.append(el("p", "“" + text + "”", "handwriting"), el("small", date + " · " + rule)));
  return card;
}

// Three ready words for the parent's mood and what the child did
const MOODS = [["happy", "😊", "Happy"], ["proud", "🥹", "Proud"], ["cheer", "💪", "Encouraging"]];
const WORDS = {
  kind: { happy: ["Sweet", "Lovely", "Kind"], proud: ["Wonderful", "Thoughtful", "Brilliant"], cheer: ["Keep going", "Nice try", "You can"] },
  effort: { happy: ["Yay", "Great", "Super"], proud: ["Champion", "Amazing", "Strong"], cheer: ["Keep it up", "Step by step", "Go on"] },
  hello: { happy: ["Love you", "Big hug", "Smile"], proud: ["My star", "So proud", "Special"], cheer: ["I'm here", "Try one", "Together"] }
};

export function activity(day = {}) {
  const notes = Object.values(day.notes || {});
  if (notes.length) return { kind: "kind", text: notes[notes.length - 1] };
  if ((day.ikigai || []).length) return { kind: "kind", text: tr("Practised an Ikigai rule") };
  if (Object.values(day.done || {}).some((x) => x === "A" || x === "B")) return { kind: "effort", text: tr("Finished a 4–4–1 action") };
  return { kind: "hello", text: "" };
}

// Shown to the parent while reading a child's space: send a star, set the promise
export function parentCards(data, { family, view, redraw, actions, name }) {
  const options = optionsOf(family);
  const nodes = [];
  if (options.star) {
    const card = el("div", "", "card");
    const did = activity(data.days[today()]);
    card.append(el("h3", tr("⭐ Send a star to {name}", { name })));
    if (did.text) card.append(el("p", tr("Today: {text}", { text: did.text })));
    card.append(el("p", tr("How do you feel?")));
    const moods = el("div", "", "chips");
    MOODS.forEach(([key, picture, label]) => {
      const chip = button(picture + " " + tr(label), () => { view.mood = key; redraw(); }, "chip" + (view.mood === key ? " picked" : ""));
      chip.setAttribute("aria-pressed", view.mood === key);
      moods.append(chip);
    });
    card.append(moods);
    if (view.mood) {
      const extra = input(tr("Add a few words (optional)"), 80);
      extra.value = view.extra || "";
      extra.oninput = () => { view.extra = extra.value; };
      const choices = el("div", "", "actions");
      WORDS[did.kind][view.mood].forEach((word) => choices.append(button("⭐ " + tr(word), () => {
        actions.saveFamily({ star: { date: today(), word, text: extra.value.trim() } });
        view.mood = view.extra = "";
        redraw();
      })));
      card.append(extra, el("small", tr("Tap a word to send it.")), choices);
    }
    if (family.star && family.star.date === today()) card.append(el("p", tr("Sent today: {word}", { word: tr(family.star.word) }), "note"));
    nodes.push(card);
  }
  if (options.promise) {
    const now = family.promise || {};
    const form = el("form");
    const pick = el("select");
    BIRDS.slice(1).forEach((b, i) => pick.append(new Option(tr(b[1]), String(i + 1))));
    pick.value = String(now.level || 2);
    const reward = input(tr("Like: picnic together"), 80);
    reward.value = now.text || "";
    form.append(el("p", tr("🎁 Family promise")), el("label", tr("When the bird is")), pick, reward, el("button", tr("Save"), "plain"));
    form.onsubmit = (e) => {
      e.preventDefault();
      actions.saveFamily({ promise: { level: Number(pick.value), text: reward.value.trim() } });
    };
    nodes.push(form);
  }
  return nodes;
}

// The cards at the top of Home
export function homeCards(data, { family, mode, name }) {
  const options = optionsOf(family, mode);
  const child = mode !== "adult";
  const nodes = [];
  if (isBirthday(family.birthday)) nodes.push(balloons(tr("Happy birthday, {name}!", { name }), tr("Have a lovely day.")));
  const star = family.star;
  if (child && options.star && star && star.date >= shift(today(), -2)) {
    const card = el("div", "", "card center starCard");
    card.append(el("p", "⭐", "bigStar"), el("h3", tr(star.word)), el("p", star.text || ""), el("small", tr("A star from your parent")));
    nodes.push(card);
  }
  const promise = family.promise;
  if (child && options.promise && promise && promise.text && BIRDS[promise.level]) {
    const reached = grade(weekTotal(data), data.steps) >= promise.level;
    nodes.push(el("p", reached
      ? tr("🎉 You reached it! {reward}", { reward: promise.text })
      : tr("🎁 {bird} = {reward}", { bird: tr(BIRDS[promise.level][1]), reward: promise.text }), "card"));
  }
  if (options.friday && new Date(today() + "T12:00:00").getDay() === 5) {
    nodes.push(el("p", tr("👨‍👧 Friday family time: share one good thing from this week together."), "card"));
  }
  return nodes;
}

export function optionsCard({ family, reading, view, actions, mode }) {
  const options = optionsOf(family, mode);
  const box = el("details", "", "card");
  box.open = !!view.optionsOpen;
  box.ontoggle = () => { view.optionsOpen = box.open; };
  box.append(el("summary", tr("⚙️ Options")));
  OPTIONS.filter(([key]) => reading || !FOR_CHILD_ONLY.includes(key)).forEach(([key, label]) => {
    const tick = el("input");
    tick.type = "checkbox";
    tick.checked = options[key];
    tick.onchange = () => actions.saveFamily({ options: { ...(family.options || {}), [key]: tick.checked } });
    const row = el("label", "", "option");
    row.append(tick, el("span", tr(label)));
    box.append(row);
  });
  box.append(button(tr("🎂 Birthday"), actions.birthday, "plain"));
  return box;
}
