module.exports = (io) => {
  // In-memory chat history per room (non-persistent, capped to avoid growth)
  const roomMessages = new Map();
  // In-memory board stroke history per room (non-persistent, capped)
  const roomBoard = new Map();

  io.on("connection", (socket) => {
    console.log(`User connected: ${socket.id}`);

    socket.on("join-room", (roomId, userId) => {
      console.log(`User ${userId} joined room ${roomId}`);
      socket.join(roomId);

      // Send existing chat history to the newly joined socket
      const history = roomMessages.get(roomId) || [];
      if (history.length) {
        socket.emit("chat-history", history);
      }

      // Send existing board strokes to the newly joined socket
      const board = roomBoard.get(roomId) || [];
      if (board.length) {
        socket.emit("board-history", board);
      }

      // Provide user socket ID for signaling
      socket.to(roomId).emit("user-connected", { userId, socketId: socket.id });

      socket.on("disconnect", () => {
        console.log(`User ${userId} disconnected from room ${roomId}`);
        socket
          .to(roomId)
          .emit("user-disconnected", { userId, socketId: socket.id });
      });
    });

    // WebRTC Signaling
    socket.on("offer", (payload) => {
      io.to(payload.target).emit("offer", payload);
    });

    socket.on("answer", (payload) => {
      io.to(payload.target).emit("answer", payload);
    });

    socket.on("ice-candidate", (payload) => {
      io.to(payload.target).emit("ice-candidate", payload);
    });

    // Whiteboard Events
    socket.on("draw", (data) => {
      const { roomId, ...drawData } = data;
      if (!roomId) return;

      const strokes = roomBoard.get(roomId) || [];
      strokes.push(drawData);
      if (strokes.length > 3000) {
        strokes.splice(0, strokes.length - 3000);
      }
      roomBoard.set(roomId, strokes);

      socket.to(roomId).emit("draw", drawData);
    });

    socket.on("clear-board", (roomId) => {
      roomBoard.set(roomId, []);
      socket.to(roomId).emit("clear-board");
    });

    // File Sharing Events
    socket.on("file-uploaded", (data) => {
      const { roomId, file } = data;
      socket.to(roomId).emit("file-uploaded", file);
    });

    // Chat Events
    socket.on("send-message", (data) => {
      const { roomId } = data;
      if (!roomId) return;

      const list = roomMessages.get(roomId) || [];
      list.push(data);
      // Cap history to the latest 200 messages to avoid unbounded memory
      if (list.length > 200) {
        list.splice(0, list.length - 200);
      }
      roomMessages.set(roomId, list);

      io.to(roomId).emit("receive-message", data);
    });

    socket.on("request-history", (roomId) => {
      if (!roomId) return;
      const history = roomMessages.get(roomId) || [];
      socket.emit("chat-history", history);
    });

    socket.on("request-board", (roomId) => {
      if (!roomId) return;
      const board = roomBoard.get(roomId) || [];
      socket.emit("board-history", board);
    });
  });
};
