// Parent PIN: stops a child leaving their own space
import { tr } from "./lang.js";
import { db } from "./firebase-config.js";
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const $ = (id) => document.getElementById(id);
const pinDoc = (uid) => doc(db, "users", uid, "settings", "pin");

// Shows a small box and returns what was typed, "forgot", or null if cancelled
export function ask(title, { digits = true, forgot = false, error = "" } = {}) {
  const input = $("pinInput");
  input.value = "";
  input.inputMode = digits ? "numeric" : "text";
  input.maxLength = digits ? 4 : 100;
  $("pinTitle").textContent = tr(title);
  $("pinError").textContent = error && tr(error);
  $("pinForgot").hidden = !forgot;
  $("pinBox").hidden = false;
  input.focus();
  return new Promise((resolve) => {
    const done = (value) => { $("pinBox").hidden = true; input.value = ""; resolve(value); };
    $("pinForm").onsubmit = (e) => { e.preventDefault(); done(input.value); };
    $("pinCancel").onclick = () => done(null);
    $("pinForgot").onclick = () => done("forgot");
  });
}

// The PIN is saved scrambled (hashed), not as plain numbers
async function scramble(uid, pin) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(uid + ":" + pin));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function savedPin(uid) {
  const snap = await getDoc(pinDoc(uid));
  return snap.exists() ? snap.data().hash : null;
}

export async function matches(uid, pin, hash) {
  return (await scramble(uid, pin)) === hash;
}

// Returns true when a new PIN has been saved
export async function newPin(uid) {
  let error = "";
  for (;;) {
    const first = await ask("Choose a 4-digit parent PIN", { error });
    if (first === null) return false;
    if (!/^\d{4}$/.test(first)) { error = "Use exactly 4 numbers."; continue; }
    const second = await ask("Type the PIN again");
    if (second === null) return false;
    if (first !== second) { error = "The two PINs did not match."; continue; }
    await setDoc(pinDoc(uid), { hash: await scramble(uid, first) });
    return true;
  }
}
