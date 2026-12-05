const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");
const hashPassword = require("../utils/hashPassword");
const logger = require("../utils/logger");

const seedAdmin = async () => {
  const username = process.env.ADMIN_USERNAME;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!username || !email || !password) {
    logger.error(
      "Missing required environment variables: ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD"
    );
    process.exit(1);
  }

  await connectDB();

  const existing = await User.findOne({ $or: [{ email }, { username }] });
  if (existing) {
    logger.info(`Admin user already exists (${existing.email}). Skipping.`);
    await mongoose.connection.close();
    process.exit(0);
  }

  const hashedPassword = await hashPassword(password);
  await User.create({
    username,
    email,
    password: hashedPassword,
    role: "admin",
    isVerified: true,
    profile: {
      fullName: "System Administrator",
      bio: "Admin",
    },
  });

  logger.info(`Admin user created successfully: ${email}`);
  await mongoose.connection.close();
  process.exit(0);
};

seedAdmin().catch((err) => {
  logger.error("Failed to seed admin:", err);
  process.exit(1);
});

