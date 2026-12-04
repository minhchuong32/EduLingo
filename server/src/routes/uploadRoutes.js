const express = require("express");
const router = express.Router();
const uploadCloud = require("../config/cloudinary.config");
const uploadMemory = require("../config/multerMemory.config");
const uploadController = require("../controllers/uploadController");
const { verifyToken } = require("../middleware/authMiddleware");

const initUploadRoutes = (app) => {
  // Route upload ảnh (yêu cầu đăng nhập)
  // Field name trong form-data phải là "image"
  router.post(
    "/upload",
    verifyToken,
    uploadCloud.single("image"),
    uploadController.uploadImage
  );

  // Route upload document
  router.post(
    "/upload-document",
    verifyToken,
    uploadMemory.single("file"),
    uploadController.uploadDocument
  );

  return app.use("/v1", router);
};

module.exports = initUploadRoutes;
