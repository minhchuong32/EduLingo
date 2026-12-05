import { useState, useEffect, useRef, useCallback } from "react";
import io from "socket.io-client";
import { notificationService } from "../services/notification.service";
import axiosInstance, { getAccessToken, setAccessToken } from "../services/axiosInstance";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  (import.meta.env.VITE_API_URL
    ? import.meta.env.VITE_API_URL.replace(/\/api\/v1\/?$/, "")
    : "http://localhost:8080");

export const useNotifications = (isLoggedIn) => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const socketRef = useRef(null);

  const fetchInitialData = useCallback(async () => {
    try {
      const history = await notificationService.getNotifications();
      setNotifications(history);
      const countRes = await notificationService.getUnreadCount();
      setUnreadCount(countRes.count);
    } catch (error) {
      console.error("Failed to load notifications history:", error);
    }
  }, []);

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
      return;
    }

    let isCancelled = false;

    const initRealtime = async () => {
      await fetchInitialData();

      let token = getAccessToken();
      if (!token) {
        try {
          const refreshRes = await axiosInstance.post("/auth/refresh-token");
          token = refreshRes?.data?.accessToken || null;
          setAccessToken(token);
        } catch {
          return;
        }
      }

      if (isCancelled || !token) return;

      const socket = io(SOCKET_URL, {
        auth: { token },
        transports: ["websocket", "polling"],
      });

      socketRef.current = socket;

      socket.on("notification", (newNotif) => {
        setNotifications((prev) => [newNotif, ...prev]);
        setUnreadCount((prev) => prev + 1);
      });

      socket.on("connect_error", (error) => {
        console.error("WebSocket connection error:", error.message);
      });
    };

    initRealtime();

    return () => {
      isCancelled = true;
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [isLoggedIn, fetchInitialData]);

  return {
    notifications: isLoggedIn ? notifications : [],
    unreadCount: isLoggedIn ? unreadCount : 0,
    markAllRead,
    markRead,
    refresh: fetchInitialData,
  };
};
