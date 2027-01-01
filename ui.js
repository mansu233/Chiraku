// Small helpers shared by the screens
import { tr } from "./lang.js";

export function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}
export function button(label, action, className) {
  const node = el("button", label, className);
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
