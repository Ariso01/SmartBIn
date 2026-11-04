
import { auth } from "./firebase.js";

import {
    signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/13.1.0/firebase-auth.js";

const loginForm = document.getElementById("loginForm");

loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const email = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    const message = document.getElementById("loginMessage");

    message.textContent = "Signing in...";

    try {

        await signInWithEmailAndPassword(auth, email, password);

        window.location.href = "index.html";

    } catch (error) {

        console.error("Login error:", error);

        message.textContent =
            "Login failed. Please check your email and password.";

    }

});
