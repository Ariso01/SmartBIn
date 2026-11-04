
// ===================================
// SMARTBIN LOCATION MAP
// ===================================

// College map centre (approximate)
const collegeLatitude = 13.126;
const collegeLongitude = 77.620;

// Initialize map
const map = L.map("binMap").setView(
    [collegeLatitude, collegeLongitude],
    16
);

// OpenStreetMap tiles
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

// College marker
L.marker([collegeLatitude, collegeLongitude])
    .addTo(map)
    .bindPopup("<b>Brindavan College of Engineering</b>");

// Marker group
const binMarkers = L.layerGroup().addTo(map);

// Get marker colour
function getMarkerColor(bin) {

    if (!bin.online) return "gray";
    if (bin.level >= 80) return "red";
    if (bin.level >= 60) return "orange";

    return "green";
}

// Display bins on map
function displayBinLocations() {

    binMarkers.clearLayers();

    bins.forEach(bin => {

        // Demo coordinates around the college
        // Replace these with real GPS coordinates later.
        const demoLocations = {
            "BIN-001": [13.1265, 77.6205],
            "BIN-002": [13.1268, 77.6210],
            "BIN-003": [13.1257, 77.6195],
            "BIN-004": [13.1255, 77.6210],
            "BIN-005": [13.1262, 77.6190],
            "BIN-006": [13.1270, 77.6195]
        };

        const coordinates = demoLocations[bin.id];

        // Skip bins without assigned demo coordinates
        if (!coordinates) return;

        const marker = L.circleMarker(coordinates, {
            radius: 9,
            color: getMarkerColor(bin),
            fillColor: getMarkerColor(bin),
            fillOpacity: 0.8
        });

        const status = getStatusLabel(getBinStatus(bin));

        marker.bindPopup(`
            <b>${bin.id}</b><br>
            Location: ${bin.location}<br>
            Waste Level: ${bin.online ? bin.level + "%" : "No data"}<br>
            Status: ${status}
        `);

        marker.addTo(binMarkers);
    });
}

// Initial display
displayBinLocations();
