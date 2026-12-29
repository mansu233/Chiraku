// Languages and version number. English text is the key; Malayalam is the translation.
export const VERSION = "1.2.0";

const ML = {
  // Start and sign in
  "Grow a little, fly higher": "അല്പം വളരാം, ഉയരെ പറക്കാം",
  "Loading...": "ലോഡ് ചെയ്യുന്നു...",
  "Log in": "ലോഗിൻ",
  "Register": "രജിസ്റ്റർ",
  "Welcome back": "വീണ്ടും സ്വാഗതം",
  "Create your account": "അക്കൗണ്ട് തുടങ്ങാം",
  "Your name": "നിങ്ങളുടെ പേര്",
  "Email": "ഇമെയിൽ",
  "Password": "പാസ്‌വേഡ്",
  "Show": "കാണിക്കുക",
  "Hide": "മറയ്ക്കുക",
  "Forgot password?": "പാസ്‌വേഡ് മറന്നോ?",
  "After registering, an admin must approve your account.": "രജിസ്റ്റർ ചെയ്ത ശേഷം അഡ്മിൻ നിങ്ങളുടെ അക്കൗണ്ട് അംഗീകരിക്കണം.",
  "Please type your name.": "നിങ്ങളുടെ പേര് ടൈപ്പ് ചെയ്യൂ.",
  "Please type your email and password.": "ഇമെയിലും പാസ്‌വേഡും ടൈപ്പ് ചെയ്യൂ.",
  "Registering...": "രജിസ്റ്റർ ചെയ്യുന്നു...",
  "Logging in...": "ലോഗിൻ ചെയ്യുന്നു...",
  "Type your email first, then tap Forgot password.": "ആദ്യം ഇമെയിൽ ടൈപ്പ് ചെയ്ത ശേഷം 'പാസ്‌വേഡ് മറന്നോ?' അമർത്തൂ.",
  "If that email is registered, a reset link is on its way. Check spam too.": "ഈ ഇമെയിൽ രജിസ്റ്റർ ചെയ്തിട്ടുണ്ടെങ്കിൽ റീസെറ്റ് ലിങ്ക് അയക്കും. സ്പാം ഫോൾഡറും നോക്കൂ.",
  "Wrong email or password.": "ഇമെയിലോ പാസ്‌വേഡോ തെറ്റാണ്.",
  "This email is already registered. Please log in.": "ഈ ഇമെയിൽ നേരത്തെ രജിസ്റ്റർ ചെയ്തതാണ്. ലോഗിൻ ചെയ്യൂ.",
  "Please check your email address.": "ഇമെയിൽ വിലാസം പരിശോധിക്കൂ.",
  "Please use at least 6 characters.": "കുറഞ്ഞത് 6 അക്ഷരങ്ങൾ ഉപയോഗിക്കൂ.",
  "Too many tries. Please wait a while.": "പലതവണ ശ്രമിച്ചു. അല്പം കാത്തിരിക്കൂ.",
  "No internet connection.": "ഇന്റർനെറ്റ് കണക്ഷൻ ഇല്ല.",
  "Error: ": "പിശക്: ",
  "Loading your account...": "നിങ്ങളുടെ അക്കൗണ്ട് തുറക്കുന്നു...",

  // Account, family, admin, PIN
  "Welcome, {name}!": "സ്വാഗതം, {name}!",
  "Welcome, {name} (Admin)!": "സ്വാഗതം, {name} (അഡ്മിൻ)!",
  "Sorry, your request was not approved.": "ക്ഷമിക്കണം, നിങ്ങളുടെ അപേക്ഷ അംഗീകരിച്ചില്ല.",
  "Thank you, {name}. Please wait for admin approval.": "നന്ദി, {name}. അഡ്മിൻ അംഗീകരിക്കുന്നതുവരെ കാത്തിരിക്കൂ.",
  "← Back to parent": "← രക്ഷിതാവിലേക്ക്",
  "{name}'s entries": "{name} എഴുതിയവ",
  "Hello, {name}!": "ഹലോ, {name}!",
  "Your parents can read what you write here.": "ഇവിടെ എഴുതുന്നത് നിങ്ങളുടെ മാതാപിതാക്കൾക്ക് വായിക്കാം.",
  "🗣️ I need to talk": "🗣️ എനിക്ക് സംസാരിക്കണം",
  "Your parent will see this. Please also tell a grown-up you trust now.": "രക്ഷിതാവ് ഇത് കാണും. വിശ്വാസമുള്ള ഒരു മുതിർന്നയാളോട് ഇപ്പോൾ തന്നെ പറയുകയും വേണം.",
  "My children": "എന്റെ കുട്ടികൾ",
  "Child's name": "കുട്ടിയുടെ പേര്",
  "Kids (6–9)": "കിഡ്സ് (6–9)",
  "Juniors (10–17)": "ജൂനിയർ (10–17)",
  "Kids": "കിഡ്സ്",
  "Juniors": "ജൂനിയർ",
  "Add child": "കുട്ടിയെ ചേർക്കുക",
  "No children added yet.": "കുട്ടികളെ ചേർത്തിട്ടില്ല.",
  "❗ {name} needs to talk with you.": "❗ {name}-ന് നിങ്ങളോട് സംസാരിക്കണം.",
  "We talked": "സംസാരിച്ചു",
  "Open for {name}": "{name}-നായി തുറക്കുക",
  "Read entries": "എഴുതിയവ വായിക്കുക",
  "Remove": "നീക്കം ചെയ്യുക",
  "Remove {name} and ALL their goals, tasks and journal?": "{name}-നെയും എല്ലാ ലക്ഷ്യങ്ങളും ജോലികളും ഡയറിയും നീക്കം ചെയ്യണോ?",
  "Parent PIN": "പാരന്റ് പിൻ",
  "Set or change PIN": "പിൻ സെറ്റ് ചെയ്യുക / മാറ്റുക",
  "PIN saved.": "പിൻ സേവ് ചെയ്തു.",
  "Type the account password": "അക്കൗണ്ട് പാസ്‌വേഡ് ടൈപ്പ് ചെയ്യൂ",
  "Wrong PIN.": "പിൻ തെറ്റാണ്.",
  "Wrong password.": "പാസ്‌വേഡ് തെറ്റാണ്.",
  "Choose a 4-digit parent PIN": "4 അക്ക പാരന്റ് പിൻ തിരഞ്ഞെടുക്കൂ",
  "Type the PIN again": "പിൻ ഒന്നുകൂടി ടൈപ്പ് ചെയ്യൂ",
  "Use exactly 4 numbers.": "കൃത്യം 4 അക്കങ്ങൾ ഉപയോഗിക്കൂ.",
  "The two PINs did not match.": "രണ്ട് പിന്നുകളും ഒരുപോലെയല്ല.",
  "OK": "ശരി",
  "Cancel": "റദ്ദാക്കുക",
  "Forgot PIN?": "പിൻ മറന്നോ?",
  "Waiting for approval": "അംഗീകാരം കാത്തിരിക്കുന്നവർ",
  "No one is waiting.": "ആരും കാത്തിരിക്കുന്നില്ല.",
  "Approve": "അംഗീകരിക്കുക",
  "Reject": "നിരസിക്കുക",
  "Log out": "ലോഗ് ഔട്ട്",
  "Home": "ഹോം",
  "Journal": "ഡയറി",
  "Goals": "ലക്ഷ്യങ്ങൾ",
  "Family": "കുടുംബം",

  // Install
  "📲 Install app": "📲 ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക",
  "In Safari, tap Share, then Add to Home Screen.": "Safari-യിൽ Share അമർത്തി Add to Home Screen തിരഞ്ഞെടുക്കൂ.",
  "In Chrome, tap the ⋮ menu, then Add to Home screen or Install app. It may already be installed.": "Chrome-ൽ ⋮ മെനു അമർത്തി Add to Home screen അല്ലെങ്കിൽ Install app തിരഞ്ഞെടുക്കൂ. ചിലപ്പോൾ നേരത്തെ ഇൻസ്റ്റാൾ ചെയ്തിട്ടുണ്ടാകും.",

  // Tasks, park it, history
  "Today": "ഇന്ന്",
  "Tasks": "ജോലികൾ",
  "A task for today": "ഇന്നത്തെ ഒരു ജോലി",
  "+ Add task": "+ ജോലി ചേർക്കുക",
  "No goal": "ലക്ഷ്യം ഇല്ല",
  "Nothing for today.": "ഇന്നത്തേക്ക് ഒന്നുമില്ല.",
  "Goal: ": "ലക്ഷ്യം: ",
  "Move to today": "ഇന്നത്തേക്ക് മാറ്റുക",
  "Done": "ചെയ്തു",
  "Not done yet": "ചെയ്തിട്ടില്ല",
  "Edit": "തിരുത്തുക",
  "Edit task": "ജോലി തിരുത്തുക",
  "Task": "ജോലി",
  "Date": "തീയതി",
  "Goal": "ലക്ഷ്യം",
  "Please fill in the task and date.": "ജോലിയും തീയതിയും പൂരിപ്പിക്കൂ.",
  "Drop": "ഒഴിവാക്കുക",
  "Move this task to history?": "ഈ ജോലി ചരിത്രത്തിലേക്ക് മാറ്റണോ?",
  "Park it": "മാറ്റിവെക്കാം",
  "Parked": "മാറ്റിവെച്ചവ",
  "Something distracting you? Park it here": "ശ്രദ്ധ തിരിക്കുന്ന എന്തെങ്കിലും? ഇവിടെ എഴുതിവെക്കൂ",
  "🅿️ Park it": "🅿️ മാറ്റിവെക്കുക",
  "Can you act on this in 2 minutes?": "ഇത് 2 മിനിറ്റിൽ ചെയ്യാൻ പറ്റുമോ?",
  "Yes, I'll do it now": "അതെ, ഇപ്പോൾ ചെയ്യാം",
  "No, park it": "ഇല്ല, മാറ്റിവെക്കാം",
  "Do it now, then come back. 👍": "ഇപ്പോൾ ചെയ്ത് തിരികെ വരൂ. 👍",
  "Nothing parked.": "ഒന്നും മാറ്റിവെച്ചിട്ടില്ല.",
  "Make it a task": "ജോലിയാക്കുക",
  "Clear": "മായ്ക്കുക",
  "🕘 Task history": "🕘 പഴയ ജോലികൾ",
  "← Back to Home": "← ഹോമിലേക്ക്",
  "Finished tasks": "പൂർത്തിയാക്കിയവ",
  "Deleted tasks": "ഒഴിവാക്കിയവ",
  "No finished tasks yet.": "പൂർത്തിയാക്കിയ ജോലികൾ ഇല്ല.",
  "No deleted tasks.": "ഒഴിവാക്കിയ ജോലികൾ ഇല്ല.",
  "Finished: ": "പൂർത്തിയാക്കിയത്: ",
  "Deleted: ": "ഒഴിവാക്കിയത്: ",
  "Restore": "തിരികെ കൊണ്ടുവരുക",
  "Delete forever": "എന്നേക്കുമായി ഡിലീറ്റ്",
  "Delete": "ഡിലീറ്റ്",
  "Delete this?": "ഇത് ഡിലീറ്റ് ചെയ്യണോ?",
  "Save": "സേവ്",

  // Journal
  "How do you feel?": "ഇപ്പോൾ എങ്ങനെ തോന്നുന്നു?",
  "💡 Ideas": "💡 ആശയങ്ങൾ",
  "Write in English or Malayalam": "ഇംഗ്ലീഷിലോ മലയാളത്തിലോ എഴുതൂ",
  "Pick a face or write something.": "ഒരു മുഖം തിരഞ്ഞെടുക്കുകയോ എന്തെങ്കിലും എഴുതുകയോ ചെയ്യൂ.",
  "One good thing today": "ഇന്നത്തെ ഒരു നല്ല കാര്യം",
  "One thing I tried": "ഞാൻ ശ്രമിച്ച ഒരു കാര്യം",
  "One small step for tomorrow": "നാളേക്കുള്ള ഒരു ചെറിയ ചുവട്",
  "What did I learn? Explain it to a 5-year-old": "ഞാൻ എന്ത് പഠിച്ചു? 5 വയസ്സുകാരന് മനസ്സിലാകുന്ന പോലെ പറയൂ",
  "What did I do well?": "ഞാൻ എന്താണ് നന്നായി ചെയ്തത്?",
  "What was hard? What did it teach me?": "എന്തായിരുന്നു പ്രയാസം? അത് എന്ത് പഠിപ്പിച്ചു?",
  "What am I thankful for?": "എന്തിനാണ് ഞാൻ നന്ദിയുള്ളത്?",
  "Will this matter in 10 days, 10 months, 10 years?": "10 ദിവസം, 10 മാസം, 10 വർഷം കഴിഞ്ഞാൽ ഇത് പ്രധാനമാകുമോ?",
  "Your story starts here.": "നിങ്ങളുടെ കഥ ഇവിടെ തുടങ്ങുന്നു.",
  "🪶 My wing: {n} feathers": "🪶 എന്റെ ചിറക്: {n} തൂവലുകൾ",
  " · edited": " · തിരുത്തി",
  "⭐ A star from your parent": "⭐ രക്ഷിതാവിന്റെ ഒരു സ്റ്റാർ",
  "Remove star": "സ്റ്റാർ മാറ്റുക",
  "⭐ Give a star": "⭐ സ്റ്റാർ കൊടുക്കുക",
  "💬 Write a kind note": "💬 സ്നേഹക്കുറിപ്പ് എഴുതുക",
  "Your note": "നിങ്ങളുടെ കുറിപ്പ്",
  "Edit entry": "എഴുത്ത് തിരുത്തുക",
  "Feeling": "വികാരം",
  "No face": "മുഖം വേണ്ട",
  "Entry": "എഴുത്ത്",
  "This entry can only be changed on the day it was written.": "എഴുതിയ ദിവസം മാത്രമേ ഇത് തിരുത്താൻ കഴിയൂ.",

  // Goals
  "My goals": "എന്റെ ലക്ഷ്യങ്ങൾ",
  "My goal": "എന്റെ ലക്ഷ്യം",
  "Why does it matter to me?": "ഇത് എനിക്ക് പ്രധാനമാകുന്നത് എന്തുകൊണ്ട്?",
  "Target date": "ലക്ഷ്യ തീയതി",
  "My next small step": "അടുത്ത ചെറിയ ചുവട്",
  "+ Add goal": "+ ലക്ഷ്യം ചേർക്കുക",
  "No goals yet.": "ലക്ഷ്യങ്ങൾ ഇല്ല.",
  "Why: ": "കാരണം: ",
  "By: ": "തീയതി: ",
  "Next step: ": "അടുത്ത ചുവട്: ",
  "I did it!": "ഞാൻ നേടി!",
  "Reopen": "വീണ്ടും തുറക്കുക",
  "Finish a goal first.": "ആദ്യം ഒരു ലക്ഷ്യം പൂർത്തിയാക്കൂ.",
  "Edit goal": "ലക്ഷ്യം തിരുത്തുക",
  "Why it matters": "എന്തുകൊണ്ട് പ്രധാനം",
  "Next small step": "അടുത്ത ചെറിയ ചുവട്",
  "Please type your goal.": "ലക്ഷ്യം ടൈപ്പ് ചെയ്യൂ.",
  "Focus: finish a goal before adding another (up to {n}).": "ശ്രദ്ധിക്കൂ: പുതിയത് ചേർക്കും മുമ്പ് ഒരു ലക്ഷ്യം പൂർത്തിയാക്കൂ (പരമാവധി {n}).",

  // Calm minute
  "🌿 Calm minute": "🌿 ശാന്തമായ ഒരു മിനിറ്റ്",
  "Calm minute": "ശാന്തമായ ഒരു മിനിറ്റ്",
  "🎧 Sit somewhere quiet. Earbuds help, at a low volume.": "🎧 ശാന്തമായ ഒരിടത്ത് ഇരിക്കൂ. ചെറിയ ശബ്ദത്തിൽ ഇയർബഡ് ഉപയോഗിക്കാം.",
  "Do not use this while driving or walking near traffic. If you feel dizzy, stop and breathe normally.": "വണ്ടി ഓടിക്കുമ്പോഴോ റോഡരികിൽ നടക്കുമ്പോഴോ ഇത് ചെയ്യരുത്. തലകറക്കം തോന്നിയാൽ നിർത്തി സാധാരണപോലെ ശ്വസിക്കൂ.",
  "Voice on": "ശബ്ദം ഓൺ",
  "Voice off": "ശബ്ദം ഓഫ്",
  "🔊 Test voice": "🔊 ശബ്ദം പരീക്ഷിക്കുക",
  "This phone has no Malayalam voice. You can follow the words on the screen.": "ഈ ഫോണിൽ മലയാളം ശബ്ദം ഇല്ല. സ്ക്രീനിലെ വാക്കുകൾ നോക്കി ചെയ്യാം.",
  "Start": "തുടങ്ങാം",
  "Stop": "നിർത്തുക",
  "Close": "അടയ്ക്കുക",
  "Breathe in through your nose": "മൂക്കിലൂടെ ശ്വാസം എടുക്കൂ",
  "Breathe out slowly through your mouth": "വായിലൂടെ പതുക്കെ ശ്വാസം വിടൂ",
  "Breathe in, like filling a balloon": "ബലൂൺ നിറയ്ക്കുന്നപോലെ ശ്വാസം എടുക്കൂ",
  "Blow out slowly": "പതുക്കെ ഊതി വിടൂ",
  "Look around. Name three things you can see.": "ചുറ്റും നോക്കൂ. കാണുന്ന മൂന്ന് സാധനങ്ങൾ പറയൂ.",
  "Listen. Name two sounds you can hear.": "ശ്രദ്ധിച്ചു കേൾക്കൂ. കേൾക്കുന്ന രണ്ട് ശബ്ദങ്ങൾ പറയൂ.",
  "Touch something. Notice how it feels.": "എന്തെങ്കിലും തൊടൂ. എങ്ങനെയുണ്ടെന്ന് ശ്രദ്ധിക്കൂ.",
  "Well done. If something still bothers you, park it, or wash your face and take a short walk.": "നന്നായി. ഇനിയും അലട്ടുന്നുണ്ടെങ്കിൽ എഴുതി മാറ്റിവെക്കൂ, അല്ലെങ്കിൽ മുഖം കഴുകി അല്പം നടക്കൂ.",
  "Well done. If something still worries you, tell a grown-up you trust.": "മിടുക്ക്. ഇനിയും വിഷമമുണ്ടെങ്കിൽ വിശ്വാസമുള്ള ഒരു മുതിർന്നയാളോട് പറയൂ.",

  // Version
  "What's new": "പുതിയത് എന്താണ്",
  "English and Malayalam, a calm minute with voice, and a 2-minute question in Park it.": "ഇംഗ്ലീഷും മലയാളവും, ശബ്ദത്തോടെ ശാന്തമായ ഒരു മിനിറ്റ്, 'മാറ്റിവെക്കാം' ഭാഗത്ത് 2 മിനിറ്റ് ചോദ്യം."
};

let saved = "en";
try { saved = localStorage.getItem("chiraku-lang") === "ml" ? "ml" : "en"; } catch { /* storage blocked */ }
export const lang = saved;

export function tr(text, values = {}) {
  let out = (lang === "ml" && ML[text]) || text;
  for (const [key, value] of Object.entries(values)) out = out.replace("{" + key + "}", () => value);
  return out;
}

export function hasTranslation(text) { return text in ML; }

// Translate the fixed words on the page, and set up the language button and version
document.documentElement.lang = lang;
document.querySelectorAll("[data-t]").forEach((node) => { node.textContent = tr(node.textContent.trim()); });
document.querySelectorAll("[data-tp]").forEach((node) => { node.placeholder = tr(node.placeholder); });

const switcher = document.getElementById("langButton");
switcher.textContent = lang === "ml" ? "English" : "മലയാളം";
switcher.onclick = () => {
  try { localStorage.setItem("chiraku-lang", lang === "ml" ? "en" : "ml"); } catch { /* storage blocked */ }
  location.reload();
};
document.getElementById("version").textContent = "Chiraku v" + VERSION;
