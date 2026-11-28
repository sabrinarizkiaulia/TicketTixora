const QRCode = require('qrcode');
const crypto = require('crypto');

/**
 * Buat QR Token acak yang aman dan sulit ditebak
 */
function generateQRToken() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Buat kode tiket unik dengan format TIX-XXXXXXXXXXXX
 */
function generateTicketCode() {
  return `TIX-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
}

/**
 * Generate QR Code dalam bentuk Data URL (Base64 Image)
 * @param {string} text Text atau token yang dimasukkan ke QR code
 */
async function generateQRCodeDataURL(text) {
  try {
    return await QRCode.toDataURL(text, {
      errorCorrectionLevel: 'H',
      margin: 2,
      width: 300,
      color: {
        dark: '#1e1b4b',
        light: '#ffffff'
      }
    });
  } catch (error) {
    console.error('Failed to generate QR Code Data URL:', error);
    return null;
  }
}

/**
 * Generate QR Code dalam bentuk SVG string
 * @param {string} text Text atau token yang dimasukkan ke QR code
 */
async function generateQRCodeSVG(text) {
  try {
    return await QRCode.toString(text, {
      type: 'svg',
      errorCorrectionLevel: 'H',
      margin: 1,
      width: 250
    });
  } catch (error) {
    console.error('Failed to generate QR Code SVG:', error);
    return null;
  }
}

module.exports = {
  generateQRToken,
  generateTicketCode,
  generateQRCodeDataURL,
  generateQRCodeSVG
};
