// utils/generateQrCode.js

const QRCode = require("qrcode");

/**
 * Generate a QR code as a base64 image string (or save as buffer if needed)
 * @param {string} text - Text/data to encode (e.g., ticket ID, user ID, etc.)
 * @returns {Promise<string>} - Base64 image string (data:image/png;base64,...)
 */
const generateQRCode = async (text) => {
  try {
    const qrDataUrl = await QRCode.toDataURL(text, {
      errorCorrectionLevel: "H",
      type: "image/png",
      width: 300,
      margin: 1,
      color: {
        dark: "#000000",
        light: "#FFFFFF"
      }
    });

    return qrDataUrl;
  } catch (error) {
    console.error("QR Code Generation Error:", error);
    throw new Error("Failed to generate QR code");
  }
};

module.exports = generateQRCode;
