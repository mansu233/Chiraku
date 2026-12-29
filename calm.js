// Calm minute: slow breathing, then noticing what is around you, with the phone's voice
import { lang, tr } from "./lang.js";

let shade = null;
let run = 0; // changes when stopped, so old steps quietly end

export function closeCalm() {
  run++;
  if (window.speechSynthesis) speechSynthesis.cancel();
  if (shade) shade.remove();
  shade = null;
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function voices() {
  return window.speechSynthesis ? speechSynthesis.getVoices() : [];
}
function voiceForLanguage() {
  return voices().find((v) => v.lang.toLowerCase().startsWith(lang));
}

// Speaks a line and waits until it ends (or gives up after a while)
function speak(text) {
  if (!window.speechSynthesis) return Promise.resolve();
  const voice = voiceForLanguage();
  if (!voice && voices().length) return Promise.resolve();
  speechSynthesis.cancel();
  const line = new SpeechSynthesisUtterance(text);
  line.lang = lang === "ml" ? "ml-IN" : "en-IN";
  if (voice) line.voice = voice;
  line.rate = 0.85;
  return new Promise((resolve) => {
    line.onend = line.onerror = resolve;
    setTimeout(resolve, 9000);
    speechSynthesis.speak(line);
  });
}

export function openCalm(forKids) {
  closeCalm();
  let sound = true;
  voices(); // asks the phone to load its voices

  const make = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    if (tag === "button") node.type = "button";
    return node;
  };
  shade = make("div", "", "shade");
  const box = make("div", "", "card calm");
  const circle = make("div", "", "breath");
  const words = make("p", tr("🎧 Sit somewhere quiet. Earbuds help, at a low volume."), "calmWords");
  words.setAttribute("aria-live", "polite");
  const safety = make("p", tr("Do not use this while driving or walking near traffic. If you feel dizzy, stop and breathe normally."), "note");
  const noVoice = make("p", tr("This phone has no Malayalam voice. You can follow the words on the screen."), "note");
  noVoice.hidden = true;
  const toggle = make("button", tr("Voice on"), "plain");
  const test = make("button", tr("🔊 Test voice"), "plain");
  const start = make("button", tr("Start"));
  const close = make("button", tr("Close"), "plain");

  const checkVoice = () => {
    noVoice.hidden = !(lang === "ml" && (!window.speechSynthesis || (voices().length && !voiceForLanguage())));
  };
  toggle.onclick = () => {
    sound = !sound;
    toggle.textContent = tr(sound ? "Voice on" : "Voice off");
    if (!sound && window.speechSynthesis) speechSynthesis.cancel();
  };
  test.onclick = () => { checkVoice(); speak(tr("Breathe in through your nose")); };
  close.onclick = closeCalm;

  start.onclick = async () => {
    const mine = ++run;
    checkVoice();
    safety.hidden = test.hidden = start.hidden = true;
    close.textContent = tr("Stop");

    // Each step: words on screen, spoken, and a minimum time
    const step = async (text, ms, size) => {
      if (mine !== run) return;
      words.textContent = tr(text);
      if (size) {
        circle.style.transitionDuration = ms + "ms";
        circle.style.transform = "scale(" + size + ")";
      }
      await Promise.all([sound ? speak(tr(text)) : null, pause(ms)]);
    };

    for (let i = 0; i < 3; i++) {
      await step(forKids ? "Breathe in, like filling a balloon" : "Breathe in through your nose", 4000, 1.5);
      await step(forKids ? "Blow out slowly" : "Breathe out slowly through your mouth", 6000, 0.8);
    }
    await step("Look around. Name three things you can see.", 12000);
    await step("Listen. Name two sounds you can hear.", 10000);
    await step("Touch something. Notice how it feels.", 8000);
    await step(forKids
      ? "Well done. If something still worries you, tell a grown-up you trust."
      : "Well done. If something still bothers you, park it, or wash your face and take a short walk.", 0);
    if (mine === run) close.textContent = tr("Close");
  };

  box.append(make("h3", tr("Calm minute")), circle, words, safety, noVoice, start, toggle, test, close);
  shade.append(box);
  document.body.append(shade);
  checkVoice();
}
