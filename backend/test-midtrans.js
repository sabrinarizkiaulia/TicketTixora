
require("dotenv").config();

async function testMidtransDirect() {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;

  if (!serverKey) {
    console.log("Server Key tidak ditemukan.");
    return;
  }

  const auth = Buffer
    .from(`${serverKey}:`)
    .toString("base64");

  try {
    const response = await fetch(
      "https://app.sandbox.midtrans.com/snap/v1/transactions",
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Basic ${auth}`,
        },
        body: JSON.stringify({
          transaction_details: {
            order_id: `TTX-DIRECT-${Date.now()}`,
            gross_amount: 10000,
          },
        }),
      }
    );

    const result = await response.json();

    console.log("HTTP STATUS:", response.status);
    console.log("HASIL MIDTRANS:", result);

  } catch (error) {
    console.log("KONEKSI GAGAL:", error.message);
  }
}

testMidtransDirect();
