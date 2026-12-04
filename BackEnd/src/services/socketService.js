const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");

let io = null;

const parseCookies = (cookieHeader) => {
  const cookies = {};
  if (!cookieHeader) return cookies;
  cookieHeader.split(";").forEach((cookie) => {
    const parts = cookie.split("=");
    cookies[parts[0].trim()] = parts[1] ? decodeURIComponent(parts[1].trim()) : "";
  });
  return cookies;
};

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL ? [process.env.FRONTEND_URL] : "*",
      credentials: true,
    },
  });

  // Socket authentication middleware
  io.use((socket, next) => {
    try {
      let token = socket.handshake.auth?.token;

      if (!token) {
        const cookies = parseCookies(socket.handshake.headers.cookie);
        token = cookies.jwt;
      }

      if (!token) {
        return next(new Error("Authentication error: No token provided."));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded;
      next();
    } catch (err) {
      return next(new Error("Authentication error: Invalid token."));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.user.id;
    const roomName = `user:${userId}`;

    // Join private user room
    socket.join(roomName);
    console.log(`User ${userId} (Socket ${socket.id}) connected and joined room ${roomName}`);

    socket.on("disconnect", () => {
      console.log(`User ${userId} disconnected from socket ${socket.id}`);
    });
  });

  return io;
};

const sendNotificationToUser = (userId, notification) => {
  if (!io) {
    console.error("Socket.io is not initialized!");
    return;
  }
  const roomName = `user:${userId}`;
  io.to(roomName).emit("notification", notification);
  console.log(`Emitted notification ${notification._id} to room ${roomName}`);
};

module.exports = {
  initSocket,
  sendNotificationToUser,
};
