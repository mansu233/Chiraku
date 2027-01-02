// Pictures for goals: our own drawings (or the person's photo), a colour, and a road that moves with small steps
import { tr } from "./lang.js";
import { el, button, input, today } from "./ui.js";
import { shrinkPhoto, isPhoto } from "./media.js";

export const STEPS_NEEDED = 20;
const COLOURS = [["#2f7de1", "Blue"], ["#e5484d", "Red"], ["#2f9e5b", "Green"], ["#f5a623", "Yellow"],
  ["#8a5cd1", "Purple"], ["#ec5f98", "Pink"], ["#3a3f4b", "Black"], ["#c9ced8", "White"]];

const LINE = 'stroke="#2b3550" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"';
const wheel = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#2b3550"/><circle cx="${x}" cy="${y}" r="${r / 2.500}" fill="#c9ced8"/>`;
// key, name, words that suggest it, drawing. c is the chosen colour
export const ART = [
  ["car", "Car", /\b(car|jeep|vehicle)\b|കാർ|വണ്ടി/i, (c) => `<path d="M8 66q0-14 12-16l10-18q3-5 10-5h24q7 0 11 6l10 16q9 2 9 13v8H8z" fill="${c}" ${LINE}/><path d="M34 34h14v15H27zM54 34h9l10 15H54z" fill="#dff1ff" ${LINE}/>${wheel(28, 72, 10)}${wheel(74, 72, 10)}`],
  ["house", "House", /\b(house|home|flat|villa)\b|വീട്/i, (c) => `<path d="M20 46v40h60V46z" fill="${c}" ${LINE}/><path d="M10 50l40-36 40 36z" fill="#b5523b" ${LINE}/><path d="M42 86V64h16v22z" fill="#8a5a33" ${LINE}/><path d="M26 56h11v11H26zM63 56h11v11H63z" fill="#dff1ff" ${LINE}/>`],
  ["bike", "Bike", /\b(bike|bicycle|cycle|motorbike|scooter)\b|സൈക്കിൾ|ബൈക്ക്/i, (c) => `<g fill="none" ${LINE}><circle cx="24" cy="66" r="18"/><circle cx="76" cy="66" r="18"/></g><path d="M24 66l16-28h24L50 66zM40 38l10 28M64 38l12 28" fill="none" stroke="${c}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><path d="M34 34h12M62 38l-4-10h10" fill="none" ${LINE}/>`],
  ["study", "Study", /\b(study|exam|read|book|school|college|degree|course|pass|learn|english)\b|പഠി|വായി|പരീക്ഷ|പുസ്തക/i, (c) => `<path d="M50 30C38 20 20 20 10 26v52c10-6 28-6 40 4 12-10 30-10 40-4V26c-10-6-28-6-40 4z" fill="${c}" ${LINE}/><path d="M50 34c-9-7-23-8-33-4v40c10-3 24-2 33 5 9-7 23-8 33-5V30c-10-4-24-3-33 4zM50 34v41" fill="#fff" ${LINE}/>`],
  ["travel", "Travel", /\b(travel|trip|umrah|hajj|visit|tour|flight|abroad|holiday)\b|യാത്ര|ഉംറ|ഹജ്ജ്/i, (c) => `<path d="M8 54l14-4 12 9 16-5-22-28 11-3 34 22 13-4q10-1 9 6-2 5-10 8L31 73q-6 1-10-3z" fill="${c}" ${LINE}/><path d="M14 86h70" fill="none" ${LINE}/>`],
  ["money", "Savings", /\b(money|save|saving|savings|riyal|rupee|loan|debt|business|income)\b|പണം|സമ്പാദ|കടം/i, (c) => `<path d="M28 30h44v8c8 5 12 12 12 24 0 18-12 26-34 26S16 80 16 62c0-12 4-19 12-24z" fill="${c}" ${LINE}/><path d="M26 22h48v9H26z" fill="#8a5a33" ${LINE}/><circle cx="50" cy="63" r="14" fill="#ffd23f" ${LINE}/><path d="M50 55v16" fill="none" ${LINE}/>`],
  ["health", "Health", /\b(health|walk|run|weight|exercise|gym|swim|sport|fit)\b|ആരോഗ്യ|നടക്ക|ഓട്ട|വ്യായാമ/i, (c) => `<path d="M50 86C20 66 10 52 10 38c0-22 30-26 40-6 10-20 40-16 40 6 0 14-10 28-40 48z" fill="${c}" ${LINE}/><path d="M18 50h20l7-14 10 28 7-14h20" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`],
  ["phone", "Gadget", /\b(phone|mobile|laptop|computer|tablet|watch|camera)\b|ഫോൺ|ലാപ്ടോപ്/i, (c) => `<rect x="28" y="10" width="44" height="80" rx="9" fill="${c}" ${LINE}/><rect x="34" y="20" width="32" height="56" rx="3" fill="#dff1ff" ${LINE}/><circle cx="50" cy="83" r="3.500" fill="#fff"/>`],
  ["star", "Star", null, (c) => `<path d="M50 8l12 27 29 3-22 20 6 29-25-15-25 15 6-29L9 38l29-3z" fill="${c}" ${LINE}/>`]
];

export const artFor = (title) => (ART.find((a) => a[2] && a[2].test(title || "")) || ART[ART.length - 1])[0];
const hex = (c) => (COLOURS.some((x) => x[0] === c) ? c : COLOURS[0][0]);

// goal: { title, picture, color, photo }
export function goalPicture(goal, className) {
  const node = el("div", "", "goalArt " + (className || ""));
  node.setAttribute("role", "img");
  node.setAttribute("aria-label", goal.title || "");
  if (isPhoto(goal.photo)) {
    const image = el("img");
    image.src = goal.photo;
    image.alt = "";
    node.append(image);
  } else {
    const art = ART.find((a) => a[0] === (goal.picture || artFor(goal.title))) || ART[ART.length - 1];
    node.innerHTML = `<svg viewBox="0 0 100 100">${art[3](hex(goal.color))}</svg>`; // fixed drawings only
  }
  return node;
}

// How far along: finished tasks for this goal out of the number of steps chosen
export function goalProgress(goal, tasks) {
  const need = goal.need > 0 ? goal.need : STEPS_NEEDED;
  const done = tasks.filter((t) => t.done && t.goalId === goal.id).length;
  return { need, done, part: goal.done ? 1 : Math.min(1, done / need) };
}

export function daysLeft(target) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(target || "")) return null;
  return Math.round((new Date(target + "T12:00:00") - new Date(today() + "T12:00:00")) / 86400000);
}
function countdown(goal) {
  const left = daysLeft(goal.target);
  if (left === null || goal.done) return "";
  if (left > 0) return tr("⏳ {n} days to go", { n: left });
  if (left === 0) return tr("🌟 Today is the day!");
  return tr("The date has passed. It's fine to choose a new one.");
}

// The picture, sketch-like at first and in full colour at the end, with a road to the flag
export function goalView(goal, tasks) {
  const { need, done, part } = goalProgress(goal, tasks);
  const box = el("div", "", "goalView");
  const main = goalPicture(goal, "large");
  main.style.filter = `grayscale(${(1 - part) * 0.75}) opacity(${0.65 + part * 0.35})`;
  const road = el("div", "", "road");
  const track = el("div", "", "lane");
  const mover = goalPicture(goal, "mover");
  mover.style.left = part * 100 + "%";
  track.append(mover);
  road.append(track, el("span", "🏁", "flag"));
  box.append(main, road, el("small", goal.done ? tr("🏆 You arrived!") : tr("{n} of {m} small steps", { n: Math.min(done, need), m: need })));
  const days = countdown(goal);
  if (days) box.append(el("p", days, "countdown"));
  return box;
}

// Choose a picture, its colour and the number of steps. title() gives the goal's words for "Auto"
export function picturePicker(goal, title) {
  const value = { picture: goal.picture || "", color: hex(goal.color), photo: isPhoto(goal.photo) ? goal.photo : "" };
  const node = el("div", "", "picker");
  const preview = el("div", "", "preview");
  const kinds = el("div", "", "kinds");
  const colours = el("div", "", "swatches");
  const need = input("", 0, "number");
  need.min = 1;
  need.max = 500;
  need.value = goal.need || STEPS_NEEDED;
  const file = el("input");
  file.type = "file";
  file.accept = "image/*";
  file.hidden = true;
  const own = button(tr("📷 My own photo"), () => file.click(), "plain");
  const noPhoto = button(tr("Remove photo"), () => { value.photo = ""; draw(); }, "link");
  const problem = el("p", "", "error");

  function draw() {
    preview.replaceChildren(goalPicture({ ...value, title: title() }, "large"));
    kinds.replaceChildren(...[["", "Auto"], ...ART].map(([key, name]) => {
      const chip = button("", () => { value.picture = key; value.photo = ""; draw(); }, "kind" + (value.picture === key && !value.photo ? " picked" : ""));
      chip.setAttribute("aria-label", tr(name));
      chip.setAttribute("aria-pressed", value.picture === key);
      if (key) chip.append(goalPicture({ picture: key, color: value.color }, "tiny"));
      else chip.append(tr(name));
      return chip;
    }));
    [...colours.children].forEach((b, i) => {
      b.classList.toggle("picked", COLOURS[i][0] === value.color);
      b.setAttribute("aria-pressed", COLOURS[i][0] === value.color);
    });
    colours.hidden = !!value.photo;
    noPhoto.hidden = !value.photo;
  }
  COLOURS.forEach(([colour, name]) => {
    const b = button("", () => { value.color = colour; draw(); }, "swatch");
    b.style.background = colour;
    b.setAttribute("aria-label", tr(name));
    colours.append(b);
  });
  file.onchange = async () => {
    if (!file.files[0]) return;
    try { value.photo = await shrinkPhoto(file.files[0]); problem.textContent = ""; draw(); }
    catch { problem.textContent = tr("That photo could not be read."); }
    file.value = "";
  };
  const label = el("label", tr("How many small steps to get there?"));
  label.append(need);
  node.append(preview, kinds, colours, file, own, noPhoto, problem, label);
  draw();
  return {
    node, draw,
    value: () => ({ ...value, need: Math.min(500, Math.max(1, Math.round(Number(need.value)) || STEPS_NEEDED)) }),
    clear: () => { Object.assign(value, { picture: "", photo: "" }); need.value = STEPS_NEEDED; draw(); }
  };
}
