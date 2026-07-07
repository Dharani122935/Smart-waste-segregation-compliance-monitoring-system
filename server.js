const express = require("express");
const path = require("path");
const multer = require("multer"); // ✅ ADDED

const app = express();
const PORT = 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(__dirname));
app.use("/uploads", express.static("uploads")); // ✅ ADDED

/* ===== MULTER CONFIG ===== */
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, "uploads/");
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + "-" + file.originalname);
    }
});
const upload = multer({ storage });

/* ================= STORAGE ================= */

let reports = [];
let nextVisitData = {};
let paymentStatus = {};

const allHouses = ["H001", "H002"];

allHouses.forEach(id => {
    paymentStatus[id] = true;
});

/* ================= HOME ================= */

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "login.html"));
});

/* ================= LOGIN ================= */

app.post("/login", (req, res) => {

    const { username, password, role } = req.body;

    if (role === "collector" && username === "collector" && password === "1234")
        return res.redirect("/collector.html");

    if (role === "admin" && username === "admin" && password === "admin123")
        return res.redirect("/admin.html");

    if (role === "house" && allHouses.includes(username) && password === "house123")
        return res.redirect(`/house.html?houseId=${username}`);

    res.send("Invalid Login");
});

/* ================= UPDATE SEPARATION ================= */

app.post("/update-separation", upload.single("photo"), (req, res) => { // ✅ MODIFIED

    const { houseId, wasteType, status } = req.body;

    if (!paymentStatus.hasOwnProperty(houseId))
        paymentStatus[houseId] = true;

    let violationCount = reports.filter(r =>
        r.houseId === houseId && r.status === "Not Segregated"
    ).length;

    let fine = 0;
    let warningStatus = "-";

    if (status === "Not Segregated") {

        violationCount++;

        if (violationCount % 3 === 1)
            warningStatus = "Warning 1";

        else if (violationCount % 3 === 2)
            warningStatus = "Warning 2";

        else {
            fine = 100;
            warningStatus = "Fine Applied ₹100";
            paymentStatus[houseId] = false;
        }
    }

    const photoPath = req.file ? "/uploads/" + req.file.filename : null; // ✅ ADDED

    reports.push({
        houseId,
        wasteType,
        status,
        fine,
        warningStatus,
        photo: photoPath, // ✅ ADDED
        date: new Date()
    });

    res.send("<h2>Separation Updated Successfully</h2><a href='/collector.html'>Back</a>");
});

/* ================= UPDATE NEXT VISIT ================= */

app.post("/update-nextvisit", (req, res) => {

    const { houseId, nextVisit } = req.body;

    nextVisitData[houseId] = nextVisit;

    res.send("<h2>Next Visit Updated Successfully</h2><a href='/collector.html'>Back</a>");
});

/* ================= HOUSE DATA ================= */

app.get("/house-data/:id", (req, res) => {

    const id = req.params.id;

    const houseReports = reports.filter(r => r.houseId === id);

    const totalFine = houseReports.reduce((sum, r) => sum + r.fine, 0);

    res.json({
        reports: houseReports,
        totalFine,
        nextVisit: nextVisitData[id] || "Not Scheduled",
        paymentStatus: paymentStatus[id] ? "Paid" : "Unpaid"
    });
});

/* ================= PAY FINE ================= */

app.post("/pay-fine/:id", (req, res) => {

    const id = req.params.id;

    paymentStatus[id] = true;

    res.json({ message: "Payment Successful" });
});

/* ================= ADMIN ================= */

app.get("/admin-separation", (req, res) => {
    res.json(reports);
});

app.get("/admin-unpaid", (req, res) => {

    const unpaidList = Object.keys(paymentStatus)
        .filter(id => paymentStatus[id] === false)
        .map(id => ({
            houseId: id,
            status: "Unpaid"
        }));

    res.json(unpaidList);
});

app.get("/admin-paid", (req, res) => {

    const paidList = Object.keys(paymentStatus)
        .filter(id => paymentStatus[id] === true)
        .map(id => ({
            houseId: id,
            status: "Paid"
        }));

    res.json(paidList);
});

app.get("/admin-visits", (req, res) => {

    const visits = Object.keys(nextVisitData).map(id => ({
        houseId: id,
        nextVisit: nextVisitData[id]
    }));

    res.json(visits);
});

/* ================= COLLECTOR ================= */

app.get("/collector-visits", (req, res) => {
    const visits = Object.keys(nextVisitData).map(id => ({
        houseId: id,
        nextVisit: nextVisitData[id]
    }));
    res.json(visits);
});

app.get("/collector-history", (req, res) => {
    res.json(reports);
});

/* ================= START SERVER ================= */

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});