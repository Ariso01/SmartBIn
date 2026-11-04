
import { initializeApp } from
    "https://www.gstatic.com/firebasejs/13.1.0/firebase-app.js";

import { getFirestore } from
    "https://www.gstatic.com/firebasejs/13.1.0/firebase-firestore.js";

import { getAuth } from
    "https://www.gstatic.com/firebasejs/13.1.0/firebase-auth.js";

// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyC7tXZWWhXGebqVes-CgWRoNjIDDAmUIBI",
    authDomain: "smartbin-5bf1a.firebaseapp.com",
    projectId: "smartbin-5bf1a",
    storageBucket: "smartbin-5bf1a.firebasestorage.app",
    messagingSenderId: "608972170194",
    appId: "1:608972170194:web:76d6171d77b64a2c9c5e0b"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

const db = getFirestore(app);
const auth = getAuth(app);

console.log("Firebase connected successfully!");

export { app, db, auth };