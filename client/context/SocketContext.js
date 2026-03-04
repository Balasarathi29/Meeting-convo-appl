"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";

// Simple-peer polyfills
if (typeof window !== "undefined") {
  window.global = window;
  window.process = window.process || require("process");
  window.Buffer = window.Buffer || require("buffer").Buffer;
}

const SocketContext = createContext(null);

export const useSocket = () => {
  return useContext(SocketContext);
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    const newSocket = io("http://localhost:5001");
    setSocket(newSocket);

    return () => newSocket.close();
  }, []);

  return (
    <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>
  );
};
