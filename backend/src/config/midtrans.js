require('dotenv').config();

module.exports = {
  isProduction: process.env.MIDTRANS_IS_PRODUCTION === 'true',
  serverKey: process.env.MIDTRANS_SERVER_KEY || 'SB-Mid-server-dFExFyTNsKEilZTbkCLEGq5z',
  clientKey: process.env.MIDTRANS_CLIENT_KEY || 'SB-Mid-client-d8fau-HVlS~3~d3-4wxXBRQ8'
};
