const express = require("express");
const authRoutes = require("./authRoutes");
const uploadRoutes = require("./uploadRoutes");
const apiRoutes = require("./api");

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/", uploadRoutes);
router.use("/", apiRoutes);

module.exports = router;

