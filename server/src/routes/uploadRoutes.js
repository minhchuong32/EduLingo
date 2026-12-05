const express = require("express");
const uploadCloud = require("../config/cloudinary.config");
const uploadMemory = require("../config/multerMemory.config");
const uploadController = require("../controllers/uploadController");
const { verifyToken } = require("../middlewares/authMiddleware");

const router = express.Router();

// Field name trong form-data: "image"
router.post(
  "/upload",
  verifyToken,
  uploadCloud.single("image"),
  uploadController.uploadImage
);

// Field name trong form-data: "file"
router.post(
  "/upload-document",
  verifyToken,
  uploadMemory.single("file"),
  uploadController.uploadDocument
);

module.exports = router;
