"use client";

import React, { createContext, useContext, useEffect, useState, useRef } from "react";
import io, { Socket } from "socket.io-client";
import { useAuth } from "./AuthContext";

const API_URL = "http://localhost:3000";

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  sendMessage: (conversationId: string, receiverId: string, content?: string, imageUrl?: string) => void;
  markRead: (conversationId: string, otherUserId: string) => void;
  emitTyping: (conversationId: string, receiverId: string) => void;
  emitStopTyping: (conversationId: string, receiverId: string) => void;
  unreadChatCount: number;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [unreadChatCount, setUnreadChatCount] = useState<number>(0);

  useEffect(() => {
    if (!user || !user.id) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setIsConnected(false);
      }
      return;
    }

    const socket = io(`${API_URL}/chat`, {
      transports: ["websocket"],
      reconnection: true,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setIsConnected(true);
      socket.emit("joinChat", { userId: user.id });
    });

    socket.on("disconnect", () => {
      setIsConnected(false);
    });

    socket.on("unreadCount", ({ count }: { count: number }) => {
      setUnreadChatCount(count);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [user]);

  const sendMessage = (conversationId: string, receiverId: string, content?: string, imageUrl?: string) => {
    if (!socketRef.current || !user) return;
    socketRef.current.emit("sendMessage", {
      conversationId,
      senderId: user.id,
      receiverId,
      content,
      imageUrl,
    });
  };

  const markRead = (conversationId: string, otherUserId: string) => {
    if (!socketRef.current || !user) return;
    socketRef.current.emit("markRead", {
      conversationId,
      userId: user.id,
      otherUserId,
    });
  };

  const emitTyping = (conversationId: string, receiverId: string) => {
    if (!socketRef.current || !user) return;
    socketRef.current.emit("typing", {
      conversationId,
      senderId: user.id,
      receiverId,
    });
  };

  const emitStopTyping = (conversationId: string, receiverId: string) => {
    if (!socketRef.current || !user) return;
    socketRef.current.emit("stopTyping", {
      conversationId,
      senderId: user.id,
      receiverId,
    });
  };

  return (
    <SocketContext.Provider
      value={{
        socket: socketRef.current,
        isConnected,
        sendMessage,
        markRead,
        emitTyping,
        emitStopTyping,
        unreadChatCount,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error("useSocket must be used within a SocketProvider");
  }
  return context;
};
