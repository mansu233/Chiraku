// Diary word helper: a short row of words to tap. A fixed list kept in the app, so it is free and works offline
import { lang, tr } from "./lang.js";
import { el, button } from "./ui.js";

// word, picture (optional)
const list = (text) => text.split("|").map((x) => x.split("~"));

const EN = {
  start: list("Today I~📅|I feel~💛|I liked~👍|I~🙂"),
  I: list("played~⚽|read~📖|ate~🍚|went~🚶|saw~👀|made~🎨|helped~🤝"),
  after: {
    played: list("football~⚽|cricket~🏏|a game~🎲|with my friend~🧒|in the park~🌳"),
    read: list("a book~📖|a story~📚|with Mum~👩|with Dad~👨"),
    ate: list("rice~🍚|fruit~🍎|biryani~🍛|ice cream~🍦|breakfast~🥣"),
    went: list("to school~🏫|to the park~🌳|to the shop~🛒|to the beach~🏖️|home~🏠"),
    saw: list("a bird~🐦|a cat~🐱|the moon~🌙|my friend~🧒|a flower~🌸"),
    made: list("a drawing~🎨|a new friend~🧒|something new~✨|food with Mum~🍳"),
    helped: list("Mum~👩|Dad~👨|my friend~🧒|at home~🏠"),
    feel: list("happy~😊|sad~😢|tired~😴|proud~🥹|excited~🤩|angry~😠"),
    liked: list("my school~🏫|playing~⚽|the food~🍲|my friend~🧒|my family~👨‍👩‍👧")
  },
  more: list("and~➕|with my family~👨‍👩‍👧|because~❓|It was fun.~🎉|. ~⏹️"),
  questions: ["Who made you smile today?", "What was the best thing you ate?", "What did you learn today?",
    "Who did you help today?", "What made you laugh?", "What do you want to do tomorrow?", "What was a little hard today?"]
};

// Malayalam puts the verb at the end, so whole short phrases are offered
const ML = {
  start: list("ഇന്ന് ഞാൻ~📅|എനിക്ക്~💛"),
  I: list("കളിച്ചു~⚽|വായിച്ചു~📖|ഭക്ഷണം കഴിച്ചു~🍚|പാർക്കിൽ പോയി~🌳|സ്കൂളിൽ പോയി~🏫|കൂട്ടുകാരെ കണ്ടു~🧒|ചിത്രം വരച്ചു~🎨|അമ്മയെ സഹായിച്ചു~🤝"),
  feel: list("സന്തോഷം തോന്നി~😊|സങ്കടം തോന്നി~😢|ക്ഷീണം തോന്നി~😴|അഭിമാനം തോന്നി~🥹"),
  more: list("ഞാൻ~🙂|കൂട്ടുകാരോടൊപ്പം~🧒|വീട്ടിൽ~🏠|സ്കൂളിൽ~🏫|നല്ല രസമായിരുന്നു.~🎉"),
  questions: ["ഇന്ന് ആരാണ് നിന്നെ ചിരിപ്പിച്ചത്?", "ഇന്ന് കഴിച്ചതിൽ ഏറ്റവും ഇഷ്ടപ്പെട്ടത് എന്താണ്?", "ഇന്ന് എന്ത് പഠിച്ചു?",
    "ഇന്ന് ആരെ സഹായിച്ചു?", "നാളെ എന്ത് ചെയ്യാനാണ് ഇഷ്ടം?", "ഇന്ന് അല്പം പ്രയാസമായി തോന്നിയത് എന്താണ്?"]
};

// What to offer after the words typed so far
export function suggest(before, language = lang) {
  const set = language === "ml" ? ML : EN;
  const sentence = before.split(/[.!?\n]/).pop().trim();
  if (!sentence) return set.start;
  if (language === "ml") {
    if (/ഞാൻ$/.test(sentence)) return ML.I;
    if (/എനിക്ക്$/.test(sentence)) return ML.feel;
    return ML.more;
  }
  const line = sentence.toLowerCase().replace(/^[^a-z]+/, "");
  if (/(^|\s)i$/.test(line)) return EN.I;
  if (/\bi (feel|felt|am|was)$/.test(line)) return EN.after.feel;
  const last = line.split(/\s+/).pop();
  return (Object.hasOwn(EN.after, last) && EN.after[last]) || EN.more;
}

const OWN_WORDS_AFTER = 3; // taps

// area() gives the text box to write into
export function wordHelper({ area, big }) {
  const box = el("div", "", "wordHelper" + (big ? " big" : ""));
  const row = el("div", "", "chips words");
  const question = el("p", "", "note");
  const nudge = el("p", "", "note");
  question.hidden = nudge.hidden = true;
  const voice = window.speechSynthesis;
  const canSpeak = !!voice && (lang === "en" || voice.getVoices().some((v) => v.lang.toLowerCase().startsWith("ml")));
  let hear = false, heard = "", taps = 0, asked = 0;

  const before = () => {
    const node = area();
    return node.value.slice(0, node.selectionStart ?? node.value.length);
  };
  function say(word) {
    voice.cancel();
    const line = new SpeechSynthesisUtterance(word);
    line.lang = lang === "ml" ? "ml-IN" : "en-GB";
    line.rate = 0.8;
    voice.speak(line);
  }
  function add(word) {
    const node = area();
    const at = node.selectionStart ?? node.value.length;
    let head = node.value.slice(0, at);
    const tail = node.value.slice(node.selectionEnd ?? at);
    if (word === ". ") head = head.replace(/\s+$/, "");
    else if (head && !/\s$/.test(head)) head += " ";
    const piece = word === ". " || /\s$/.test(word) || /^\s/.test(tail) ? word : word + " ";
    if (node.maxLength > 0 && (head + piece + tail).length > node.maxLength) return;
    node.value = head + piece + tail;
    node.setSelectionRange(head.length + piece.length, head.length + piece.length);
    node.dispatchEvent(new Event("input", { bubbles: true }));
    if (++taps >= OWN_WORDS_AFTER) { nudge.textContent = tr("Now add one thing in your own words ✏️"); nudge.hidden = false; }
    refresh();
  }

  const tap = (node) => { node.onpointerdown = (e) => e.preventDefault(); return node; }; // keeps the keyboard open

  function refresh() {
    row.scrollLeft = 0;
    row.replaceChildren(...suggest(before()).map(([word, picture]) => {
      const label = (picture ? picture + " " : "") + (word === ". " ? tr("Full stop") : word);
      const chip = tap(el("button", label, "chip")); // not button(): the words keep their coloured pictures
      chip.type = "button";
      chip.onclick = () => {
        if (hear && heard !== word) {
          heard = word;
          say(word === ". " ? tr("Full stop") : word);
          [...row.children].forEach((c) => c.classList.toggle("picked", c === chip));
          return;
        }
        heard = "";
        add(word);
      };
      return chip;
    }));
  }

  const tools = el("div", "", "chips");
  tools.append(tap(button(tr("🎲 Surprise me"), () => {
    const all = (lang === "ml" ? ML : EN).questions;
    question.textContent = "❓ " + all[(asked++ + new Date().getDate()) % all.length];
    question.hidden = false;
  }, "chip")));
  if (canSpeak) {
    const toggle = tap(button(tr("🔊 Hear first"), () => {
      hear = !hear;
      heard = "";
      toggle.classList.toggle("picked", hear);
      toggle.setAttribute("aria-pressed", hear);
      refresh();
    }, "chip"));
    toggle.setAttribute("aria-pressed", "false");
    tools.append(toggle);
  }
  box.append(row, tools, question, nudge);
  return { node: box, refresh };
}
