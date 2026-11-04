
// ===================================
// SMARTBIN FIRESTORE SYNC
// ===================================

import { db, auth } from "./firebase.js";

import {
    collection,
    doc,
    getDocs,
    setDoc,
    deleteDoc,
    onSnapshot,
    addDoc,
    updateDoc,
    writeBatch
} from "https://www.gstatic.com/firebasejs/13.1.0/firebase-firestore.js";

import { onAuthStateChanged } from
    "https://www.gstatic.com/firebasejs/13.1.0/firebase-auth.js";


// ===================================
// FIRESTORE READINESS STATUS
// ===================================

window.smartBinFirestoreReady = false;


// ===================================
// BIN OPERATIONS
// ===================================

// Upload all existing bins to Firestore
export async function uploadBinsToFirestore(bins) {

    try {

        for (const bin of bins) {
            await setDoc(doc(db, "bins", bin.id), bin);
        }

        console.log("Bins uploaded to Firestore successfully!");

    } catch (error) {

        console.error("Error uploading bins:", error);
        throw error;
    }
}


// Download bins from Firestore
export async function getBinsFromFirestore() {

    try {

        const snapshot = await getDocs(collection(db, "bins"));

        return snapshot.docs.map(document => ({
            ...document.data(),
            id: document.id
        }));

    } catch (error) {

        console.error("Error downloading bins:", error);
        throw error;
    }
}


// Save one bin
export async function saveBinToFirestore(bin) {

    await setDoc(doc(db, "bins", bin.id), bin);
}


// Delete one bin
export async function deleteBinFromFirestore(binId) {

    await deleteDoc(doc(db, "bins", binId));
}


// ===================================
// RECORD COLLECTION
// ===================================

export async function recordCollectionInFirestore(record) {

    const batch = writeBatch(db);

    const binRef = doc(db, "bins", record.id);

    const collectionRef = doc(collection(db, "collections"));

    // Save collection history
    batch.set(collectionRef, record);

    // Reset bin after collection
    batch.update(binRef, {
        level: 0,
        online: true
    });

    // Commit both operations together
    await batch.commit();

    console.log("Collection and bin update saved to Firestore!");
}


// ===================================
// FIRESTORE API FOR OTHER SCRIPTS
// ===================================

window.smartBinFirestoreAPI = {

    // Bin operations
    saveBinToFirestore,
    deleteBinFromFirestore,
    getBinsFromFirestore,

    // Collection operations
    recordCollectionToFirestore: recordCollectionInFirestore,

    listenToCollections: (callback) => {

        return onSnapshot(
            collection(db, "collections"),

            snapshot => {

                const records = snapshot.docs.map(document => ({
                    ...document.data(),
                    firestoreId: document.id
                }));

                callback(records);
            },

            error => {
                console.error("Collection history sync failed:", error);
            }
        );
    },

    // Notification operations
    saveNotificationToFirestore: async (record) => {

        return await addDoc(
            collection(db, "notifications"),
            record
        );
    },

    updateNotificationInFirestore: async (documentId, changes) => {

        return await updateDoc(
            doc(db, "notifications", documentId),
            changes
        );
    },

    // Analytics history operations
    getHistoryFromFirestore: async () => {

        const snapshot = await getDocs(
            collection(db, "history")
        );

        return snapshot.docs.map(document => ({
            id: document.id,
            ...document.data()
        }));
    },

    saveHistoryToFirestore: async (record) => {

        return await addDoc(
            collection(db, "history"),
            record
        );
    }
};


// ===================================
// REAL-TIME BIN SYNCHRONIZATION
// ===================================

let unsubscribeBins = null;

onAuthStateChanged(auth, async (user) => {

    // Stop previous listener
    if (unsubscribeBins) {

        unsubscribeBins();
        unsubscribeBins = null;
    }

    // Reset readiness when logged out
    window.smartBinFirestoreReady = false;

    if (!user) {
        console.log("User is not authenticated.");
        return;
    }

    try {

        // Check whether main SmartBin API is available
        if (!window.smartBinAPI) {
            throw new Error("SmartBin API is not available.");
        }

        // Load existing bins
        const cloudBins = await getBinsFromFirestore();

        if (cloudBins.length > 0) {

            window.smartBinAPI.setBins(cloudBins);

            window.smartBinAPI.refreshDashboard();

            console.log("Bins loaded from Firestore!");

        } else {

            // First-time upload
            const localBins = window.smartBinAPI.getBins();

            await uploadBinsToFirestore(localBins);

            console.log("Existing bins uploaded to Firestore!");
        }


        // Start real-time bin listener
        unsubscribeBins = onSnapshot(
            collection(db, "bins"),

            (snapshot) => {

                const updatedBins = snapshot.docs.map(document => ({
                    ...document.data(),
                    id: document.id
                }));

                // Update local bin data
                window.smartBinAPI.setBins(updatedBins);

                // Refresh dashboard
                window.smartBinAPI.refreshDashboard();

                // Notify other scripts
                window.dispatchEvent(
                    new Event("smartBinBinsUpdated")
                );

                console.log(
                    "Dashboard updated with live Firestore data!"
                );
            },

            (error) => {

                console.error(
                    "Real-time bin listener failed:",
                    error
                );
            }
        );


        // Mark Firestore as ready
        window.smartBinFirestoreReady = true;

        // Notify Analytics and Collection History
        window.dispatchEvent(
            new Event("smartBinFirestoreReady")
        );

        console.log("Real-time bin listener started!");

    } catch (error) {

        console.error("Firestore sync failed:", error);
    }
});

