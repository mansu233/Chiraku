// Small helpers shared by the screens
import { tr } from "./lang.js";

export function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}
// Line icons, drawn to match the bottom bar. A label that starts with one of these pictures gets the icon instead
const ICONS = {
  pen: "M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3",
  leaf: "M5 19C4 10 10 5 20 4c0 11-6 16-14 14M5 20c3-5 6-8 10-10",
  park: "M6 3h12v18l-6-4-6 4z",
  clock: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l4 2",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
  family: "M8 11a3 3 0 100-6 3 3 0 000 6zM2 20c0-4 3-6 6-6s6 2 6 6M17 11a2.5 2.5 0 100-5M17 14c3 0 5 2 5 5",
  book: "M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14",
  sound: "M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 010 6M19.500 6.500a8 8 0 010 11",
  camera: "M3 8h4l2-3h6l2 3h4v11H3zM12 10a3.500 3.500 0 100 7 3.500 3.500 0 000-7z",
  mic: "M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3",
  draw: "M12 3a9 9 0 000 18c3 0 1-4 4-4h3c1 0 2-2 2-5 0-5-4-9-9-9zM8 9h.01M12 7h.01M16 9h.01M7 13h.01",
  smile: "M12 3a9 9 0 100 18 9 9 0 000-18zM8 14c2 3 6 3 8 0M9 9h.01M15 9h.01",
  idea: "M9 18h6M10 21h4M12 3a6 6 0 00-3 11c1 1 1 2 1 4h4c0-2 0-3 1-4a6 6 0 00-3-11z",
  tag: "M3 12V3h9l9 9-9 9zM7.500 7.500h.01",
  theme: "M3 17a9 9 0 0118 0M7 17a5 5 0 0110 0M3 20h18",
  share: "M12 15V3M8 7l4-4 4 4M5 12v9h14v-9"
};
const PICTURES = [["✏️", "pen"], ["🌿", "leaf"], ["🅿️", "park"], ["🕘", "clock"], ["📋", "copy"], ["👨‍👩‍👧", "family"], ["📖", "book"], ["🔊", "sound"], ["📤", "share"]];
export function icon(name) {
  const box = document.createElement("span");
  box.className = "icon";
  box.setAttribute("aria-hidden", "true");
  box.innerHTML = `<svg viewBox="0 0 24 24"><path d="${ICONS[name]}"/></svg>`; // fixed shapes only
  return box;
}
export function button(label, action, className) {
  const found = PICTURES.find(([picture]) => label.startsWith(picture + " "));
  const node = el("button", found ? "" : label, className);
  if (found) node.append(icon(found[1]), label.slice(found[0].length + 1));
  node.type = "button";
  node.onclick = action;
  return node;
}
export function input(placeholder, max, type = "text") {
  const node = el(type === "area" ? "textarea" : "input");
  if (type !== "area") node.type = type;
  node.placeholder = placeholder;
  if (max) node.maxLength = max;
  return node;
}
export function today(time = Date.now()) {
  const d = new Date(time);
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
// Moves a card's buttons into one neat row
export function tidy(card) {
  const buttons = [...card.querySelectorAll(":scope > button")];
  if (!buttons.length) return;
  const row = el("div", "", "actions");
  row.append(...buttons);
  card.append(row);
}
// fields: { key, label, value, type: "text" | "area" | "date" | "select", max, options }
export function editBox(parent, title, fields, save) {
  const shade = el("div", "", "shade");
  const form = el("form");
  const error = el("p", "", "error");
  const inputs = {};
  form.append(el("h3", tr(title)), error);
  let more = null;
  for (const f of fields) {
    if (f.heading) { form.append(el("h4", f.heading)); more = null; continue; }
    let node;
    if (f.type === "select") {
      node = el("select");
      node.append(...f.options.map(([value, label, own]) => new Option(own ? label : tr(label), value)));
    } else node = input("", f.max, f.type);
    node.value = f.value || "";
    const label = el("label", tr(f.label));
    label.append(node);
    inputs[f.key] = node;
    if (!f.more) { more = null; form.append(label); continue; }
    if (!more) {
      more = el("details");
      more.append(el("summary", tr("More (optional)")));
      form.append(more);
    }
    more.append(label);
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
