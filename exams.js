// Optional school exam results: several subjects, totals, and an optional photo of the paper.
// They are kept apart from daily marks, so the bird rewards effort, not scores.
import { tr } from "./lang.js";
import { el, button, input, today } from "./ui.js";
import { shrinkPhoto, isPhoto } from "./media.js";

const percent = (subjects) => {
  const got = subjects.reduce((n, x) => n + x.m, 0), of = subjects.reduce((n, x) => n + x.o, 0);
  return { got, of, pc: of ? Math.round(got / of * 100) : 0 };
};
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function examsCard(exams, canEdit, actions) {
  const card = el("div", "", "card");
  card.append(el("h3", tr("📝 Exam results")));
  if (canEdit) card.append(button(tr("+ Add exam"), () => actions.editExam(null)));
  const ordered = [...exams].sort((a, b) => b.date.localeCompare(a.date));
  if (!ordered.length) card.append(el("p", tr("No exam results yet."), "empty"));
  ordered.forEach((exam, i) => {
    const box = el("div", "", "exam");
    const table = el("table");
    const sum = percent(exam.subjects);
    box.append(el("strong", exam.name), el("small", " " + exam.date));
    exam.subjects.forEach((x) => {
      const row = el("tr");
      // the same subject in the exam before this one
      const earlier = ordered.slice(i + 1).map((e) => e.subjects.find((y) => same(y.s, x.s))).find(Boolean);
      const now = Math.round(x.m / x.o * 100), before = earlier ? Math.round(earlier.m / earlier.o * 100) : null;
      row.append(el("td", x.s), el("td", x.m + " / " + x.o),
        el("td", before === null ? "" : now > before ? "▲ " + (now - before) + "%" : tr("before {n}%", { n: before }), "change"));
      table.append(row);
    });
    const totalRow = el("tr", "", "totalRow");
    totalRow.append(el("td", tr("Total")), el("td", sum.got + " / " + sum.of), el("td", sum.pc + "%"));
    table.append(totalRow);
    box.append(table);
    if (isPhoto(exam.photo)) {
      const more = el("details");
      const picture = el("img", "", "photo");
      picture.src = exam.photo;
      picture.alt = tr("Exam paper");
      more.append(el("summary", tr("📷 Exam paper")), picture);
      box.append(more);
    }
    if (canEdit) {
      const row = el("div", "", "actions");
      row.append(button(tr("Edit"), () => actions.editExam(exam), "plain"), button(tr("Delete"), () => actions.deleteExam(exam), "plain"));
      box.append(row);
    }
    card.append(box);
  });
  return card;
}

export function examForm(host, exam, save) {
  const shade = el("div", "", "shade");
  const form = el("form");
  form.noValidate = true;
  const error = el("p", "", "error");
  const name = input(tr("Exam name (like Term 1)"), 40);
  const date = input("", 0, "date");
  const rows = el("div");
  let photo = exam && isPhoto(exam.photo) ? exam.photo : "";
  name.value = exam ? exam.name : "";
  date.value = exam ? exam.date : today();

  function addRow(x = {}) {
    const row = el("div", "", "subjectRow");
    const subject = input(tr("Subject"), 30);
    const mark = input(tr("Mark"), 0, "number");
    const of = input(tr("Out of"), 0, "number");
    subject.value = x.s || "";
    mark.value = x.m ?? "";
    of.value = x.o ?? "";
    mark.min = of.min = 0;
    mark.step = of.step = "any";
    row.append(subject, mark, of);
    rows.append(row);
  }
  (exam ? exam.subjects : [{}, {}, {}]).forEach(addRow);

  const pick = el("input");
  pick.type = "file";
  pick.accept = "image/*";
  const preview = el("div");
  const showPhoto = () => {
    preview.replaceChildren();
    if (!photo) return;
    const picture = el("img", "", "photo");
    picture.src = photo;
    picture.alt = tr("Exam paper");
    preview.append(picture, button(tr("Remove photo"), () => { photo = ""; pick.value = ""; showPhoto(); }, "plain"));
  };
  pick.onchange = async () => {
    if (!pick.files[0]) return;
    try { photo = await shrinkPhoto(pick.files[0]); showPhoto(); }
    catch { error.textContent = tr("That photo could not be read."); }
  };
  showPhoto();

  const label = el("label", tr("Photo of the exam paper (optional)"));
  label.append(pick);
  form.append(el("h3", tr("📝 Exam results")), name, date, rows, button(tr("+ Add subject"), () => addRow(), "plain"),
    label, preview, error, el("button", tr("Save")), button(tr("Cancel"), () => shade.remove(), "plain"));
  form.onsubmit = (e) => {
    e.preventDefault();
    const subjects = [...rows.children].map((row) => {
      const [s, m, o] = row.querySelectorAll("input");
      return { s: s.value.trim(), m: m.value, o: o.value };
    }).filter((x) => x.s || x.m !== "" || x.o !== "");
    const wrong = subjects.some((x) => !x.s || x.m === "" || !(Number(x.o) > 0) || !(Number(x.m) >= 0) || Number(x.m) > Number(x.o));
    if (!name.value.trim() || !date.value || !subjects.length) error.textContent = tr("Please add the exam name and at least one subject.");
    else if (wrong) error.textContent = tr("Check each subject: name, mark and out of. The mark cannot be more than out of.");
    else {
      save({ name: name.value.trim(), date: date.value, subjects: subjects.map((x) => ({ s: x.s, m: Number(x.m), o: Number(x.o) })), photo });
      shade.remove();
    }
  };
  shade.append(form);
  host.append(shade);
}
