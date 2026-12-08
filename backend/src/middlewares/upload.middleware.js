const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDirectory = path.join(__dirname, '../../uploads');

if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;

    cb(null, filename);
  }
});

function fileFilter(req, file, cb) {
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf'
  ];

  if (!allowedTypes.includes(file.mimetype)) {
    return cb(new Error('Format file tidak didukung'));
  }

  cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024
  }
});

// ==========================================
// TAMBAHAN: guard agar .array / .fields / .single
// selalu menghasilkan middleware function
// (mencegah "argument handler must be a function")
// ==========================================
const noop = (req, res, next) => next();

if (typeof upload.array !== 'function') {
  upload.array = () => noop;
}
if (typeof upload.fields !== 'function') {
  upload.fields = () => noop;
}
if (typeof upload.single !== 'function') {
  upload.single = () => noop;
}

module.exports = upload;