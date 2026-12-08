
const PLATFORM_FEE_RATE = 10;

async function recordOrderRevenue(connection, orderId) {
  const [orders] = await connection.query(
    `SELECT
        o.id,
        o.concert_id,
        o.total_amount,
        c.eo_id
     FROM ticket_orders o
     INNER JOIN concerts c ON c.id = o.concert_id
     WHERE o.id = ?
       AND o.status = 'PAID'
     FOR UPDATE`,
    [orderId]
  );

  if (!orders.length) return null;

  const order = orders[0];

  if (!order.eo_id) {
    console.warn(`EO tidak ditemukan untuk pesanan ${orderId}`);
    return null;
  }

  const grossAmount = Number(order.total_amount);

  if (!Number.isFinite(grossAmount) || grossAmount <= 0) {
    throw new Error('Nominal pendapatan tidak valid');
  }

  // Admin mendapatkan 10%
  const platformFeeAmount = Number(
    (grossAmount * PLATFORM_FEE_RATE / 100).toFixed(2)
  );

  // EO mendapatkan 90%
  const eoNetAmount = Number(
    (grossAmount - platformFeeAmount).toFixed(2)
  );

  await connection.query(
    `INSERT INTO order_revenues (
      order_id,
      concert_id,
      eo_id,
      gross_amount,
      platform_fee_rate,
      platform_fee_amount,
      eo_net_amount
    )
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      order_id = order_revenues.order_id`,
    [
      order.id,
      order.concert_id,
      order.eo_id,
      grossAmount,
      PLATFORM_FEE_RATE,
      platformFeeAmount,
      eoNetAmount
    ]
  );

  return {
    order_id: order.id,
    gross_amount: grossAmount,
    platform_fee_rate: PLATFORM_FEE_RATE,
    platform_fee_amount: platformFeeAmount,
    eo_net_amount: eoNetAmount
  };
}

module.exports = { recordOrderRevenue };
