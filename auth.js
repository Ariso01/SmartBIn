
import { auth } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/13.1.0/firebase-auth.js";

// Check authentication
onAuthStateChanged(auth, user => {

    if (!user) {
        window.location.replace("login.html");
    }

});

// Logout functionality
document.addEventListener("DOMContentLoaded", () => {

    const logoutButton = document.getElementById("logoutBtn");

    if (logoutButton) {

        logoutButton.addEventListener("click", async event => {

            event.preventDefault();

            try {

                await signOut(auth);

                window.location.replace("login.html");

            } catch (error) {

                console.error("Logout error:", error);
                alert("Unable to log out. Please try again.");

            }

        });

    }

});
