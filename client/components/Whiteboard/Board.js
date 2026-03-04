"use client";
import { useEffect, useRef, useState } from "react";
import { useSocket } from "../../context/SocketContext";

const Board = ({ roomId }) => {
  const canvasRef = useRef(null);
  const socket = useSocket();
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState("#ffffff");
  const [ctx, setCtx] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    canvas.width = window.innerWidth * 0.8; // Adjust based on container
    canvas.height = window.innerHeight * 0.7;
    const context = canvas.getContext("2d");
    context.lineCap = "round";
    context.strokeStyle = color;
    context.lineWidth = 3;
    setCtx(context);

    const handleResize = () => {
      // Handle resize logic if needed (clears canvas though)
    };
    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (!ctx) return;
    ctx.strokeStyle = color;
  }, [color, ctx]);

  useEffect(() => {
    if (!socket || !roomId || !ctx) return;

    // Request board history when the board mounts/when socket+ctx ready
    socket.emit("request-board", roomId);

    socket.on("draw", ({ x, y, type, color: strokeColor }) => {
      if (!ctx) return;
      const originalColor = ctx.strokeStyle;
      ctx.strokeStyle = strokeColor;

      if (type === "begin") {
        ctx.beginPath();
        ctx.moveTo(x, y);
      } else if (type === "move") {
        ctx.lineTo(x, y);
        ctx.stroke();
      }

      ctx.strokeStyle = originalColor; // Revert
    });

    socket.on("clear-board", () => {
      if (ctx && canvasRef.current) {
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
    });

    socket.on("board-history", (history) => {
      if (!ctx || !canvasRef.current) return;
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      const ops = Array.isArray(history) ? history : [];
      ops.forEach(({ x, y, type, color: strokeColor }) => {
        const originalColor = ctx.strokeStyle;
        ctx.strokeStyle = strokeColor || "#ffffff";
        if (type === "begin") {
          ctx.beginPath();
          ctx.moveTo(x, y);
        } else if (type === "move") {
          ctx.lineTo(x, y);
          ctx.stroke();
        }
        ctx.strokeStyle = originalColor;
      });
    });

    return () => {
      socket.off("draw");
      socket.off("clear-board");
      socket.off("board-history");
    };
  }, [socket, ctx, roomId]);

  const startDrawing = ({ nativeEvent }) => {
    const { offsetX, offsetY } = nativeEvent;
    ctx.beginPath();
    ctx.moveTo(offsetX, offsetY);
    setIsDrawing(true);
    socket.emit("draw", {
      roomId,
      x: offsetX,
      y: offsetY,
      type: "begin",
      color,
    });
  };

  const draw = ({ nativeEvent }) => {
    if (!isDrawing) return;
    const { offsetX, offsetY } = nativeEvent;
    ctx.lineTo(offsetX, offsetY);
    ctx.stroke();
    socket.emit("draw", {
      roomId,
      x: offsetX,
      y: offsetY,
      type: "move",
      color,
    });
  };

  const stopDrawing = () => {
    ctx.closePath();
    setIsDrawing(false);
  };

  const clearBoard = () => {
    if (ctx && canvasRef.current) {
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      socket.emit("clear-board", roomId);
    }
  };

  return (
    <div className="flex flex-col items-center bg-gray-800 p-4 rounded-xl">
      <div className="flex gap-4 mb-4">
        <input
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="w-10 h-10 rounded cursor-pointer border-none"
        />
        <button
          onClick={clearBoard}
          className="px-4 py-2 bg-red-600 rounded hover:bg-red-700"
        >
          Clear
        </button>
      </div>
      <canvas
        ref={canvasRef}
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
        className="bg-gray-900 border border-gray-700 rounded shadow-inner cursor-crosshair touch-none"
      />
    </div>
  );
};

export default Board;
