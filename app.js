import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut }
  from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc, onSnapshot, collection, query, where }
  from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const $ = (id) => document.getElementById(id);
const say = (text) => { $("message").textContent = text; };
const fail = (error) => say("Error: " + (error.code || error.message));
let stops = {};

function stop(key) {
  if (stops[key]) stops[key]();
  delete stops[key];
}

function card(text, buttons) {
  const box = document.createElement("div");
  box.className = "card";
  box.textContent = text;
  for (const [label, action, style] of buttons) {
    const button = document.createElement("button");
    button.textContent = label;
    button.className = style || "";
    button.onclick = action;
    box.append(button);
  }
  return box;
}

$("authForm").onsubmit = (e) => {
  e.preventDefault();
  say("Logging in...");
  signInWithEmailAndPassword(auth, $("email").value, $("password").value).catch(fail);
};

$("register").onclick = () => {
  if (!$("name").value.trim()) return say("Please type your name.");
  if (!$("authForm").reportValidity()) return;
  say("Registering...");
  createUserWithEmailAndPassword(auth, $("email").value, $("password").value).catch(fail);
};

$("logout").onclick = () => signOut(auth);
$("back").onclick = () => showChild(null);

function showChild(child) {
  $("childHome").hidden = !child;
  $("family").hidden = !!child;
  $("logout").hidden = !!child;
  $("admin").hidden = !!child || !stops.pending;
  $("welcome").hidden = !!child;
  if (child) $("childHello").textContent = "Hello, " + child.name + "!";
}

onAuthStateChanged(auth, async (user) => {
  ["profile", "children", "pending"].forEach(stop);
  $("authForm").hidden = !!user;
  $("account").hidden = !user;
  showChild(null);
  $("family").hidden = true;
  $("welcome").textContent = "";
  $("children").replaceChildren();
  $("pending").replaceChildren();
  if (!user) { $("authForm").reset(); return say(""); }

  say("Loading your account...");
  try {
    const ref = doc(db, "users", user.uid);
    if (!(await getDoc(ref)).exists()) {
      const name = $("name").value.trim() || user.email.split("@")[0];
      await setDoc(ref, { name: name.slice(0, 60), email: user.email, role: "member", status: "pending" });
    }
    stops.profile = onSnapshot(ref, (snap) => showProfile(user, snap.data()), fail);
  } catch (error) {
    fail(error);
  }
});

function showProfile(user, profile) {
  say("");
  const approved = profile.status === "approved";
  const isAdmin = approved && profile.role === "admin";
  if (approved) $("welcome").textContent = "Welcome, " + profile.name + (isAdmin ? " (Admin)" : "") + "!";
  else if (profile.status === "rejected") $("welcome").textContent = "Sorry, your request was not approved.";
  else $("welcome").textContent = "Thank you, " + profile.name + ". Please wait for admin approval.";

  if (!approved) { stop("children"); $("family").hidden = true; }
  else if (!stops.children) { $("family").hidden = false; showChildren(user); }

  if (isAdmin && !stops.pending) showPending();
  if (!isAdmin) stop("pending");
  $("admin").hidden = !isAdmin || !$("childHome").hidden;
}

function showChildren(user) {
  const children = collection(db, "users", user.uid, "children");
  $("childForm").onsubmit = (e) => {
    e.preventDefault();
    const name = $("childName").value.trim();
    if (!name) return;
    addDoc(children, { name, view: $("childView").value }).catch(fail);
    $("childForm").reset();
  };
  stops.children = onSnapshot(children, (list) => {
    $("children").replaceChildren();
    if (list.empty) $("children").textContent = "No children added yet.";
    list.forEach((item) => {
      const child = item.data();
      $("children").append(card(child.name + " (" + (child.view === "kids" ? "Kids" : "Juniors") + ")", [
        ["Open", () => showChild(child)],
        ["Remove", () => confirm("Remove " + child.name + "?") && deleteDoc(item.ref).catch(fail), "plain"]
      ]));
    });
  }, fail);
}

function showPending() {
  const waiting = query(collection(db, "users"), where("status", "==", "pending"));
  stops.pending = onSnapshot(waiting, (list) => {
    $("pending").replaceChildren();
    if (list.empty) $("pending").textContent = "No one is waiting.";
    list.forEach((item) => {
      const set = (status) => () => updateDoc(item.ref, { status }).catch(fail);
      $("pending").append(card(item.data().name + " - " + item.data().email, [
        ["Approve", set("approved")],
        ["Reject", set("rejected"), "plain"]
      ]));
    });
  }, fail);
}
