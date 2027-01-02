// The full screen writing page
import { tr } from "./lang.js";
import { el, button, input, today, icon } from "./ui.js";
import { THEMES, THEME_NAMES, currentTheme, setTheme } from "./theme.js";
import { drawingPad } from "./draw.js";
import { wordHelper } from "./words.js";
import { shrinkPhoto, recordVoice, isPhoto, isVoice, VOICE_SECONDS } from "./media.js";

export const FACES = ["😄", "🙂", "😐", "😟", "😢"];
export const TAGS = ["Family", "School", "Friends", "Travel", "Personal"];
const STICKERS = ["🏫", "⚽", "👨‍👩‍👧", "🍲", "📚", "🌳", "🎨", "🕌", "🎂", "🎉", "🌟", "✈️"];
const IDEAS = [
  "One good thing today", "One thing I tried", "One small step for tomorrow",
  "What did I learn? Explain it to a 5-year-old", "What did I do well?",
  "What was hard? What did it teach me?", "What am I thankful for?"
];
const BOXES = [["🌟", "One good thing"], ["✋", "One thing I tried"], ["💫", "One wish"]];

// Our own pictures for the bottom of the page
const star = (x, y, s) => `<circle cx="${x}" cy="${y}" r="${s}" fill="#ffe27a"/>`;
const WING = (x, y, colour) => `<path transform="translate(${x} ${y}) scale(.2)" fill="${colour}" d="M82 418C62 262 176 112 448 82C446 128 416 160 366 170C398 176 416 176 430 172C416 222 372 252 312 254C340 266 356 268 372 266C350 312 306 338 248 332C270 348 286 352 298 352C254 408 176 432 82 418Z"/>`;
const ART = {
  night: `<path fill="#cfe4ff" d="M92 14a58 58 0 1 0 52 88a48 48 0 0 1-52-88z"/>${WING(150, 22, "#ffffff")}${star(268, 30, 3)}${star(296, 62, 2)}${star(240, 84, 2.5)}${star(40, 40, 2)}${star(180, 16, 2)}`,
  morning: `<circle cx="78" cy="96" r="46" fill="#ffd23f"/>${WING(160, 20, "#0b63ad")}<path fill="#8fd08a" d="M0 108q80-34 170 0t150 0v22H0z"/>`,
  paper: WING(120, 26, "#9bc4e4")
};

export function openWriter({ host, mode, entry, save, helper, big }) {
  const kids = mode === "kids";
  const editing = !!entry;
  const e = entry || {};
  const state = {
    feeling: e.feeling || "", stickers: new Set((e.stickers || "").match(/\p{Extended_Pictographic}(\uFE0F|\u200D\p{Extended_Pictographic}\uFE0F?)*/gu) || []),
    tags: new Set(e.tags || []), photo: isPhoto(e.photo) ? e.photo : "", voice: isVoice(e.voice) ? e.voice : "",
    theme: currentTheme()
  };
  let dirty = false;
  let recorder = null;
  let starting = false;
  let closed = false;

  const page = el("div", "", "writer" + (kids ? " big" : ""));
  const inner = el("div", "", "writerInner");
  const message = el("p", "", "writerError");
  message.setAttribute("role", "status");
  const changed = () => { dirty = true; message.textContent = ""; };

  // top bar
  const top = el("div", "", "writerTop");
  const close = button("✕", () => leave(), "ghost");
  close.setAttribute("aria-label", tr("Close"));
  const saveButton = button(tr("Save"), () => submit(), "saveButton");
  top.append(close, saveButton);

  // date and feeling
  let date = null;
  const dateRow = el("div", "", "dateRow");
  if (!kids && !editing) {
    date = input("", 0, "date");
    date.value = date.max = today();
    date.setAttribute("aria-label", tr("Date"));
    date.onchange = changed;
    dateRow.append(date);
  } else dateRow.append(el("strong", e.date || today()));

  const faces = el("div", "", "faces");
  FACES.forEach((face) => {
    const b = button(face, () => {
      state.feeling = state.feeling === face ? "" : face;
      [...faces.children].forEach((c) => c.classList.toggle("picked", c.textContent === state.feeling));
      changed();
    }, "face" + (state.feeling === face ? " picked" : ""));
    faces.append(b);
  });

  const title = input(tr("Title"), 100);
  title.className = "writerTitle";
  title.value = e.title || "";
  title.oninput = changed;

  // words
  const area = (placeholder, max, value) => {
    const node = input(placeholder, max, "area");
    node.value = value;
    node.oninput = changed;
    return node;
  };
  let text = null;
  let boxes = [];
  const words = el("div");
  if (kids) {
    const lines = (e.text || "").split("\n");
    boxes = BOXES.map(([icon, label]) => {
      const node = area(icon + " " + tr(label), 300, lines.filter((l) => l.startsWith(icon + " ")).map((l) => l.slice(icon.length + 1)).join("\n"));
      node.dataset.icon = icon;
      node.rows = 2;
      return node;
    });
    words.append(...boxes);
    const rest = lines.filter((l) => l && !BOXES.some(([icon]) => l.startsWith(icon + " "))).join("\n");
    if (rest) { text = area("", 5000, rest); words.append(text); }
  } else {
    text = area(tr("Write in English or Malayalam"), 5000, e.text || "");
    text.className = "writerText";
    words.append(text);
  }

  // words to tap, above the writing boxes
  let helperNode = null;
  if (helper) {
    const areas = [...boxes, ...(text ? [text] : [])];
    let target = areas[0];
    const help = wordHelper({ area: () => target, big });
    areas.forEach((node) => {
      ["focus", "input", "click", "keyup"].forEach((type) => node.addEventListener(type, () => { target = node; help.refresh(); }));
    });
    help.refresh();
    helperNode = help.node;
  }

  // things added to the page
  const chosen = el("p", "", "bigStickers");
  const showStickers = () => { chosen.textContent = [...state.stickers].join(" "); };
  const photoBox = el("div");
  function showPhoto() {
    photoBox.replaceChildren();
    if (!state.photo) return;
    const image = el("img", "", "drawing");
    image.src = state.photo;
    image.alt = tr("Photo");
    photoBox.append(image, button(tr("Remove photo"), () => { state.photo = ""; changed(); showPhoto(); }, "ghost"));
  }
  const voiceBox = el("div");
  function showVoice() {
    voiceBox.replaceChildren();
    if (!state.voice) return;
    const player = el("audio");
    player.controls = true;
    player.src = state.voice;
    voiceBox.append(player, button(tr("Remove voice note"), () => { state.voice = ""; changed(); showVoice(); }, "ghost"));
  }

  // panels opened from the toolbar
  const panels = {};
  const panel = (name) => {
    panels[name] = el("div", "", "panel");
    panels[name].hidden = true;
    return panels[name];
  };
  const toggle = (name) => {
    const show = panels[name].hidden;
    Object.values(panels).forEach((p) => { p.hidden = true; });
    panels[name].hidden = !show;
    if (show) panels[name].scrollIntoView({ block: "nearest" });
  };

  const pad = drawingPad(changed);
  if (e.drawing) pad.load(e.drawing);
  panel("draw").append(pad.node);

  const stickerRow = el("div", "", "stickers");
  STICKERS.forEach((s) => {
    const b = button(s, () => {
      if (state.stickers.has(s)) state.stickers.delete(s); else state.stickers.add(s);
      b.classList.toggle("picked", state.stickers.has(s));
      showStickers();
      changed();
    }, "sticker" + (state.stickers.has(s) ? " picked" : ""));
    stickerRow.append(b);
  });
  panel("stickers").append(stickerRow);

  const file = el("input");
  file.type = "file";
  file.accept = "image/*";
  file.hidden = true;
  file.onchange = async () => {
    if (!file.files[0]) return;
    message.textContent = tr("Preparing the photo...");
    try {
      state.photo = await shrinkPhoto(file.files[0]);
      changed();
      showPhoto();
    } catch {
      message.textContent = tr("This photo could not be opened.");
    }
    file.value = "";
  };

  const recordButton = button(tr("🔴 Start recording"), async () => {
    if (recorder) return recorder.stop();
    if (starting) return;
    starting = true;
    try {
      const made = await recordVoice(
        (data) => { recorder = null; recordButton.textContent = tr("🔴 Start recording"); state.voice = data; changed(); showVoice(); },
        (left) => { recordButton.textContent = tr("⏹ Stop ({n} seconds left)", { n: left }); });
      if (closed) made.cancel(); else recorder = made;
    } catch {
      message.textContent = tr("Cannot use the microphone. Please allow it in your browser.");
    }
    starting = false;
  }, "ghost");
  panel("voice").append(el("p", tr("Record up to {n} seconds.", { n: VOICE_SECONDS })), recordButton);

  const idea = el("p", "", "note");
  let next = 0;
  const ideas = kids ? IDEAS.slice(0, 3) : [...IDEAS, "Will this matter in 10 days, 10 months, 10 years?"];
  panel("ideas").append(idea);

  const tagRow = el("div", "", "chips");
  const custom = input(tr("Your own tag"), 20);
  custom.oninput = changed;
  [...new Set([...TAGS, ...state.tags])].forEach((tag) => {
    const b = button("# " + (TAGS.includes(tag) ? tr(tag) : tag), () => {
      if (state.tags.has(tag)) state.tags.delete(tag); else state.tags.add(tag);
      b.classList.toggle("picked", state.tags.has(tag));
      changed();
    }, "chip" + (state.tags.has(tag) ? " picked" : ""));
    tagRow.append(b);
  });
  panel("tags").append(tagRow, custom);

  const themeRow = el("div", "", "chips");
  THEMES.forEach((theme) => {
    themeRow.append(button(tr(THEME_NAMES[theme]), () => {
      state.theme = theme;
      setTheme(theme); // the whole app changes, so every page matches
      paint();
    }, "chip"));
  });
  panel("theme").append(themeRow);

  const tools = el("div", "", "tools");
  const tool = (name, label, action) => {
    const b = button("", action, "ghost");
    b.append(icon(name), el("small", tr(label)));
    tools.append(b);
  };
  tool("camera", "Photo", () => file.click());
  tool("mic", "Voice", () => toggle("voice"));
  tool("draw", "Draw", () => toggle("draw"));
  tool("smile", "Stickers", () => toggle("stickers"));
  tool("idea", "Idea", () => { idea.textContent = tr(ideas[next++ % ideas.length]); panels.ideas.hidden = true; toggle("ideas"); });
  tool("tag", "Tags", () => toggle("tags"));
  tool("theme", "Theme", () => toggle("theme"));
  if (kids) panels.draw.hidden = false;

  const art = el("div", "", "art");
  art.setAttribute("aria-hidden", "true");
  function paint() {
    page.dataset.theme = state.theme;
    art.innerHTML = `<svg viewBox="0 0 320 130">${ART[state.theme]}</svg>`; // fixed pictures only
  }

  inner.append(top, dateRow, faces, title, ...(helperNode ? [helperNode] : []), words, chosen, photoBox, voiceBox, tools, message, ...Object.values(panels), file, art);
  page.append(inner);
  paint();
  showStickers();
  showPhoto();
  showVoice();

  function submit() {
    if (recorder || starting) { message.textContent = tr("Stop the recording first."); return; }
    let written = boxes.filter((b) => b.value.trim()).map((b) => b.dataset.icon + " " + b.value.trim()).join("\n");
    if (text) written = [written, text.value.trim()].filter(Boolean).join("\n");
    const own = custom.value.trim();
    const data = {
      title: title.value.trim(), text: written, feeling: state.feeling, stickers: [...state.stickers].join(""),
      tags: [...new Set([...state.tags, ...(own ? [own] : [])])], drawing: pad.picture(),
      photo: state.photo, voice: state.voice, theme: state.theme
    };
    if (!data.title && !data.text && !data.feeling && !data.stickers && !data.drawing && !data.photo && !data.voice) {
      message.textContent = tr("Pick a face or write something.");
      return;
    }
    if (data.drawing.length + data.photo.length + data.voice.length > 900000) {
      message.textContent = tr("This page is too big. Remove the photo or voice note.");
      return;
    }
    const problem = save(data, date ? date.value || today() : e.date || today());
    if (problem) message.textContent = tr(problem);
    else destroy(true);
  }

  // Closing: ask first if something was written. The phone's back button works too.
  const sure = () => !(dirty || recorder) || confirm(tr("Close without saving?"));
  function onBack() {
    if (sure()) destroy(false);
    else history.pushState({ writer: true }, "");
  }
  function destroy(goBack) {
    if (closed) return;
    closed = true;
    if (recorder) recorder.cancel();
    window.removeEventListener("popstate", onBack);
    page.remove();
    document.body.classList.remove("writing");
    if (goBack && history.state && history.state.writer) history.back();
  }
  function leave() { if (sure()) destroy(true); }

  history.pushState({ writer: true }, "");
  window.addEventListener("popstate", onBack);
  document.body.classList.add("writing");
  host.append(page);
  return { close: () => destroy(true) };
}
