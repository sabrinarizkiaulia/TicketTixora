
require("dotenv").config();

const midtransClient = require("midtrans-client");
const crypto = require("crypto");

// ==========================================
// MIDTRANS CONFIGURATION
// ==========================================

const isProduction =
  process.env.MIDTRANS_IS_PRODUCTION === "true";

const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
const clientKey = process.env.MIDTRANS_CLIENT_KEY?.trim();

if (!serverKey || !clientKey) {
  throw new Error(
    "MIDTRANS_SERVER_KEY atau MIDTRANS_CLIENT_KEY belum diatur di .env"
  );
}

if (
  isProduction &&
  (!serverKey.startsWith("Mid-server-") ||
    !clientKey.startsWith("Mid-client-"))
) {
  throw new Error("Key Midtrans Production tidak sesuai");
}

if (
  !isProduction &&
  (!serverKey.startsWith("SB-Mid-server-") ||
    !clientKey.startsWith("SB-Mid-client-"))
) {
  throw new Error("Key Midtrans Sandbox tidak sesuai");
}

console.log("====================================");
console.log("MIDTRANS CONFIGURATION");
console.log("====================================");
console.log("Environment:", isProduction ? "PRODUCTION" : "SANDBOX");
console.log("Server Key Loaded:", Boolean(serverKey));
console.log("Client Key Loaded:", Boolean(clientKey));
console.log("====================================");

// ==========================================
// MIDTRANS CLIENT
// ==========================================

const snap = new midtransClient.Snap({
  isProduction,
  serverKey,
  clientKey,
});

const coreApi = new midtransClient.CoreApi({
  isProduction,
  serverKey,
  clientKey,
});

// ==========================================
// PAYMENT METHOD MAPPING
// ==========================================

const PAYMENT_METHODS = {
  bank_transfer: [
    "bank_transfer",
  ],

  qris: [
    "other_qris",
  ],

  ewallet: [
    "gopay",
    "ovo",
    "dana",
    "shopeepay",
  ],

  credit_card: [
    "credit_card",
  ],
};

function getEnabledPayments(method) {
  const normalizedMethod = String(method || "")
    .trim()
    .toLowerCase();

  const enabledPayments = PAYMENT_METHODS[normalizedMethod];

  if (!enabledPayments) {
    throw new Error(
      `Metode pembayaran "${normalizedMethod}" tidak didukung`
    );
  }

  return [...enabledPayments];
}

// ==========================================
// CREATE SNAP TRANSACTION
// ==========================================

async function createSnapTransaction({
  order_id,
  gross_amount,
  customer_details,
  item_details,
  finish_url,
  payment_method,
}) {
  if (!order_id) {
    throw new Error("Order ID wajib diisi");
  }

  const amount = Number(gross_amount);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Nominal pembayaran tidak valid");
  }

  const enabledPayments = getEnabledPayments(payment_method);

  const parameter = {
    transaction_details: {
      order_id: String(order_id),
      gross_amount: Math.round(amount),
    },

    enabled_payments: enabledPayments,

    credit_card: {
      secure: true,
    },
  };

  // ======================================
  // CUSTOMER DETAILS
  // ======================================

  if (customer_details) {
    parameter.customer_details = {
      first_name: String(
        customer_details.first_name || "Pelanggan"
      ),

      ...(customer_details.email && {
        email: customer_details.email,
      }),

      ...(customer_details.phone && {
        phone: customer_details.phone,
      }),
    };
  }

  // ======================================
  // ITEM DETAILS
  // ======================================

  if (Array.isArray(item_details) && item_details.length > 0) {
    parameter.item_details = item_details.map((item, index) => {
      const price = Number(item.price);
      const quantity = Number(item.quantity);

      if (
        !Number.isFinite(price) ||
        price <= 0 ||
        !Number.isInteger(quantity) ||
        quantity < 1
      ) {
        throw new Error(
          `Detail item pembayaran ke-${index + 1} tidak valid`
        );
      }

      return {
        id: String(item.id || `item-${index + 1}`),
        price: Math.round(price),
        quantity,
        name: String(
          item.name || "Tiket Konser"
        ).slice(0, 50),
      };
    });
  }

  // ======================================
  // CALLBACK
  // ======================================

  if (finish_url) {
    parameter.callbacks = {
      finish: finish_url,
    };
  }

  // ======================================
  // REQUEST MIDTRANS
  // ======================================

  console.log("====================================");
  console.log("CREATE MIDTRANS TRANSACTION");
  console.log("====================================");
  console.log("Order ID:", order_id);
  console.log("Amount:", amount);
  console.log("Payment Method:", payment_method);
  console.log("Enabled Payments:", enabledPayments);
  console.log("====================================");

  const transaction = await snap.createTransaction(parameter);

  if (!transaction.token || !transaction.redirect_url) {
    throw new Error(
      "Midtrans tidak mengembalikan Snap Token yang valid"
    );
  }

  return {
    token: transaction.token,
    redirect_url: transaction.redirect_url,
  };
}

// ==========================================
// GET TRANSACTION STATUS
// ==========================================

async function getTransactionStatus(orderId) {
  if (!orderId) {
    throw new Error(
      "Order ID wajib diisi untuk pengecekan status"
    );
  }

  return await coreApi.transaction.status(String(orderId));
}

// ==========================================
// VERIFY MIDTRANS SIGNATURE
// ==========================================

function verifySignatureKey(
  orderId,
  statusCode,
  grossAmount,
  signatureKey
) {
  if (
    !orderId ||
    !statusCode ||
    grossAmount === undefined ||
    grossAmount === null ||
    typeof signatureKey !== "string" ||
    !/^[a-f0-9]{128}$/i.test(signatureKey)
  ) {
    return false;
  }

  const expectedSignature = crypto
    .createHash("sha512")
    .update(
      `${orderId}${statusCode}${grossAmount}${serverKey}`,
      "utf8"
    )
    .digest("hex");

  const receivedBuffer = Buffer.from(signatureKey, "hex");
  const expectedBuffer = Buffer.from(expectedSignature, "hex");

  if (receivedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(
    receivedBuffer,
    expectedBuffer
  );
}

// ==========================================
// EXPORT
// ==========================================

module.exports = {
  createSnapTransaction,
  getTransactionStatus,
  verifySignatureKey,
  getEnabledPayments,
};
