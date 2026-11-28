
function notFound(req, res, next) {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.originalUrl} tidak ditemukan`
  });
}

function errorHandler(err, req, res, next) {
  console.error(err);

  const statusCode = err.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500
        ? 'Terjadi kesalahan pada server'
        : err.message
  });
}

module.exports = {
  notFound,
  errorHandler
};
