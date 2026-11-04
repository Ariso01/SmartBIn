
const NOTIFICATION_KEY = "smartbin_notifications";
const STATE_KEY = "smartbin_notification_states";
const PERMISSION_KEY = "smartbin_browser_notifications";

// Load saved records
function getNotifications() {
    try {
        const data = JSON.parse(
            localStorage.getItem(NOTIFICATION_KEY) || "[]"
        );

        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

// Determine current bin condition
function getAlertStatus(bin) {

    if (!bin.online) return "offline";
    if (bin.level >= 80) return "full";
    if (bin.level >= 60) return "warning";

    return "normal";
}

// Check for new alerts
async function checkNotifications() {

    let previousStates = {};

    try {
        previousStates = JSON.parse(
            localStorage.getItem(STATE_KEY) || "{}"
        );

        if (!previousStates || Array.isArray(previousStates) ||
            typeof previousStates !== "object") {
            previousStates = {};
        }
    } catch {
        previousStates = {};
    }

    const records = getNotifications();

    bins.forEach(async bin => {

        const currentStatus = getAlertStatus(bin);
        const previousStatus = previousStates[bin.id];

        // Create an alert only when the condition changes
        if (currentStatus !== "normal" &&
            currentStatus !== previousStatus) {

            let message;

            if (currentStatus === "offline") {
                message = bin.id + " is offline.";
            } else if (currentStatus === "full") {
                message = bin.id + " is full (" + bin.level + "%).";
            } else {
                message = bin.id + " is nearly full (" + bin.level + "%).";
            }

            const notification = {
                id: bin.id,
                location: bin.location,
                status: currentStatus,
                message: message,
                time: new Date().toISOString(),
                resolved: false
            };

            records.push(notification);

            // Save new notification to Firestore
try {
    const docRef = await window.smartBinFirestoreAPI
        .saveNotificationToFirestore(notification);

    notification.firestoreId = docRef.id;

    console.log("Notification saved to Firestore:", docRef.id);
} catch (error) {
    console.error("Notification sync failed:", error);
}
            

            // Browser notification, if permission was enabled
            const enabled =
                localStorage.getItem(PERMISSION_KEY) === "true";

            if (enabled && Notification.permission === "granted") {
                new Notification("SmartBin Alert", {
                    body: message
                });
            }
        }

        // Mark previous alerts as resolved
        if (currentStatus === "normal" &&
            previousStatus &&
            previousStatus !== "normal") {

            records.forEach(record => {
    if (record.id === bin.id && !record.resolved) {
        record.resolved = true;

        // Update resolved notification in Firestore
        if (record.firestoreId) {
            window.smartBinFirestoreAPI
                .updateNotificationInFirestore(
                    record.firestoreId,
                    { resolved: true }
                )
                .catch(error => {
                    console.error("Notification update failed:", error);
                });
        }
    }
});
        }

        previousStates[bin.id] = currentStatus;
    });

    saveNotifications(records);

    localStorage.setItem(
        STATE_KEY,
        JSON.stringify(previousStates)
    );
}

// Save records
function saveNotifications(records) {
    localStorage.setItem(
        NOTIFICATION_KEY,
        JSON.stringify(records)
    );
}

// Display notification history
function displayNotifications() {

    const list = document.getElementById("notificationList");
    if (!list) return;

    const records = getNotifications();

    list.textContent = "";

    records.slice().reverse().forEach(record => {

        const card = document.createElement("div");

        card.className = "notification-card " +
            (record.resolved ? "resolved" : record.status);

        const heading = document.createElement("h3");
        heading.textContent = record.resolved
            ? "Alert Resolved"
            : record.message;

        const details = document.createElement("p");
        details.textContent =
            record.location + " | " +
            new Date(record.time).toLocaleString();

        const status = document.createElement("p");
        status.textContent = record.resolved
            ? "Condition returned to normal."
            : "Status: " + record.status.toUpperCase();

        card.append(heading, details, status);
        list.appendChild(card);
    });

    document.getElementById("alertCount").textContent =
        "Notifications: " + records.length;

    document.getElementById("emptyMessage").hidden =
        records.length > 0;
}

// Enable browser notifications
const enableButton = document.getElementById("enableNotifications");

if (enableButton) {
    enableButton.addEventListener("click", async () => {

        if (!("Notification" in window)) {
            alert("Your browser does not support notifications.");
            return;
        }

        const permission = await Notification.requestPermission();

        if (permission === "granted") {
            localStorage.setItem(PERMISSION_KEY, "true");
            alert("Browser notifications enabled!");
        } else {
            alert("Notification permission was not granted.");
        }
    });
}

// Clear notification history
const clearButton = document.getElementById("clearNotifications");

if (clearButton) {
    clearButton.addEventListener("click", () => {

        if (confirm("Clear all notification history?")) {
            saveNotifications([]);
            displayNotifications();
        }
    });
}

// Initialize after Firestore is ready
function initializeNotifications() {
    checkNotifications();
    displayNotifications();
}

if (window.smartBinFirestoreAPI) {
    initializeNotifications();
} else {
    window.addEventListener(
        "smartBinFirestoreReady",
        initializeNotifications,
        { once: true }
    );
}
