"use client";
import { useState, useEffect, useRef } from "react";
import { useSocket } from "../../context/SocketContext";
import { useAuth } from "../../context/AuthContext";
import { Send } from "lucide-react";

export default function ChatBox({ roomId }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const socket = useSocket();
  const { user } = useAuth();
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!socket || !roomId) return;

    // Ask server for the latest history each time the chat mounts
    socket.emit("request-history", roomId);

    socket.on("chat-history", (history) => {
      setMessages(Array.isArray(history) ? history : []);
    });

    socket.on("receive-message", (data) => {
      setMessages((prev) => {
        const exists = prev.some((m) => m.id === data.id);
        return exists ? prev : [...prev, data];
      });
    });

    return () => {
      socket.off("chat-history");
      socket.off("receive-message");
    };
  }, [socket, roomId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (newMessage.trim() === "") return;

    const messageData = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      roomId,
      sender: user.username,
      text: newMessage,
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    socket.emit("send-message", messageData);
    // Optimistic update but deduped on receive
    setMessages((prev) => [...prev, messageData]);
    setNewMessage("");
  };

  return (
    <div className="flex flex-col h-full bg-gray-800 rounded-xl overflow-hidden shadow-lg border border-gray-700">
      <div className="bg-gray-700 p-3 font-semibold">Chat</div>
      <div className="flex-1 p-4 overflow-y-auto space-y-4">
        {messages.map((msg, index) => (
          <div
            key={index}
            className={`flex flex-col ${msg.sender === user.username ? "items-end" : "items-start"}`}
          >
            <div
              className={`max-w-[80%] rounded-lg p-3 ${msg.sender === user.username ? "bg-blue-600" : "bg-gray-600"}`}
            >
              <p className="text-sm font-bold text-gray-300 mb-1">
                {msg.sender}
              </p>
              <p>{msg.text}</p>
            </div>
            <span className="text-xs text-gray-400 mt-1">{msg.time}</span>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      <form onSubmit={sendMessage} className="p-3 bg-gray-700 flex gap-2">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 bg-gray-600 rounded px-3 py-2 outline-none focus:ring-1 focus:ring-blue-500"
        />
        <button
          type="submit"
          className="bg-blue-600 p-2 rounded hover:bg-blue-700 transition"
        >
          <Send size={20} />
        </button>
      </form>
    </div>
  );
}
