// Firebase setup for Chiraku
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const app = initializeApp({
  apiKey: "AIzaSyCQlhJZ_Rs-5Wl48BjIGqtzyDLF26ImXzI",
  authDomain: "chiraku-d4ecf.firebaseapp.com",
  projectId: "chiraku-d4ecf",
  storageBucket: "chiraku-d4ecf.firebasestorage.app",
  messagingSenderId: "354073539482",
  appId: "1:354073539482:web:5b84c5616abc80eaf00023"
});

export const auth = getAuth(app);
export const db = getFirestore(app);
