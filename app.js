import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendPasswordResetEmail,
  EmailAuthProvider, reauthenticateWithCredential }
  from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc, onSnapshot, collection, query, where }
  from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import { tr } from "./lang.js";
import { openSpace, closeSpace, KINDS } from "./space.js";
import { ask, newPin, savedPin, matches } from "./pin.js";
import { bird, grade, weekTotal, shift, BIRDS } from "./progress.js";
import { ALL, stepsShown, withExams, chooseSteps } from "./steps.js";
import { el, button, today } from "./ui.js";
import { isBirthday, birthdayFields, readBirthday, editBirthday, balloons } from "./birthday.js";
import { optionsOf } from "./encourage.js";

const $ = (id) => document.getElementById(id);
const say = (text) => { $("message").textContent = text; };
const fail = (error) => say(tr("Error: ") + (error.code || error.message));
let stops = {};
let me = null;        // the logged-in parent
let approved = false;
let isAdmin = false;
let view = null;      // null = my own space, or { id, child, reading }
let tab = "home";
let showTab = null;
let kids = [];
let myName = "";
let mySteps = ALL;      // what the admin lets me use
let myBirthday = null;  // typed when registering
let badges = [];  // watches for children's new diary entries

// Remembers that this phone is in a child's space, so a refresh does not unlock it
const LOCK = "chiraku-lock";
function readLock() {
  try {
    const lock = JSON.parse(localStorage.getItem(LOCK));
    return lock && me && lock.uid === me.uid ? lock.childId : null;
  } catch { return null; }
}
function saveLock(childId) {
  try {
    if (childId) localStorage.setItem(LOCK, JSON.stringify({ uid: me.uid, childId }));
    else localStorage.removeItem(LOCK);
  } catch { /* storage blocked: the PIN still works until a refresh */ }
}

async function openForChild(id, child) {
  try {
    if (!(await savedPin(me.uid)) && !(await newPin(me.uid))) return;
    saveLock(id);
    go({ id, child, reading: false });
  } catch (error) {
    fail(error);
  }
}

let asking = false;
async function backToParent() {
  if (!view || view.reading) return go(null);
  if (asking) return;
  asking = true;
  try {
    const hash = await savedPin(me.uid);
    let error = "";
    while (hash) {
      const pin = await ask("Parent PIN", { forgot: true, error });
      if (pin === null) return;
      if (pin === "forgot") {
        const password = await ask("Type the account password", { digits: false });
        if (!password) return;
        await reauthenticateWithCredential(me, EmailAuthProvider.credential(me.email, password));
        saveLock(null);
        go(null);
        await newPin(me.uid);
        return;
      }
      if (await matches(me.uid, pin, hash)) break;
      error = "Wrong PIN.";
    }
    saveLock(null);
    go(null);
  } catch (error) {
    alert(error.code === "auth/invalid-credential" ? tr("Wrong password.") : tr("Error: ") + (error.code || error.message));
  } finally {
    asking = false;
  }
}

// After a refresh, go straight back to the locked child
async function restore() {
  const id = readLock();
  if (!id || !approved) return go(null);
  $("nav").hidden = $("familyTab").hidden = $("alerts").hidden = true;
  try {
    const snap = await getDoc(doc(db, "users", me.uid, "children", id));
    if (snap.exists()) return go({ id, child: snap.data(), reading: false });
    saveLock(null);
    go(null);
  } catch (error) {
    fail(error);
  }
}

$("setPin").onclick = () => newPin(me.uid).then((saved) => saved && alert(tr("PIN saved."))).catch(fail);

function stopBadges() {
  badges.forEach((unwatch) => unwatch());
  badges = [];
}

function stop(key) {
  if (stops[key]) stops[key]();
  delete stops[key];
}

function card(text, buttons) {
  const box = document.createElement("div");
  box.className = "card";
  box.textContent = text;
  const row = document.createElement("div");
  row.className = "actions";
  for (const [label, action, style] of buttons) {
    const button = document.createElement("button");
    button.textContent = label;
    button.className = style || "";
    button.onclick = action;
    row.append(button);
  }
  box.append(row);
  return box;
}

let registering = false;
const ERRORS = {
  "auth/invalid-credential": "Wrong email or password.",
  "auth/email-already-in-use": "This email is already registered. Please log in.",
  "auth/invalid-email": "Please check your email address.",
  "auth/weak-password": "Please use at least 6 characters.",
  "auth/too-many-requests": "Too many tries. Please wait a while.",
  "auth/network-request-failed": "No internet connection."
};
const authFail = (error) => say(ERRORS[error.code] ? tr(ERRORS[error.code]) : tr("Error: ") + (error.code || error.message));

function showPassword(show) {
  $("password").type = show ? "text" : "password";
  $("eye").textContent = tr(show ? "Hide" : "Show");
  $("eye").setAttribute("aria-pressed", show);
}

function setMode(register) {
  registering = register;
  $("nameBox").hidden = $("hint").hidden = !register;
  $("regBirthdayBox").hidden = !register;
  if (register) drawRegisterBirthday();
  $("forgot").hidden = register;
  $("loginTab").classList.toggle("picked", !register);
  $("registerTab").classList.toggle("picked", register);
  $("authTitle").textContent = tr(register ? "Create your account" : "Welcome back");
  $("submit").textContent = tr(register ? "Register" : "Log in");
  $("password").autocomplete = register ? "new-password" : "current-password";
  showPassword(false);
  say("");
}

$("loginTab").onclick = () => setMode(false);
$("registerTab").onclick = () => setMode(true);
$("eye").onclick = () => showPassword($("password").type === "password");

$("authForm").onsubmit = (e) => {
  e.preventDefault();
  const email = $("email").value.trim();
  const password = $("password").value;
  if (registering && !$("name").value.trim()) return say(tr("Please type your name."));
  const typed = registering ? readBirthday(valuesOf(regBirthday)) : {};
  if (typed.problem) return say(tr(typed.problem));
  if (!email || !password) return say(tr("Please type your email and password."));
  say(tr(registering ? "Registering..." : "Logging in..."));
  const action = registering ? createUserWithEmailAndPassword : signInWithEmailAndPassword;
  action(auth, email, password).catch(authFail);
};

$("forgot").onclick = () => {
  const email = $("email").value.trim();
  if (!email) return say(tr("Type your email first, then tap Forgot password."));
  sendPasswordResetEmail(auth, email)
    .then(() => say(tr("If that email is registered, a reset link is on its way. Check spam too.")))
    .catch(authFail);
};

$("logout").onclick = () => signOut(auth);
$("back").onclick = backToParent;
document.querySelectorAll("nav button").forEach((b) => { b.onclick = () => select(b.dataset.tab); });

function select(name) {
  tab = name;
  document.querySelectorAll("nav button").forEach((b) => b.classList.toggle("picked", b.dataset.tab === name));
  if (showTab) showTab(name);
  $("familyTab").hidden = !!view || (approved && name !== "family");
}

// Switch between my space, a child using theirs, and reading a child's space
function go(next) {
  view = next;
  const reading = !!(view && view.reading);
  $("back").hidden = !view;
  $("nav").hidden = !approved || !!view; // a child needs no bottom bar
  $("familyButton").hidden = !!view;
  $("childTools").hidden = !view || reading;
  $("viewTitle").textContent = !view ? "" : tr(reading ? "{name}'s entries" : "Hello, {name}!", { name: view.child.name });
  $("welcome").hidden = !!view;
  $("alerts").hidden = !!view;
  showTab = null;
  closeSpace();
  if (approved) {
    const path = view ? ["users", me.uid, "children", view.id] : ["users", me.uid];
    showTab = openSpace(path, view ? view.child.view : "adult", reading, view ? view.child.name : myName,
      { allowed: mySteps, birthday: view ? undefined : myBirthday });
  }
  select("home");
}

$("talk").onclick = () => {
  updateDoc(doc(db, "users", me.uid, "children", view.id), { needsTalk: true })
    .catch(fail);
  alert(tr("Your parent will see this. Please also tell a grown-up you trust now."));
};

onAuthStateChanged(auth, async (user) => {
  ["profile", "children", "pending", "members"].forEach(stop);
  stopBadges();
  closeSpace();
  me = user;
  document.body.classList.toggle("inside", !!user);
  approved = isAdmin = false;
  mySteps = ALL;
  myBirthday = null;
  view = null;
  kids = [];
  $("authForm").hidden = !!user;
  $("account").hidden = !user;
  $("nav").hidden = true;
  $("welcome").textContent = "";
  ["children", "pending", "alerts", "memberList"].forEach((id) => $(id).replaceChildren());
  $("pinBox").hidden = true;
  if (!user) { $("authForm").reset(); return setMode(false); }

  say(tr("Loading your account..."));
  try {
    const ref = doc(db, "users", user.uid);
    if (!(await getDoc(ref)).exists()) {
      const name = $("name").value.trim() || user.email.split("@")[0];
      const profile = { name: name.slice(0, 60), email: user.email, role: "member", status: "pending" };
      const born = registering && readBirthday(valuesOf(regBirthday)).birthday;
      // Old Firebase rules do not know about birthdays, so register without it then
      if (born) await setDoc(ref, { ...profile, birthday: born }).catch(() => setDoc(ref, profile));
      else await setDoc(ref, profile);
    }
    let first = true;
    stops.profile = onSnapshot(ref, (snap) => {
      const profile = snap.data();
      const changed = first || approved !== (profile.status === "approved");
      first = false;
      showProfile(profile, changed);
    }, fail);
  } catch (error) {
    fail(error);
  }
});

function showProfile(profile, changed) {
  say("");
  myName = profile.name;
  const before = mySteps.join();
  mySteps = withExams(profile.role === "admin" ? ALL : stepsShown(profile.steps), (profile.steps || []).includes("exams"));
  if (before !== mySteps.join()) changed = true;
  myBirthday = profile.birthday || null;
  approved = profile.status === "approved";
  isAdmin = approved && profile.role === "admin";
  if (approved) $("welcome").textContent = tr(isAdmin ? "Welcome, {name} (Admin)!" : "Welcome, {name}!", { name: profile.name });
  else if (profile.status === "rejected") $("welcome").textContent = tr("Sorry, your request was not approved.");
  else $("welcome").textContent = tr("Thank you, {name}. Please wait for admin approval.", { name: profile.name });

  $("family").hidden = $("pinSection").hidden = !approved;
  if (!approved) stop("children");
  else if (!stops.children) showChildren();
  if (isAdmin && !stops.pending) showPending();
  if (isAdmin && !stops.members) showMembers();
  if (!isAdmin) { stop("pending"); stop("members"); }
  $("members").hidden = !isAdmin;
  $("admin").hidden = !isAdmin;
  if (changed) restore();
}

async function removeChild(id, name) {
  if (!confirm(tr("Remove {name} and ALL their goals, tasks and journal?", { name }))) return;
  try {
    const path = ["users", me.uid, "children", id];
    for (const kind of KINDS) {
      const found = await getDocs(collection(db, ...path, kind));
      await Promise.all(found.docs.map((d) => deleteDoc(d.ref)));
    }
    // 4-4-1 ticks. Skipped quietly if the new rules are not published yet (then none were saved)
    try {
      const habits = await getDocs(collection(db, ...path, "habits"));
      await Promise.all(habits.docs.map((d) => deleteDoc(d.ref)));
    } catch (error) {
      if (error.code !== "permission-denied") throw error;
    }
    const memories = await getDocs(query(collection(db, "users", me.uid, "memories"), where("owner", "==", id)));
    await Promise.all(memories.docs.map((d) => deleteDoc(d.ref)));
    await deleteDoc(doc(db, ...path));
  } catch (error) {
    fail(error);
  }
}

// The optional birthday boxes on the "Add child" and "Register" forms
let newBirthday = null;
let regBirthday = {};
const valuesOf = (boxes) => Object.fromEntries(Object.entries(boxes).map(([k, n]) => [k, n.value.trim()]));
const drawRegisterBirthday = () => { regBirthday = drawBirthdayBoxes("regBirthday"); };
function drawBirthdayBoxes(where) {
  const box = $(where);
  const boxes = {};
  box.replaceChildren();
  for (const f of birthdayFields()) {
    let node;
    if (f.type === "select") {
      node = el("select");
      node.append(...f.options.map(([value, text]) => new Option(text, value)));
    } else {
      node = el("input");
      node.maxLength = f.max;
      node.inputMode = "numeric";
    }
    const label = el("label", tr(f.label));
    label.append(node);
    box.append(label);
    boxes[f.key] = node;
  }
  return boxes;
}

// Birthday settings live with the child's other family settings
const familyRef = (id) => doc(db, "users", me.uid, "children", id, "habits", "family");
const saveFamily = (id, family, patch) => setDoc(familyRef(id), { ...family, ...patch }).catch(fail);

// For the parent: "Today is ...'s birthday" and a reminder the day before
function birthdayNotice(id, name, family) {
  if (isBirthday(family.birthday)) {
    const card = balloons(tr("Today is {name}'s birthday", { name }));
    const sent = family.star && family.star.date === today() && family.star.word === "Happy birthday";
    if (sent) card.append(el("p", tr("Birthday star sent ⭐"), "note"));
    else if (optionsOf(family).star) card.append(button(tr("⭐ Send a birthday star"), () => {
      const text = prompt(tr("Add a few words (optional)"), "");
      if (text !== null) saveFamily(id, family, { star: { date: today(), word: "Happy birthday", text: text.trim().slice(0, 80) } });
    }));
    return [card];
  }
  if (isBirthday(family.birthday, shift(today(), 1))) return [el("p", tr("🎂 Tomorrow is {name}'s birthday", { name }), "card")];
  return [];
}

function showChildren() {
  const children = collection(db, "users", me.uid, "children");
  newBirthday = drawBirthdayBoxes("childBirthday");
  $("childForm").onsubmit = (e) => {
    e.preventDefault();
    const name = $("childName").value.trim();
    if (!name) return;
    const { birthday, problem } = readBirthday(valuesOf(newBirthday));
    if (problem) return alert(tr(problem));
    addDoc(children, { name, view: $("childView").value })
      .then((ref) => birthday && setDoc(familyRef(ref.id), { birthday })).catch(fail);
    $("childForm").reset();
  };
  stops.children = onSnapshot(children, (list) => {
    kids = list.docs;
    stopBadges();
    $("children").replaceChildren();
    $("alerts").replaceChildren();
    if (list.empty) $("children").textContent = tr("No children added yet.");
    list.forEach((item) => {
      const child = item.data();
      const id = item.id;
      if (child.needsTalk) $("alerts").append(card(tr("❗ {name} needs to talk with you.", { name: child.name }), [
        [tr("We talked"), () => updateDoc(item.ref, { needsTalk: false }).catch(fail)]
      ]));
      const childCard = card(child.name + " (" + tr(child.view === "kids" ? "Kids" : "Juniors") + ")", [
        [tr("Open for {name}", { name: child.name }), () => openForChild(id, child)],
        [tr("Read entries"), () => go({ id, child, reading: true })],
        [tr("👁️ Steps"), () => chooseSteps($("familyTab"), child.name, withExams(stepsShown(mySteps), true),
          withExams(stepsShown(mySteps, family.steps), (family.steps || []).includes("exams") || (family.options || {}).exams === true),
          (steps) => saveFamily(id, family, { steps, options: { ...family.options, exams: false } })), "plain"],
        [tr("🎂 Birthday"), () => editBirthday($("familyTab"), family.birthday, (birthday) => saveFamily(id, family, { birthday })), "plain"],
        [tr("Remove"), () => removeChild(id, child.name), "plain"]
      ]);
      const party = document.createElement("div");
      $("alerts").append(party);
      const badge = document.createElement("p");
      childCard.insertBefore(badge, childCard.lastChild);
      badges.push(onSnapshot(query(collection(db, "users", me.uid, "children", id, "journal"), where("seen", "==", false)),
        (unread) => { badge.textContent = unread.docs.length ? tr("🔵 New entries: {n}", { n: unread.docs.length }) : ""; }, fail));
      // Each child's own bird and marks for the week (no ranking)
      const week = document.createElement("div");
      week.className = "childWeek";
      childCard.insertBefore(week, childCard.lastChild);
      const data = { days: {}, tasks: [], journal: [] };
      let family = {};
      const draw = () => {
        data.steps = stepsShown(mySteps, family.steps);
        const points = weekTotal(data);
        const level = grade(points, data.steps);
        const text = document.createElement("span");
        text.textContent = tr(BIRDS[level][1]) + " · " + tr("This week: {n} marks", { n: points });
        week.replaceChildren(bird(level, "tiny", isBirthday(family.birthday)), text);
        party.replaceChildren(...birthdayNotice(id, child.name, family));
      };
      const watch = (kind, apply) => badges.push(onSnapshot(collection(db, "users", me.uid, "children", id, kind),
        (snap) => { apply(snap.docs); draw(); }, () => {}));
      watch("habits", (docs) => { data.days = Object.fromEntries(docs.map((d) => [d.id, d.data()])); family = data.days.family || {}; });
      watch("tasks", (docs) => { data.tasks = docs.map((d) => d.data()); });
      watch("journal", (docs) => { data.journal = docs.map((d) => d.data()); });
      draw();
      $("children").append(childCard);
    });
  }, fail);
}

const stepsFail = (error) => alert(error.code === "permission-denied"
  ? tr("Please publish the new Firebase rules first.") : tr("Error: ") + (error.code || error.message));

function showMembers() {
  const approvedOnes = query(collection(db, "users"), where("status", "==", "approved"));
  stops.members = onSnapshot(approvedOnes, (list) => {
    const others = list.docs.filter((item) => item.data().role !== "admin");
    $("memberList").replaceChildren();
    if (!others.length) $("memberList").append(el("p", tr("No members yet."), "empty"));
    // The admin can turn on exam results for their own page too
    const mine = list.docs.find((item) => item.id === me.uid);
    if (mine) {
      const row = el("label", "", "card option");
      const tick = el("input");
      tick.type = "checkbox";
      tick.checked = (mine.data().steps || []).includes("exams");
      tick.onchange = () => updateDoc(mine.ref, { steps: withExams(ALL, tick.checked) }).catch(stepsFail);
      row.append(tick, el("span", tr("📝 Exam results for me")));
      $("memberList").prepend(row);
    }
    others.forEach((item) => {
      const member = item.data();
      const shown = withExams(stepsShown(member.steps), (member.steps || []).includes("exams"));
      $("memberList").append(card(member.name + " · " + tr("{n} of {m} steps", { n: shown.length, m: ALL.length + 1 }), [
        [tr("👁️ Steps"), () => chooseSteps($("familyTab"), member.name, withExams(ALL, true), shown, (steps) =>
          updateDoc(item.ref, { steps }).catch(stepsFail)), "plain"]
      ]));
    });
  }, fail);
}

function showPending() {
  const waiting = query(collection(db, "users"), where("status", "==", "pending"));
  stops.pending = onSnapshot(waiting, (list) => {
    $("pending").replaceChildren();
    if (list.empty) $("pending").textContent = tr("No one is waiting.");
    list.forEach((item) => {
      const set = (status) => () => updateDoc(item.ref, { status }).catch(fail);
      $("pending").append(card(item.data().name + " - " + item.data().email, [
        [tr("Approve"), set("approved")],
        [tr("Reject"), set("rejected"), "plain"]
      ]));
    });
  }, fail);
}
