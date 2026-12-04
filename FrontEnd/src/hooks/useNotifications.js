import { useState, useEffect, useRef } from "react";
import io from "socket.io-client";
import { notificationService } from "../services/notification.service";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:8081";

export const useNotifications = (isLoggedIn) => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const socketRef = useRef(null);

  const fetchInitialData = async () => {
    try {
      const history = await notificationService.getNotifications();
      setNotifications(history);
      const countRes = await notificationService.getUnreadCount();
      setUnreadCount(countRes.count);
    } catch (error) {
      console.error("Failed to load notifications history:", error);
    }
  };

  const markAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) =>
        prev.map((notif) => ({ ...notif, status: "READ" }))
      );
      setUnreadCount(0);
    } catch (error) {
      console.error("Failed to mark all as read:", error);
    }
  };

  const markRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((notif) =>
          notif._id === id ? { ...notif, status: "READ" } : notif
        )
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  useEffect(() => {
    if (!isLoggedIn) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    fetchInitialData();

    // Initialize socket connection with credentials (cookie propagation)
    const socket = io(BACKEND_URL, {
      withCredentials: true,
      transports: ["websocket", "polling"],
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("Connected to notifications WebSocket.");
    });

    socket.on("notification", (newNotif) => {
      console.log("New real-time notification:", newNotif);
      // Prepend to top of state list
      setNotifications((prev) => [newNotif, ...prev]);
      setUnreadCount((prev) => prev + 1);
    });

    socket.on("connect_error", (error) => {
      console.error("WebSocket connection error:", error);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isLoggedIn]);

  return {
    notifications,
    unreadCount,
    markAllRead,
    markRead,
    refresh: fetchInitialData,
  };
};
