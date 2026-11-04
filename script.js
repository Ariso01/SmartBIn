
// ===================================
// SMARTBIN DATA STORAGE
// ===================================

const STORAGE_KEY = "smartbin_bins";

const defaultBins = [
    { id: "BIN-001", location: "Main Entrance", level: 35, online: true },
    { id: "BIN-002", location: "College Canteen", level: 85, online: true },
    { id: "BIN-003", location: "Library", level: 60, online: true },
    { id: "BIN-004", location: "Parking Area", level: 95, online: true },
    { id: "BIN-005", location: "Science Block", level: 20, online: true },
    { id: "BIN-006", location: "Sports Ground", level: 0, online: false }
];

// Load saved bins or initialize default data
let bins;

try {
    const savedBins = localStorage.getItem(STORAGE_KEY);
    bins = savedBins ? JSON.parse(savedBins) : defaultBins;

    if (!Array.isArray(bins)) {
        throw new Error("Invalid saved bin data");
    }
} catch (error) {
    bins = defaultBins.map(bin => ({ ...bin }));
}



function saveBins() {

    // Save current bin information locally
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bins));

    // Calculate average of online bins
    const activeBins = bins.filter(bin => bin.online);

    const average = activeBins.length
        ? Math.round(
            activeBins.reduce((sum, bin) => sum + bin.level, 0)
            / activeBins.length
        )
        : 0;

    // Load existing history
    let history = [];

    try {
        history = JSON.parse(
            localStorage.getItem("smartbin_history") || "[]"
        );

        if (!Array.isArray(history)) history = [];

    } catch (error) {
        history = [];
    }

    // Create a new history snapshot
    const record = {
        time: new Date().toISOString(),
        average: average
    };

    // Save snapshot locally
    history.push(record);
    history = history.slice(-100);

    localStorage.setItem(
        "smartbin_history",
        JSON.stringify(history)
    );

    // Also save snapshot to Firestore
    if (window.smartBinFirestoreAPI) {
        window.smartBinFirestoreAPI
            .saveHistoryToFirestore(record)
            .catch(error => {
                console.error("History sync failed:", error);
            });
    }
}



// Initialize storage on first visit
if (localStorage.getItem(STORAGE_KEY) === null) {
    saveBins();
}


// ===================================
// BIN STATUS
// ===================================

function getBinStatus(bin) {
    if (!bin.online) return "offline";
    if (bin.level >= 80) return "full";
    if (bin.level >= 60) return "warning";
    return "normal";
}

function getStatusLabel(status) {
    const labels = {
        normal: "Normal",
        warning: "Nearly Full",
        full: "Full",
        offline: "Offline"
    };

    return labels[status];
}


// ===================================
// DASHBOARD
// ===================================

function updateStatistics() {

    const total = bins.length;
    const active = bins.filter(bin => bin.online).length;
    const nearlyFull = bins.filter(
        bin => bin.online && bin.level >= 60
    ).length;
    const offline = bins.filter(bin => !bin.online).length;

    const elements = {
        totalBins: total,
        activeBins: active,
        nearlyFull: nearlyFull,
        offlineBins: offline
    };

    Object.entries(elements).forEach(([id, value]) => {
        const element = document.getElementById(id);

        if (element) element.textContent = value;
    });
}

function displayDashboard() {

    const table = document.getElementById("binTable");

    if (!table) return;

    table.textContent = "";

    bins.forEach(bin => {

        const status = getBinStatus(bin);

        const row = document.createElement("tr");

        const idCell = document.createElement("td");
        const idText = document.createElement("strong");
        idText.textContent = bin.id;
        idCell.appendChild(idText);

        const locationCell = document.createElement("td");
        locationCell.textContent = bin.location;

        const levelCell = document.createElement("td");

        if (bin.online) {

            const track = document.createElement("div");
            track.className = "level-track";

            const fill = document.createElement("div");
            fill.className = "level-fill";

            if (status === "warning") fill.classList.add("warning");
            if (status === "full") fill.classList.add("danger");

            fill.style.width = bin.level + "%";
            track.appendChild(fill);

            levelCell.appendChild(track);
            levelCell.append(document.createTextNode(bin.level + "%"));

        } else {
            levelCell.textContent = "No data";
        }

        const statusCell = document.createElement("td");
        const badge = document.createElement("span");

        badge.className = "status " + status;
        badge.textContent = getStatusLabel(status);

        statusCell.appendChild(badge);

        row.append(idCell, locationCell, levelCell, statusCell);
        table.appendChild(row);
    });

    updateStatistics();
}


// ===================================
// ALL BINS PAGE
// ===================================

function displayAllBins() {

    const table = document.getElementById("allBinsTable");

    if (!table) return;

    table.textContent = "";

    const search = document.getElementById("searchInput")
        .value.toLowerCase().trim();

    const filter = document.getElementById("statusFilter").value;

    const filteredBins = bins.filter(bin => {

        const matchesSearch =
            bin.id.toLowerCase().includes(search) ||
            bin.location.toLowerCase().includes(search);

        const matchesStatus =
            filter === "all" || getBinStatus(bin) === filter;

        return matchesSearch && matchesStatus;
    });

    filteredBins.forEach(bin => {

        const status = getBinStatus(bin);
        const row = document.createElement("tr");

        const idCell = document.createElement("td");
        idCell.textContent = bin.id;

        const locationCell = document.createElement("td");
        locationCell.textContent = bin.location;

        const levelCell = document.createElement("td");
        levelCell.textContent = bin.online ? bin.level + "%" : "No data";

        const statusCell = document.createElement("td");
        const badge = document.createElement("span");

        badge.className = "status " + status;
        badge.textContent = getStatusLabel(status);

        statusCell.appendChild(badge);

        const actionsCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.className = "action-btn";
        editButton.dataset.action = "edit";
        editButton.dataset.id = bin.id;

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "action-btn delete-btn";
        deleteButton.dataset.action = "delete";
        deleteButton.dataset.id = bin.id;

        actionsCell.append(editButton, deleteButton);

        row.append(
            idCell,
            locationCell,
            levelCell,
            statusCell,
            actionsCell
        );

        table.appendChild(row);
    });

    document.getElementById("binCount").textContent =
        "Showing " + filteredBins.length + " of " + bins.length + " bins";

    document.getElementById("emptyMessage").hidden =
        filteredBins.length !== 0;
}


// ===================================
// ADD AND EDIT BINS
// ===================================

const binForm = document.getElementById("binForm");

let editingId = null;

function openBinForm(bin = null) {

    binForm.hidden = false;

    editingId = bin ? bin.id : null;

    document.getElementById("formTitle").textContent =
        bin ? "Edit Bin" : "Add New Bin";

    document.getElementById("binId").value = bin ? bin.id : "";
    document.getElementById("binLocation").value =
        bin ? bin.location : "";
    document.getElementById("binLevel").value =
        bin ? bin.level : 0;
    document.getElementById("binOnline").checked =
        bin ? bin.online : true;

    document.getElementById("binId").disabled = Boolean(bin);

    document.getElementById("saveBinBtn").textContent =
        bin ? "Update Bin" : "Save Bin";

    binForm.scrollIntoView({ behavior: "smooth" });
}

function closeBinForm() {
    binForm.reset();
    binForm.hidden = true;
    editingId = null;
    document.getElementById("binId").disabled = false;
}

if (binForm) {

    document.getElementById("addBinBtn").addEventListener("click", () => {
        openBinForm();
    });

    document.getElementById("cancelBtn").addEventListener("click", () => {
        closeBinForm();
    });

    binForm.addEventListener("submit", async event => {

        event.preventDefault();

        const id = document.getElementById("binId")
            .value.trim().toUpperCase();

        const location = document.getElementById("binLocation")
            .value.trim();

        const level = Number(document.getElementById("binLevel").value);

        const online = document.getElementById("binOnline").checked;

        if (!id || !location || !Number.isInteger(level) ||
            level < 0 || level > 100) {
            alert("Please enter valid bin details.");
            return;
        }

        if (!editingId && bins.some(bin => bin.id === id)) {
            alert("This Bin ID already exists!");
            return;
        }

        if (editingId) {

            const bin = bins.find(bin => bin.id === editingId);

            if (bin) {
                bin.location = location;
                bin.level = level;
                bin.online = online;
            }

        } else {

            bins.push({
                id: id,
                location: location,
                level: level,
                online: online
            });
        }

        // Save locally first
saveBins();

// Find the newly added or updated bin
const savedBin = bins.find(
    bin => bin.id === (editingId || id)
);

// Sync with Firestore
try {
    await window.smartBinFirestoreAPI.saveBinToFirestore(savedBin);
    console.log("Bin saved to Firestore:", savedBin.id);
} catch (error) {
    console.error("Firestore save failed:", error);
    alert("Bin saved locally, but cloud syncing failed.");
}

closeBinForm();
displayAllBins();
    });

    document.getElementById("searchInput").addEventListener(
        "input", displayAllBins
    );

    document.getElementById("statusFilter").addEventListener(
        "change", displayAllBins
    );

    document.getElementById("allBinsTable").addEventListener(
    "click", async event => {

            const button = event.target.closest("button[data-action]");

            if (!button) return;

            const id = button.dataset.id;
            const action = button.dataset.action;

            const bin = bins.find(item => item.id === id);

            if (!bin) return;

            if (action === "edit") {

                openBinForm(bin);

            } else if (action === "delete") {

                const confirmed = confirm(
                    "Are you sure you want to delete " + id + "?"
                );

                if (confirmed) {
    bins = bins.filter(item => item.id !== id);

    // Save locally
    saveBins();

    // Delete from Firestore
    try {
        await window.smartBinFirestoreAPI.deleteBinFromFirestore(id);
        console.log("Bin deleted from Firestore:", id);
    } catch (error) {
        console.error("Firestore delete failed:", error);
        alert("Bin deleted locally, but cloud deletion failed.");
    }

    displayAllBins();
}
            }
        }
    );
}


// ===================================
// REFRESH AND INITIALIZE
// ===================================

const refreshButton = document.getElementById("refreshBtn");

if (refreshButton) {
    refreshButton.addEventListener("click", () => {
        displayDashboard();
    });
}

displayDashboard();
displayAllBins();

// Make SmartBin functions accessible to Firebase modules
window.smartBinAPI = {
    getBins: () => bins,

    setBins: (newBins) => {
        bins = newBins;
        localStorage.setItem("smartbin_bins", JSON.stringify(bins));
    },

    refreshDashboard: () => {
        if (typeof displayDashboard === "function") {
            displayDashboard();
        }

        if (typeof displayAllBins === "function") {
            displayAllBins();
        }
    }
};