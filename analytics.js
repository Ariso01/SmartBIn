
// ===================================
// SMARTBIN ANALYTICS
// ===================================

async function initializeAnalytics() {

    const STORAGE_KEY = "smartbin_bins";
    const HISTORY_KEY = "smartbin_history";

    // ===================================
    // LOAD CURRENT BIN DATA
    // ===================================

    let bins = [];

    try {

        bins = await window.smartBinFirestoreAPI.getBinsFromFirestore();

        // Use local data if Firestore has no bins
        if (!bins || bins.length === 0) {
            bins = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "[]"
            );
        }

    } catch (error) {

        console.error("Could not load bins from Firestore:", error);

        bins = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
        );
    }

    if (!Array.isArray(bins)) {
        bins = [];
    }


    // ===================================
    // CALCULATE CURRENT STATISTICS
    // ===================================

    const onlineBins = bins.filter(bin => bin.online);
    const offlineBins = bins.filter(bin => !bin.online);

    const fullBins = onlineBins.filter(
        bin => Number(bin.level) >= 80
    );

    const warningBins = onlineBins.filter(
        bin => Number(bin.level) >= 60 &&
               Number(bin.level) < 80
    );

    const normalBins = onlineBins.filter(
        bin => Number(bin.level) < 60
    );

    const average = onlineBins.length
        ? Math.round(
            onlineBins.reduce(
                (sum, bin) => sum + Number(bin.level || 0),
                0
            ) / onlineBins.length
        )
        : 0;


    // ===================================
    // DISPLAY STATISTICS
    // ===================================

    document.getElementById("analyticsTotal").textContent =
        bins.length;

    document.getElementById("averageLevel").textContent =
        average + "%";

    document.getElementById("fullCount").textContent =
        fullBins.length;

    document.getElementById("offlineCount").textContent =
        offlineBins.length;


    // ===================================
    // CHART 1: WASTE DISTRIBUTION
    // ===================================

    const distributionCanvas =
        document.getElementById("distributionChart");

    if (distributionCanvas) {

        if (Chart.getChart(distributionCanvas)) {
            Chart.getChart(distributionCanvas).destroy();
        }

        new Chart(distributionCanvas, {

            type: "doughnut",

            data: {
                labels: ["Normal", "Nearly Full", "Full"],

                datasets: [{
                    data: [
                        normalBins.length,
                        warningBins.length,
                        fullBins.length
                    ],

                    backgroundColor: [
                        "#39A96B",
                        "#E9AC42",
                        "#E56B6B"
                    ],

                    borderWidth: 0
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom"
                    }
                }
            }
        });
    }


    // ===================================
    // CHART 2: BIN CONNECTIVITY
    // ===================================

    const connectivityCanvas =
        document.getElementById("connectivityChart");

    if (connectivityCanvas) {

        if (Chart.getChart(connectivityCanvas)) {
            Chart.getChart(connectivityCanvas).destroy();
        }

        new Chart(connectivityCanvas, {

            type: "pie",

            data: {
                labels: ["Online", "Offline"],

                datasets: [{
                    data: [
                        onlineBins.length,
                        offlineBins.length
                    ],

                    backgroundColor: [
                        "#39A96B",
                        "#AEB9B1"
                    ],

                    borderWidth: 0
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom"
                    }
                }
            }
        });
    }


    // ===================================
    // CHART 3: HISTORICAL WASTE TRENDS
    // ===================================

    let history = [];

    try {

        history = await window.smartBinFirestoreAPI
            .getHistoryFromFirestore();

        // Use local history if Firestore has no records
        if (!history || history.length === 0) {

            history = JSON.parse(
                localStorage.getItem(HISTORY_KEY) || "[]"
            );
        }

        history.sort((a, b) =>
            new Date(a.time) - new Date(b.time)
        );

    } catch (error) {

        console.error("Could not load history:", error);

        history = JSON.parse(
            localStorage.getItem(HISTORY_KEY) || "[]"
        );
    }

    if (!Array.isArray(history)) {
        history = [];
    }


    // ===================================
    // ILLUSTRATIVE DEMO DATA
    // ===================================

    // These are NOT actual sensor measurements.

    const demoLabels = [
        "Day 1",
        "Day 2",
        "Day 3",
        "Day 4",
        "Day 5",
        "Day 6",
        "Day 7"
    ];

    const demoLevels = [
        28, 35, 42, 38, 51, 58, 65
    ];

    let labels;
    let levels;
    let historyTitle;

    const historyNote =
        document.getElementById("historyNote");

    if (history.length >= 2) {

        // Actual saved manual-update snapshots
        const recentHistory = history.slice(-20);

        labels = recentHistory.map(item =>
            new Date(item.time).toLocaleString()
        );

        levels = recentHistory.map(item =>
            Number(item.average) || 0
        );

        historyTitle = "Recorded manual updates";

        if (historyNote) {
            historyNote.textContent =
                "These are saved snapshots from manual bin changes, not continuous sensor readings.";
        }

    } else {

        labels = demoLabels;
        levels = demoLevels;

        historyTitle = "Illustrative demo trend";

        if (historyNote) {
            historyNote.textContent =
                "Illustrative sample values only. Historical sensor readings will appear after IoT integration.";
        }
    }


    // ===================================
    // DISPLAY HISTORICAL CHART
    // ===================================

    const historyCanvas =
        document.getElementById("historyChart");

    if (historyCanvas) {

        if (Chart.getChart(historyCanvas)) {
            Chart.getChart(historyCanvas).destroy();
        }

        new Chart(historyCanvas, {

            type: "line",

            data: {
                labels: labels,

                datasets: [{
                    label: historyTitle,

                    data: levels,

                    borderColor: "#26945B",

                    backgroundColor:
                        "rgba(38, 148, 91, 0.10)",

                    fill: true,

                    tension: 0.4,

                    pointRadius: 4
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,

                        title: {
                            display: true,
                            text: "Average Waste Level (%)"
                        }
                    },

                    x: {
                        title: {
                            display: true,

                            text: history.length >= 2
                                ? "Recorded updates"
                                : "Illustrative days"
                        }
                    }
                },

                plugins: {
                    legend: {
                        display: true
                    }
                }
            }
        });
    }

    console.log("SmartBin Analytics initialized successfully!");
}


// ===================================
// WAIT FOR FIRESTORE TO BE READY
// ===================================

let analyticsInitialized = false;

function startAnalytics() {

    if (analyticsInitialized) return;

    if (!window.smartBinFirestoreAPI) {
        console.error("Firestore API is not available.");
        return;
    }

    analyticsInitialized = true;

    initializeAnalytics().catch(error => {

        analyticsInitialized = false;

        console.error(
            "Analytics initialization failed:",
            error
        );
    });
}


// Check whether Firestore setup has completed

if (window.smartBinFirestoreReady === true) {

    startAnalytics();

} else {

    window.addEventListener(
        "smartBinFirestoreReady",
        startAnalytics,
        { once: true }
    );
}
