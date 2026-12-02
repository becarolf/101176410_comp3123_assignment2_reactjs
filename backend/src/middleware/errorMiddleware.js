const logger = require("../utils/logger");
const multer = require("multer");

const errorMiddleware = (err, req, res, next) => {
  // log the error without exposing passwords or tokens
  logger.error("Application error", {
    method: req.method,
    path: req.path,
    errorType: err.name,
  });

  // handle invalid JSON
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      message: "Invalid JSON format",
    });
  }

  // handle duplicate username or email
  if (err.code === 11000) {
    return res.status(409).json({
      message: "Username or email already exists",
    });
  }

  // handle upload limits and unexpected file fields
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        message: "Profile picture cannot exceed 2 MB",
      });
    }

    return res.status(400).json({
      message:
        "Invalid upload. Send one picture using the profile_picture field",
    });
  }

  // handle unsupported or invalid image files
  if (err.status === 400) {
    return res.status(400).json({
      message: err.message,
    });
  }

  // handle unexpected errors
  return res.status(500).json({
    message: "Internal server error",
  });
};


module.exports = errorMiddleware;
