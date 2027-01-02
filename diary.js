// The diary: write today, look back on a calendar, search, favourites and family memories
import { db } from "./firebase-config.js";
import { collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot }
  from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import { tr, lang } from "./lang.js";
import { el, button, input, today, tidy } from "./ui.js";
import { picture } from "./draw.js";
import { openWriter, TAGS } from "./writer.js";
import { isPhoto, isVoice } from "./media.js";

const locale = lang === "ml" ? "ml-IN" : "en-GB";
const niceDate = (date) => new Date(date + "T12:00:00").toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "long", year: "numeric" });

// Everything written on a page, shown the same way in the diary and on the family page
function contents(card, j) {
  if (j.title) card.append(el("h3", j.title, "handwriting"));
  const words = ((j.feeling || "") + " " + (j.text || "")).trim();
  if (words) card.append(el("p", words, "entry handwriting"));
  if (j.stickers) card.append(el("p", j.stickers, "bigStickers"));
  const image = picture(j.drawing);
  if (image) card.append(image);
  if (isPhoto(j.photo)) {
    const photo = el("img", "", "drawing");
    photo.src = j.photo;
    photo.alt = tr("Photo");
    card.append(photo);
  }
  if (isVoice(j.voice)) {
    const player = el("audio");
    player.controls = true;
    player.src = j.voice;
    card.append(player);
  }
  if (Array.isArray(j.tags) && j.tags.length) {
    card.append(el("small", j.tags.map((t) => "# " + (TAGS.includes(t) ? tr(t) : t)).join("  ")));
  }
}

export function createDiary({ path, mode, reading, name, page, memoryPage, host, add, change, remove, fail, helping }) {
  const uid = path[1];
  const owner = path[3] || uid;
  const memory = (id) => doc(db, "users", uid, "memories", id);
  let entries = [];
  let chosen = today();
  let month = today().slice(0, 7);
  const fresh = new Set(); // a child's entries the parent has not seen before

  const share = (j) => {
    setDoc(memory(j.id), {
      owner, name, date: j.date, title: j.title || "", text: j.text || "", feeling: j.feeling || "",
      stickers: j.stickers || "", tags: j.tags || [], theme: j.theme || "", drawing: j.drawing || "",
      photo: j.photo || "", voice: j.voice || "", createdAt: j.createdAt
    }).then(() => change("journal", j.id, { shared: true })).catch(fail);
  };
  const unshare = (id) => deleteDoc(memory(id)).then(() => change("journal", id, { shared: false })).catch(fail);

  // ---- writing ----
  let writer = null;
  const mayEdit = (j) => mode === "adult" || j.date === today();
  function write(j) {
    writer = openWriter({
      host, mode, entry: j, ...helping(),
      save: (data, date) => {
        if (j) {
          if (!mayEdit(j)) return "This entry can only be changed on the day it was written.";
          change("journal", j.id, { ...data, edited: true, seen: mode === "adult" });
          if (j.shared) share({ ...j, ...data });
        } else {
          add("journal", { ...data, date, seen: mode === "adult" });
          chosen = date;
          month = date.slice(0, 7);
          search.value = "";
          render(entries);
        }
      }
    });
  }
  page.append(el("h2", reading ? tr("Diary") : tr("My diary")));
  if (!reading) page.append(button(tr("✏️ Write"), () => write(null), "writeButton"));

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
    contents(card, j);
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
      card.append(
        button(j.favourite ? "❤️" : "🤍", () => change("journal", j.id, { favourite: !j.favourite }), "plain"),
        button(tr(j.shared ? "Stop sharing" : "Share with family"), () => (j.shared ? unshare(j.id) : share(j)), "plain"));
      card.lastChild.previousSibling.setAttribute("aria-label", tr("Favourite"));
      if (mayEdit(j)) card.append(button(tr("Edit"), () => write(j), "plain"));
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
      // mark each new entry as seen once, even if this page is drawn again first
      entries.filter((j) => j.seen === false && !fresh.has(j.id)).forEach((j) => { fresh.add(j.id); change("journal", j.id, { seen: true }); });
      const unread = entries.filter((j) => fresh.has(j.id)).sort(newest);
      newBox.replaceChildren(...(unread.length ? [el("h3", tr("🔵 New entries")), ...unread.map(entryCard)] : []));
    }

    const days = new Set(entries.map((j) => j.date)).size;
    wing.textContent = days ? tr("🪶 My wing: {n} feathers", { n: days }) : "";
    drawCalendar();

    const text = search.value.trim().toLowerCase();
    let found = entries;
    if (text) found = found.filter((j) => [j.title, j.text, j.note, j.date, j.feeling, j.stickers, ...(j.tags || []).flatMap((t) => [t, tr(t)])].join(" ").toLowerCase().includes(text));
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
        contents(card, m);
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
  const unwatch = stop;
  return { render, stop: () => { if (writer) writer.close(); unwatch(); } };
}
