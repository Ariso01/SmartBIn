
// ===================================
// SMARTBIN COLLECTION HISTORY
// ===================================

let collectionRecords = [];
let unsubscribeCollections = null;

// ===================================
// POPULATE BIN DROPDOWN
// ===================================

function populateBinDropdown() {
    const select = document.getElementById("collectionBin");

    if (!select || !window.smartBinAPI) return;

    const currentValue = select.value;
    const bins = window.smartBinAPI.getBins() || [];

    select.textContent = "";

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Select a Bin";
    select.appendChild(placeholder);

    bins.forEach(bin => {
        const option = document.createElement("option");

        option.value = bin.id;
        option.textContent = bin.id + " - " + bin.location;

        select.appendChild(option);
    });

    if (bins.some(bin => bin.id === currentValue)) {
        select.value = currentValue;
    }
}

// ===================================
// DISPLAY COLLECTION HISTORY
// ===================================

function displayCollections() {
    const table = document.getElementById("collectionTable");
    const count = document.getElementById("collectionCount");
    const emptyMessage = document.getElementById("emptyCollectionMessage");

    if (!table) return;

    table.textContent = "";

    const sortedRecords = [...collectionRecords].sort(
        (a, b) => new Date(b.time) - new Date(a.time)
    );

    sortedRecords.forEach(record => {
        const row = document.createElement("tr");

        const idCell = document.createElement("td");
        idCell.textContent = record.id || "";

        const locationCell = document.createElement("td");
        locationCell.textContent = record.location || "";

        const dateCell = document.createElement("td");

        const date = new Date(record.time);

        dateCell.textContent = isNaN(date.getTime())
            ? "Unknown date"
            : date.toLocaleString();

        row.append(idCell, locationCell, dateCell);

        table.appendChild(row);
    });

    if (count) {
        count.textContent =
            "Total Collections: " + collectionRecords.length;
    }

    if (emptyMessage) {
        emptyMessage.hidden = collectionRecords.length !== 0;
    }
}

// ===================================
// REAL-TIME FIRESTORE LISTENER
// ===================================

function startCollectionListener() {

    if (!window.smartBinFirestoreAPI) {
        console.error("Firestore API is not available.");
        return;
    }

    if (unsubscribeCollections) {
        unsubscribeCollections();
    }

    unsubscribeCollections =
        window.smartBinFirestoreAPI.listenToCollections(records => {

            collectionRecords = records || [];

            displayCollections();

            console.log(
                "Collection history updated from Firestore!"
            );
        });
}

// ===================================
// RECORD A NEW COLLECTION
// ===================================

const collectionForm =
    document.getElementById("collectionForm");

if (collectionForm) {

    collectionForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        if (!window.smartBinAPI ||
            !window.smartBinFirestoreAPI) {

            alert("Firebase is not ready. Please try again.");
            return;
        }

        const selectedId =
            document.getElementById("collectionBin").value;

        const bins = window.smartBinAPI.getBins() || [];

        const bin = bins.find(item => item.id === selectedId);

        if (!bin) {
            alert("Please select a valid bin.");
            return;
        }

        const confirmed = confirm(
            "Confirm collection for " + bin.id + "?"
        );

        if (!confirmed) return;

        const submitButton = collectionForm.querySelector(
            'button[type="submit"]'
        );

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Saving...";
        }

        const record = {
            id: bin.id,
            location: bin.location,
            time: new Date().toISOString()
        };

        try {

            await window.smartBinFirestoreAPI
                .recordCollectionToFirestore(record);

            collectionForm.reset();

            alert("Collection recorded successfully!");

        } catch (error) {

            console.error(
                "Collection recording failed:",
                error
            );

            alert(
                "Could not save the collection. Please check your connection and try again."
            );

        } finally {

            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Record Collection";
            }
        }
    });
}

// ===================================
// LISTEN FOR BIN UPDATES
// ===================================

window.addEventListener(
    "smartBinBinsUpdated",
    populateBinDropdown
);

// ===================================
// WAIT FOR FIRESTORE INITIALIZATION
// ===================================

window.addEventListener("smartBinFirestoreReady", () => {

    populateBinDropdown();

    startCollectionListener();

    console.log("Collection history system initialized!");
});
