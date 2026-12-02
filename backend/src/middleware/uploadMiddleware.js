const multer = require("multer");

// accept only supported image MIME types
const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

const upload = multer({
  // hold the file in memory until its contents are validated
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 2 * 1024 * 1024, // maximum 2 MB
    files: 1,
    fields: 10,
  },

  fileFilter: (req, file, callback) => {
    if (!allowedTypes.includes(file.mimetype)) {
      const error = new Error("Only JPEG, PNG, and WebP images are allowed");
      error.status = 400;
      return callback(error);
    }

    callback(null, true);
  },
});

// accept one image using the profile_picture field
module.exports = upload.single("profile_picture");
