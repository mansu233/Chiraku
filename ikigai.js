// The 10 rules of Ikigai in our own words: one a day, each with a tiny step
import { tr, lang } from "./lang.js";
import { el, button, input } from "./ui.js";

// picture, then [title, explanation, tiny step] in English and Malayalam
export const RULES = [
  ["🛠️",
    ["Stay active", "Keep doing useful things you enjoy, at any age. Even a small job gives the day meaning.", "Do one small useful job."],
    ["സജീവമായിരിക്കുക", "ഏത് പ്രായത്തിലും ഇഷ്ടമുള്ള, ഉപകാരമുള്ള കാര്യങ്ങൾ ചെയ്തുകൊണ്ടിരിക്കൂ. ചെറിയൊരു ജോലി പോലും ദിവസത്തിന് അർത്ഥം നൽകും.", "ഉപകാരമുള്ള ഒരു ചെറിയ ജോലി ചെയ്യൂ."]],
  ["🐢",
    ["Take it slow", "Rushing makes us tired and careless. Do one thing at a time, calmly.", "Take three slow breaths before your next job."],
    ["തിരക്കുകൂട്ടാതിരിക്കുക", "തിരക്ക് നമ്മെ ക്ഷീണിപ്പിക്കും, ശ്രദ്ധ കുറയ്ക്കും. ഒരു സമയം ഒരു കാര്യം, ശാന്തമായി ചെയ്യൂ.", "അടുത്ത ജോലിക്ക് മുമ്പ് മൂന്നു തവണ പതുക്കെ ശ്വാസം എടുക്കൂ."]],
  ["🍲",
    ["Eat slowly and enjoy your food", "Sit down, chew well and taste each bite. Listen to your body when it feels comfortable.", "Eat the first three bites slowly."],
    ["പതുക്കെ, ആസ്വദിച്ച് കഴിക്കുക", "ഇരുന്ന്, നന്നായി ചവച്ച്, രുചി അറിഞ്ഞ് കഴിക്കൂ. മതിയായെന്ന് ശരീരം പറയുന്നത് ശ്രദ്ധിക്കൂ.", "ആദ്യത്തെ മൂന്ന് ഉരുള പതുക്കെ ആസ്വദിച്ച് കഴിക്കൂ."]],
  ["🤝",
    ["Keep good friends", "Good friends share our joy and lighten our worries. Call or meet someone you care about.", "Say hello to someone you care about."],
    ["നല്ല കൂട്ടുകാർ കൂടെ വേണം", "നല്ല കൂട്ടുകാർ സന്തോഷം പങ്കിടും, വിഷമം കുറയ്ക്കും. പ്രിയപ്പെട്ട ഒരാളെ വിളിക്കുകയോ കാണുകയോ ചെയ്യൂ.", "പ്രിയപ്പെട്ട ഒരാളോട് വിശേഷം ചോദിക്കൂ."]],
  ["🚶",
    ["Move your body", "Walk, stretch or play a little every day. Gentle movement helps you feel fresh.", "Stretch your arms and legs."],
    ["ശരീരം ചലിപ്പിക്കുക", "ദിവസവും അല്പം നടക്കൂ, ശരീരം നിവർത്തൂ, അല്ലെങ്കിൽ കളിക്കൂ. ലഘുവായ വ്യായാമം ഉന്മേഷം നൽകും.", "കൈകാലുകൾ ഒന്ന് നിവർത്തൂ."]],
  ["😊",
    ["Smile", "A smile is a small gift that costs nothing. It can make someone feel welcome and brighten your own day too.", "Smile at someone at home."],
    ["പുഞ്ചിരിക്കുക", "പുഞ്ചിരി ചെലവില്ലാത്ത ഒരു ചെറിയ സമ്മാനമാണ്. അത് മറ്റൊരാൾക്ക് സന്തോഷവും നിങ്ങൾക്ക് ഉണർവും നൽകും.", "വീട്ടിലെ ഒരാളെ നോക്കി പുഞ്ചിരിക്കൂ."]],
  ["🌳",
    ["Enjoy nature", "Look at the sky, touch a plant or listen to birds. Time outside calms the mind.", "Look at the sky or a plant for one minute."],
    ["പ്രകൃതിയോട് അടുക്കുക", "ആകാശം നോക്കൂ, ഒരു ചെടിയെ തൊടൂ, കിളികളുടെ ശബ്ദം കേൾക്കൂ. പുറത്ത് ചെലവിടുന്ന സമയം മനസ്സിനെ ശാന്തമാക്കും.", "ഒരു മിനിറ്റ് ആകാശമോ ഒരു ചെടിയോ നോക്കൂ."]],
  ["🙏",
    ["Give thanks", "Notice the good things you have and the people who help you. Say \"thank you\" today.", "Thank one person."],
    ["നന്ദി പറയുക", "നിങ്ങൾക്കുള്ള നല്ല കാര്യങ്ങളും സഹായിക്കുന്നവരെയും ഓർക്കൂ. ഇന്ന് ഒരു \"നന്ദി\" പറയൂ.", "ഒരാളോട് നന്ദി പറയൂ."]],
  ["⏳",
    ["Live in this moment", "Yesterday has passed and tomorrow is not here yet. Give your attention to what you are doing now.", "Notice one sound you can hear right now."],
    ["ഈ നിമിഷത്തിൽ ജീവിക്കുക", "ഇന്നലെ കഴിഞ്ഞു, നാളെ എത്തിയിട്ടില്ല. ഇപ്പോൾ ചെയ്യുന്ന കാര്യത്തിൽ മുഴുവൻ ശ്രദ്ധ കൊടുക്കൂ.", "ഇപ്പോൾ കേൾക്കുന്ന ഒരു ശബ്ദം ശ്രദ്ധിക്കൂ."]],
  ["🌅",
    ["Follow your ikigai", "Ikigai is your reason to get up each morning. It can be as simple as family, learning, helping or a hobby.", "Say one thing you are glad to wake up for."],
    ["നിങ്ങളുടെ ഇക്കിഗായ് പിന്തുടരുക", "ഓരോ രാവിലെയും ഉണരാനുള്ള നിങ്ങളുടെ കാരണമാണ് ഇക്കിഗായ്. അത് കുടുംബമോ പഠനമോ സഹായമോ ഇഷ്ടവിനോദമോ ആകാം.", "രാവിലെ ഉണരാൻ സന്തോഷം തരുന്ന ഒരു കാര്യം പറയൂ."]]
];

// Moves to the next rule each day, then starts again
export const ruleNumber = (date) => Math.round(Date.parse(date + "T00:00:00Z") / 86400000) % RULES.length;
export const words = (number) => RULES[number][lang === "ml" ? 2 : 1];

// Which rules were ticked on a day. Before 1.10 a day only held "tried today's rule"
export const ticked = (day, date) => Array.isArray((day || {}).ikigai) ? day.ikigai : (day || {}).ikigai ? [ruleNumber(date)] : [];
// Half a mark for each rule, so all 10 make 5. An older "tried" day keeps its 5
export const ikigaiMarks = (day) => (day || {}).ikigai === true ? 5 : ticked(day, "").length / 2;

// The daily checklist of all 10 rules.
// view holds what is open on screen: { open: rule number or -1, hide: names hidden, shown: Set }
export function ruleList({ today, done, view, redraw, onTick, onRead, note }) {
  const nodes = [];
  const top = el("div", "", "ruleTop");
  top.append(el("strong", tr("{n} of 10 today", { n: done.length })),
    button(tr(view.hide ? "Show names" : "Hide names"), () => { view.hide = !view.hide; view.shown.clear(); view.open = -1; redraw(); }, "chip"));
  nodes.push(top);
  if (view.hide) nodes.push(el("p", tr("Say each rule from memory, then tap it to check."), "note"));
  RULES.forEach((rule, i) => {
    const hidden = view.hide && !view.shown.has(i);
    const [title, explanation, step] = words(i);
    const ticks = done.includes(i);
    const row = el("div", "", "rule" + (i === today ? " todays" : "") + (ticks ? " won" : ""));
    const line = el("div", "", "ruleLine");
    const name = button((i + 1) + ". " + (hidden ? "• • •" : rule[0] + " " + title), () => {
      if (hidden) view.shown.add(i);
      view.open = !hidden && view.open === i ? -1 : i;
      redraw();
    }, "ruleName");
    name.setAttribute("aria-expanded", view.open === i);
    const box = button(ticks ? "✓" : "", () => onTick(i), "tick");
    box.setAttribute("aria-pressed", ticks);
    box.setAttribute("aria-label", tr("Tick rule {n}", { n: i + 1 }));
    line.append(name, box);
    row.append(line);
    if (view.open === i) {
      row.append(el("p", explanation), el("p", tr("Tiny step: {step}", { step }), "note"));
      if (onRead) row.append(button(tr("🔊 Read to me"), () => onRead(i), "plain"));
      if (note && ticks) {
        const line = input(tr("I did it in real life: …"), 100);
        line.value = note.text(i);
        line.setAttribute("aria-label", tr("I did it in real life: …"));
        row.append(line, button(tr("Save my line"), () => note.save(i, line.value.trim()), "plain"));
        if (note.text(i)) row.append(el("small", tr("✓ Saved. Talk about it together.")));
      }
    }
    nodes.push(row);
  });
  return nodes;
}
