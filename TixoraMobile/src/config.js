
export const SERVER_URL = "https://pester-outflank-swooned.ngrok-free.dev";

export const API_BASE = `${SERVER_URL}/api`;

export const MIDTRANS_PRODUCTION = false;

export const SNAP_BASE = MIDTRANS_PRODUCTION
  ? "https://app.midtrans.com/snap/v2/vtweb"
  : "https://app.sandbox.midtrans.com/snap/v2/vtweb";
