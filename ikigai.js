// The 10 rules of Ikigai in our own words: one a day, each with a tiny step
import { tr, lang } from "./lang.js";
import { el, button } from "./ui.js";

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

const heading = (number) => el("h4", RULES[number][0] + " " + (number + 1) + ". " + words(number)[0]);

export function ruleCard({ number, done, onTry, onRead }) {
  const [, explanation, step] = words(number);
  const nodes = [el("h3", tr("🌸 Today's Ikigai rule")), heading(number), el("p", explanation), el("p", tr("Tiny step: {step}", { step }), "note")];
  const row = el("div", "", "actions");
  const attempt = button(tr(done ? "✓ Done today" : "🌱 Try it"), onTry, done ? "picked" : "");
  attempt.setAttribute("aria-pressed", done);
  row.append(attempt);
  if (onRead) row.append(button(tr("🔊 Read to me"), onRead, "plain"));
  return [...nodes, row];
}

export function allRules(parent) {
  const shade = el("div", "", "shade");
  const sheet = el("div", "", "card sheet");
  const close = () => shade.remove();
  sheet.append(button(tr("Close"), close, "plain"), el("h3", tr("The 10 rules of Ikigai")));
  RULES.forEach((rule, i) => sheet.append(heading(i), el("p", words(i)[1])));
  sheet.append(button(tr("Close"), close, "plain"));
  shade.append(sheet);
  parent.append(shade);
}
