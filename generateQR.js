const QRCode = require("qrcode");
const fs = require("fs");

// Houses
const houses = ["H001", "H002"];

houses.forEach((house) => {
    QRCode.toFile(`./${house}.png`, house, {
        color: {
            dark: "#000000",
            light: "#FFFFFF"
        }
    }, function (err) {
        if (err) throw err;
        console.log(`${house} QR Generated`);
    });
});