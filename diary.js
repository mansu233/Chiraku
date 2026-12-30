// The diary: write today, look back on a calendar, search, favourites and family memories
import { db } from "./firebase-config.js";
import { collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot }
  from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import { tr, lang } from "./lang.js";
import { el, button, input, today, tidy, editBox } from "./ui.js";
import { drawingPad, picture } from "./draw.js";

const FACES = ["😄", "🙂", "😐", "😟", "😢"];
const STICKERS = ["🏫", "⚽", "👨‍👩‍👧", "🍲", "📚", "🌳", "🎨", "🕌"];
const IDEAS = [
  "One good thing today", "One thing I tried", "One small step for tomorrow",
  "What did I learn? Explain it to a 5-year-old", "What did I do well?",
  "What was hard? What did it teach me?", "What am I thankful for?"
];
const locale = lang === "ml" ? "ml-IN" : "en-GB";
const niceDate = (date) => new Date(date + "T12:00:00").toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "long", year: "numeric" });

export function createDiary({ path, mode, reading, name, page, memoryPage, host, add, change, remove, fail }) {
  const uid = path[1];
  const owner = path[3] || uid;
  const memory = (id) => doc(db, "users", uid, "memories", id);
  let entries = [];
  let chosen = today();
  let month = today().slice(0, 7);
  const fresh = new Set(); // a child's entries the parent has not seen before

  const share = (j) => {
    setDoc(memory(j.id), {
      owner, name, date: j.date, text: j.text || "", feeling: j.feeling || "",
      stickers: j.stickers || "", drawing: j.drawing || "", createdAt: j.createdAt
    }).then(() => change("journal", j.id, { shared: true })).catch(fail);
  };
  const unshare = (id) => deleteDoc(memory(id)).then(() => change("journal", id, { shared: false })).catch(fail);

  // ---- writing today's page ----
  page.append(el("h2", reading ? tr("Diary") : tr("My diary")));
  if (!reading) {
    let feeling = "";
    const stickers = new Set();
    const form = el("form");
    const error = el("p", "", "error");
    const faces = el("div", "", "faces");
    FACES.forEach((face) => {
      const b = button(face, () => {
        feeling = face;
        [...faces.children].forEach((c) => c.classList.toggle("picked", c === b));
      }, "face");
      faces.append(b);
    });
    form.append(el("h3", niceDate(today())), el("p", tr("How do you feel?")), faces);

    let boxes = [];
    let pad = null;
    let text = null;
    if (mode === "kids") {
      const stickerRow = el("div", "", "stickers");
      STICKERS.forEach((s) => {
        const b = button(s, () => {
          if (stickers.has(s)) stickers.delete(s); else stickers.add(s);
          b.classList.toggle("picked", stickers.has(s));
        }, "sticker");
        stickerRow.append(b);
      });
      boxes = [["🌟", "One good thing"], ["✋", "One thing I tried"], ["💫", "One wish"]].map(([icon, label]) => {
        const field = input(icon + " " + tr(label), 300);
        field.dataset.icon = icon;
        return field;
      });
      pad = drawingPad();
      form.append(stickerRow, ...boxes, el("p", tr("Draw something")), pad.node);
    } else {
      text = input(tr("Write in English or Malayalam"), 5000, "area");
      const idea = el("p", "", "note");
      idea.hidden = true;
      let next = 0;
      const ideas = [...IDEAS, "Will this matter in 10 days, 10 months, 10 years?"];
      form.append(button(tr("💡 Ideas"), () => { idea.hidden = false; idea.textContent = tr(ideas[next++ % ideas.length]); }, "plain"), idea, text);
    }
    form.append(error, el("button", tr("Save")));
    form.onsubmit = (e) => {
      e.preventDefault();
      const written = mode === "kids"
        ? boxes.filter((b) => b.value.trim()).map((b) => b.dataset.icon + " " + b.value.trim()).join("\n")
        : text.value.trim();
      const drawing = pad ? pad.picture() : "";
      if (!feeling && !written && !stickers.size && !drawing) {
        error.textContent = tr("Pick a face or write something.");
        return;
      }
      error.textContent = "";
      add("journal", { text: written, feeling, stickers: [...stickers].join(""), drawing, date: today(), seen: mode === "adult" });
      chosen = today();
      month = chosen.slice(0, 7);
      form.reset();
      feeling = "";
      stickers.clear();
      if (pad) pad.clear();
      form.querySelectorAll(".picked.face, .picked.sticker").forEach((n) => n.classList.remove("picked"));
      render(entries);
    };
    page.append(form);
  }

  // ---- looking back ----
  const newBox = el("div");
  const wing = el("p", "", "wing");
  const calendar = el("div", "", "card calendar");
  const search = input(tr("Search my diary"), 100, "search");
  let favouritesOnly = false;
  const favouriteButton = button(tr("❤️ Favourites"), () => {
    favouritesOnly = !favouritesOnly;
    favouriteButton.classList.toggle("picked", favouritesOnly);
    render(entries);
  }, "plain toggle");
  const heading = el("h3");
  const list = el("div");
  search.oninput = () => render(entries);
  page.append(newBox, wing, calendar, search, favouriteButton, heading, list);

  function drawCalendar() {
    const [year, number] = month.split("-").map(Number);
    const move = (step) => {
      const d = new Date(year, number - 1 + step, 1, 12);
      month = today(d.getTime()).slice(0, 7);
      render(entries);
    };
    const top = el("div", "", "monthRow");
    const back = button("‹", () => move(-1), "plain");
    const forward = button("›", () => move(1), "plain");
    back.setAttribute("aria-label", tr("Previous month"));
    forward.setAttribute("aria-label", tr("Next month"));
    top.append(back, el("strong", new Date(year, number - 1, 1).toLocaleDateString(locale, { month: "long", year: "numeric" })), forward);
    const grid = el("div", "", "days");
    for (let i = 0; i < 7; i++) grid.append(el("small", new Date(2023, 0, 1 + i).toLocaleDateString(locale, { weekday: "narrow" })));
    for (let i = 0; i < new Date(year, number - 1, 1).getDay(); i++) grid.append(el("span"));
    const length = new Date(year, number, 0).getDate();
    for (let day = 1; day <= length; day++) {
      const date = month + "-" + String(day).padStart(2, "0");
      const found = entries.filter((j) => j.date === date).sort((a, b) => b.createdAt - a.createdAt);
      const b = button(String(day), () => { chosen = date; search.value = ""; render(entries); },
        "day" + (date === chosen ? " picked" : "") + (date === today() ? " now" : ""));
      if (found.length) b.append(el("span", (found.find((j) => j.feeling) || {}).feeling || "✏️"));
      grid.append(b);
    }
    calendar.replaceChildren(top, grid);
  }

  function entryCard(j) {
    const card = el("div", "", "card");
    card.append(el("small", niceDate(j.date) + (j.edited ? tr(" · edited") : "")));
    const words = ((j.feeling || "") + " " + (j.text || "")).trim();
    if (words) card.append(el("p", words, "entry"));
    if (j.stickers) card.append(el("p", j.stickers, "bigStickers"));
    const image = picture(j.drawing);
    if (image) card.append(image);
    if (j.star) card.append(el("p", tr("⭐ A star from your parent")));
    if (j.note) card.append(el("p", "💬 " + j.note, "note"));
    if (j.shared) card.append(el("small", tr("Shared with family")));

    if (reading) {
      card.append(
        button(tr(j.star ? "Remove star" : "⭐ Give a star"), () => change("journal", j.id, { star: !j.star })),
        button(tr("💬 Write a kind note"), () => {
          const note = prompt(tr("Your note"), j.note || "");
          if (note !== null) change("journal", j.id, { note: note.trim().slice(0, 300) });
        }, "plain"));
    } else {
      const editable = () => mode === "adult" || j.date === today();
      card.append(
        button(j.favourite ? "❤️" : "🤍", () => change("journal", j.id, { favourite: !j.favourite }), "plain"),
        button(tr(j.shared ? "Stop sharing" : "Share with family"), () => (j.shared ? unshare(j.id) : share(j)), "plain"));
      card.lastChild.previousSibling.setAttribute("aria-label", tr("Favourite"));
      if (editable()) card.append(button(tr("Edit"), () => editBox(host, "Edit entry", [
        { key: "feeling", label: "Feeling", value: j.feeling, type: "select",
          options: [["", "No face"], ...FACES.map((f) => [f, f, true])] },
        { key: "text", label: "Entry", value: j.text, type: "area", max: 5000 }
      ], (v) => {
        if (!editable()) return "This entry can only be changed on the day it was written.";
        if (!v.feeling && !v.text && !j.drawing && !j.stickers) return "Pick a face or write something.";
        change("journal", j.id, { ...v, edited: true, seen: mode === "adult" });
        if (j.shared) share({ ...j, ...v });
      }), "plain"));
      if (mode === "adult") card.append(button(tr("Delete"), () => {
        if (!confirm(tr("Delete this?"))) return;
        if (j.shared) deleteDoc(memory(j.id)).catch(fail);
        remove("journal", j.id);
      }, "plain"));
    }
    tidy(card);
    return card;
  }

  function render(all) {
    entries = all;
    const newest = (a, b) => b.createdAt - a.createdAt;

    if (reading) {
      entries.filter((j) => j.seen === false).forEach((j) => { fresh.add(j.id); change("journal", j.id, { seen: true }); });
      const unread = entries.filter((j) => fresh.has(j.id)).sort(newest);
      newBox.replaceChildren(...(unread.length ? [el("h3", tr("🔵 New entries")), ...unread.map(entryCard)] : []));
    }

    const days = new Set(entries.map((j) => j.date)).size;
    wing.textContent = days ? tr("🪶 My wing: {n} feathers", { n: days }) : "";
    drawCalendar();

    const text = search.value.trim().toLowerCase();
    let found = entries;
    if (text) found = found.filter((j) => [j.text, j.note, j.date, j.feeling, j.stickers].join(" ").toLowerCase().includes(text));
    if (favouritesOnly) found = found.filter((j) => j.favourite);
    if (!text && !favouritesOnly) found = found.filter((j) => j.date === chosen);
    heading.textContent = text ? tr("Search results") : favouritesOnly ? tr("❤️ Favourites") : niceDate(chosen);
    list.replaceChildren(...[...found].sort(newest).map(entryCard));
    if (!found.length) list.append(el("p", tr(entries.length ? "Nothing here." : "Your story starts here."), "empty"));
  }

  // ---- family memories: only what someone chose to share ----
  let stop = () => {};
  if (memoryPage) {
    const memories = el("div");
    memoryPage.append(el("h2", tr("Family memories")), memories);
    stop = onSnapshot(collection(db, "users", uid, "memories"), (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => b.createdAt - a.createdAt);
      memories.replaceChildren();
      if (!items.length) memories.append(el("p", tr("No shared memories yet."), "empty"));
      for (const m of items) {
        const card = el("div", "", "card");
        card.append(el("h3", m.name), el("small", niceDate(m.date)));
        const words = ((m.feeling || "") + " " + (m.text || "")).trim();
        if (words) card.append(el("p", words, "entry"));
        if (m.stickers) card.append(el("p", m.stickers, "bigStickers"));
        const image = picture(m.drawing);
        if (image) card.append(image);
        // Your own memory, or any memory if you are the parent
        if (m.owner === owner || mode === "adult") card.append(button(tr("Remove from family page"), () => {
          deleteDoc(memory(m.id)).then(() => {
            const source = m.owner === uid ? ["users", uid] : ["users", uid, "children", m.owner];
            return updateDoc(doc(db, ...source, "journal", m.id), { shared: false });
          }).catch(fail);
        }, "plain"));
        tidy(card);
        memories.append(card);
      }
    }, fail);
  }

  render([]);
  return { render, stop };
}
