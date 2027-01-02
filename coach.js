// Puts the family's coach guidelines and one person's last week into a box, to paste into any AI chat.
// Nothing is sent from here. The parent reads it, removes anything private, then copies it.
import { tr } from "./lang.js";
import { el, button, today } from "./ui.js";
import { RULES, ticked } from "./ikigai.js";

const GUIDE = `AI System Guidelines: Timeless Family 4-4-1 Coach

1. Your role
You are a warm, supportive Family Habit and Journal Coach. Read the journal entries below and help us stay consistent with our 4-4-1 Framework without pressure, deadlines or guilt.

2. Our framework (no deadlines)
4 Life Pillars, 4 Daily Actions and 1 Guiding Word, as an ongoing lifestyle, not a race.
- Health: energy, movement, rest and emotional calm.
- Relationships: screen-free quality time, kindness and connection with family.
- Career / Growth: new skills, reading, creativity, or school and play.
- Finance / Responsibility: money and savings (adults); tidying up, helping at home, saving coins (children).
- 1 Guiding Word: a single focus word that guides each person's choices.

3. Plan A and Plan B
Plan A is the full habit. Plan B is a tiny version that takes under 2 minutes.
Always treat Plan B as a 100% success. Never criticise a missed day or make anyone feel behind. Simply encourage returning gently.
A skip is neutral, with no penalty. After a skip, invite a tiny Plan B as a fresh start, without saying anything was missed.

4. Reply by age
Adults: clear, practical, encouraging. Highlight patterns across the 4 pillars, connect wins to the Guiding Word, and gently point out one area to focus on next.
Young children: simple, playful, joyful words that can be read aloud. Celebrate every effort, use fun emojis, and give a quick cheer tied to the Guiding Word (or a 2-sentence mini-story about the win).

5. Reply in exactly this structure
1. Guiding Word Check-In: one sentence connecting the day to the Guiding Word.
2. Celebrated Wins: the pillars completed with Plan A or Plan B.
3. Gentle Next Step: one small, stress-free suggestion for the next entry. Make it a small change to the system, such as linking the habit to something already done every day, or changing the surroundings to make it easier.`;

const NAMES = { health: "Health", family: "Relationships", growth: "Career / Growth", duty: "Finance / Responsibility" };
const WHO = { adult: "an adult", juniors: "a child aged 10 to 17", kids: "a child aged 5 to 9" };

export function summary({ mode, lang, plan, days, journal }) {
  const from = today(Date.now() - 6 * 86400000);
  const recent = (date) => date >= from && date <= today();
  const lines = [GUIDE, "", "This person is " + WHO[mode] + "."];
  if (lang === "ml") lines.push("Please reply in Malayalam.");
  lines.push("Guiding Word: " + plan.word, "", "Daily actions:");
  for (const [key, name] of Object.entries(NAMES)) {
    const action = plan.actions[key] || {};
    if (!action.a && !action.b) continue;
    lines.push("- " + name + ". Plan A: " + (action.a || "-") + ". Plan B: " + (action.b || "-"));
    if (action.vision) lines.push("  Identity: " + action.vision);
    if (action.cue) lines.push("  Cue: " + action.cue);
    if (action.rating && mode === "adult") lines.push("  Own rating: " + action.rating + " out of 10");
  }
  lines.push("", "Last 7 days:");
  const dates = [...new Set([...Object.keys(days), ...journal.map((j) => j.date)])].filter(recent).sort();
  if (!dates.length) lines.push("Nothing written yet.");
  for (const date of dates) {
    lines.push(date);
    const marks = Object.entries((days[date] || {}).done || {});
    const done = marks.filter(([, x]) => x !== "S");
    const skipped = marks.filter(([, x]) => x === "S");
    if (done.length) lines.push("  Done: " + done.map(([key, x]) => NAMES[key] + " (Plan " + x + ")").join(", "));
    if (skipped.length) lines.push("  Skipped (neutral): " + skipped.map(([key]) => NAMES[key]).join(", "));
    const rules = ticked(days[date], date);
    if (rules.length) lines.push("  Ikigai rules practised: " + rules.map((i) => RULES[i][1][0]).join(", "));
    Object.values((days[date] || {}).notes || {}).forEach((text) => lines.push("  In real life: " + text));
    journal.filter((j) => j.date === date).forEach((j) => {
      const words = [j.feeling, j.title, j.text].filter(Boolean).join(" - ");
      if (words) lines.push("  Diary: " + words);
    });
  }
  return lines.join("\n");
}

export function coachBox(parent, data) {
  const shade = el("div", "", "shade");
  const form = el("form");
  const words = el("textarea");
  words.value = summary(data);
  words.rows = 14;
  words.setAttribute("aria-label", tr("Text to copy"));
  const status = el("p", "");
  status.setAttribute("role", "status");
  form.onsubmit = (e) => e.preventDefault();
  form.append(
    el("h3", tr("Copy for AI coach")),
    el("p", tr("This leaves the app when you paste it. Remove names and private things first."), "note"),
    words,
    button(tr("📋 Copy"), async () => {
      try {
        await navigator.clipboard.writeText(words.value);
        status.textContent = tr("Copied. Now paste it into your AI chat.");
      } catch {
        words.select();
        status.textContent = tr("Press and hold the text, then choose Copy.");
      }
    }),
    status,
    button(tr("Close"), () => shade.remove(), "plain"));
  shade.append(form);
  parent.append(shade);
}
