"use client";
import React, { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSocket } from "../../../context/SocketContext";
import { useAuth } from "../../../context/AuthContext";
import VideoPlayer from "../../../components/VideoGrid/VideoPlayer";
import Board from "../../../components/Whiteboard/Board";
import ChatBox from "../../../components/Chat/ChatBox";
// simple-peer must be imported dynamically or handled to avoid SSR issues
// For this example, we assume it's handled or use a wrapper.
// In a real Next.js app, rely on useEffect to load it.

import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Monitor,
  PhoneOff,
  PenTool,
  LayoutGrid,
  MessageSquare,
  Upload,
} from "lucide-react";
import axios from "axios";

const MeetingRoom = () => {
  const { meetingId } = useParams();
  const router = useRouter();
  const socket = useSocket();
  const { user } = useAuth();

  const [stream, setStream] = useState(null);
  const [peers, setPeers] = useState([]); // Array of peer objects { peerId, stream }
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [showWhiteboard, setShowWhiteboard] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [files, setFiles] = useState([]);
  const [meetingActive, setMeetingActive] = useState(false);
  const [isHost, setIsHost] = useState(false);

  const userVideo = useRef();
  const peersRef = useRef([]); // To keep track of peer instances
  const streamRef = useRef(null); // Keep latest local stream for toggles/cleanup
  const fileInputRef = useRef(null);

  // Check meeting status before wiring media/sockets
  useEffect(() => {
    if (!meetingId) return;

    const hostFlag =
      typeof window !== "undefined" &&
      localStorage.getItem(`host-${meetingId}`) === "true";
    setIsHost(Boolean(hostFlag));

    axios
      .get(`http://localhost:5001/api/meetings/${meetingId}/status`)
      .then(() => setMeetingActive(true))
      .catch((error) => {
        const status = error?.response?.status;
        if (status === 404) {
          alert("Meeting not found. Check the link or create a new one.");
        } else if (status === 410) {
          alert("Meeting has ended. Ask the host to start a new one.");
        } else {
          alert("Unable to join meeting right now.");
        }
        router.push("/dashboard");
      });
  }, [meetingId, router]);

  useEffect(() => {
    if (!meetingActive) return;

    // Dynamic import of simple-peer to avoid SSR issues
    import("simple-peer").then((SimplePeer) => {
      // placeholder for bundle preloading
    });

    navigator.mediaDevices
      .getUserMedia({ video: true, audio: true })
      .then((currentStream) => {
        streamRef.current = currentStream;
        setStream(currentStream);
        setIsMicOn(currentStream.getAudioTracks()[0]?.enabled ?? false);
        setIsCameraOn(currentStream.getVideoTracks()[0]?.enabled ?? false);

        if (userVideo.current) {
          userVideo.current.srcObject = currentStream;
        }

        if (socket) {
          // Initial logic for joining, now updated to handle socketId
          socket.emit("join-room", meetingId, user?._id || "guest");

          socket.on("user-connected", ({ userId, socketId }) => {
            import("simple-peer").then(({ default: SimplePeer }) => {
              const peer = new SimplePeer({
                initiator: true,
                trickle: false,
                stream: currentStream,
              });

              peer.on("signal", (signal) => {
                socket.emit("offer", {
                  target: socketId,
                  signal,
                  callerId: socket.id,
                });
              });

              peer.on("error", (err) => {
                console.error("Peer error:", err);
              });

              peer.on("stream", (userStream) => {
                setPeers((prev) => {
                  const exists = prev.find((p) => p.peerId === socketId);
                  if (exists) return prev;
                  return [...prev, { peerId: socketId, stream: userStream }];
                });
              });

              peersRef.current.push({
                peerId: socketId,
                peer,
              });
            });
          });

          socket.on("user-disconnected", ({ socketId }) => {
            const peerObj = peersRef.current.find((p) => p.peerId === socketId);
            if (peerObj) {
              peerObj.peer.destroy();
            }
            peersRef.current = peersRef.current.filter(
              (p) => p.peerId !== socketId,
            );
            setPeers((users) => users.filter((p) => p.peerId !== socketId));
          });

          socket.on("offer", async (payload) => {
            const { default: SimplePeer } = await import("simple-peer");
            const peer = new SimplePeer({
              initiator: false,
              trickle: false,
              stream: currentStream,
            });

            peer.on("signal", (signal) => {
              socket.emit("answer", {
                target: payload.callerId,
                signal,
                callerId: socket.id,
              }); // Using current socket id
            });

            peer.on("stream", (userStream) => {
              setPeers((prev) => {
                const exists = prev.find((p) => p.peerId === payload.callerId);
                if (exists) return prev;
                return [
                  ...prev,
                  { peerId: payload.callerId, stream: userStream },
                ];
              });
            });

            peer.signal(payload.signal);
            peersRef.current.push({
              peerId: payload.callerId,
              peer,
            });
          });

          socket.on("answer", (payload) => {
            const item = peersRef.current.find(
              (p) => p.peerId === payload.callerId,
            );
            if (item) {
              item.peer.signal(payload.signal);
            }
          });

          socket.on("ice-candidate", (payload) => {
            const item = peersRef.current.find(
              (p) => p.peerId === payload.callerId,
            );
            if (item) {
              item.peer.signal(payload.candidate);
            }
          });

          socket.on("file-uploaded", (file) => {
            setFiles((prev) => [...prev, file]);
            alert(`New file shared: ${file.filename}`);
          });
        }
      })
      .catch((err) => {
        console.error("Could not access camera/mic", err);
        alert("Camera/mic permission blocked or unavailable. Enable it and refresh.");
      });

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      peersRef.current.forEach(({ peer }) => peer.destroy());
      peersRef.current = [];
      setPeers([]);

      if (socket) {
        socket.off("user-connected");
        socket.off("user-disconnected");
        socket.off("offer");
        socket.off("answer");
        socket.off("ice-candidate");
        socket.off("file-uploaded");
      }
    };
  }, [meetingActive, meetingId, socket, user]);

  // Placeholder functions for WebRTC logic
  const handleReceiveOffer = (data) => {
    console.log("Received Offer", data);
  };
  const handleReceiveAnswer = (data) => {
    console.log("Received Answer", data);
  };
  const handleNewICECandidate = (data) => {
    console.log("Received ICE", data);
  };

  const toggleMic = () => {
    const audioTrack = streamRef.current?.getAudioTracks()[0];
    if (!audioTrack) return;
    const next = !isMicOn;
    audioTrack.enabled = next;
    setIsMicOn(next);
  };

  const toggleCamera = () => {
    const videoTrack = streamRef.current?.getVideoTracks()[0];
    if (!videoTrack) return;
    const next = !isCameraOn;
    videoTrack.enabled = next;
    setIsCameraOn(next);
  };

  const toggleScreenShare = () => {
    if (!isScreenSharing) {
      navigator.mediaDevices
        .getDisplayMedia({ cursor: true })
        .then((screenStream) => {
          const screenTrack = screenStream.getVideoTracks()[0];

          // Replace video track in current stream
          // In a real app, we'd replace track in all peer connections
          if (userVideo.current) {
            userVideo.current.srcObject = screenStream;
          }

          screenTrack.onended = () => {
            stopScreenShare();
          };

          setIsScreenSharing(true);
        });
    } else {
      stopScreenShare();
    }
  };

  const stopScreenShare = () => {
    // Revert to camera
    setIsScreenSharing(false);
    if (streamRef.current && userVideo.current) {
      userVideo.current.srcObject = streamRef.current;
    }
  };

  const leaveMeeting = () => {
    const finish = () => {
      peersRef.current.forEach(({ peer }) => peer.destroy());
      peersRef.current = [];

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setStream(null);
      }

      if (typeof window !== "undefined") {
        localStorage.removeItem(`host-${meetingId}`);
      }

      router.push("/dashboard");
    };

    if (isHost) {
      axios
        .post(
          `http://localhost:5001/api/meetings/${meetingId}/close`,
          {},
          {
            headers: { Authorization: `Bearer ${user?.token}` },
          },
        )
        .finally(finish);
    } else {
      finish();
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("meetingId", meetingId);

    try {
      const token = user?.token; // Assuming token is attached to user object
      // Actually token is likely in localStorage or AuthContext should provide it.
      // For now, let's assume valid auth header in axios defaults or handled.
      // Better to let axios interceptor handle it, but for simplicity:
      const config = {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${user?.token}`,
        },
      };

      const res = await axios.post(
        "http://localhost:5001/api/files/upload",
        formData,
        config,
      );

      socket.emit("file-uploaded", { roomId: meetingId, file: res.data });
      alert("File uploaded successfully");
    } catch (err) {
      console.error(err);
      alert("File upload failed");
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-900 text-white">
      {/* Header */}
      <div className="flex justify-between items-center p-4 bg-gray-800 shadow-md">
        <h1 className="text-xl font-bold">
          Meeting ID: <span className="text-blue-400">{meetingId}</span>
        </h1>
        <div className="flex gap-2">
          <button
            onClick={() => setShowWhiteboard(!showWhiteboard)}
            className={`p-2 rounded-lg ${showWhiteboard ? "bg-blue-600" : "bg-gray-700 hover:bg-gray-600"}`}
          >
            <PenTool size={20} />
          </button>
          <button
            onClick={() => setShowChat(!showChat)}
            className={`p-2 rounded-lg ${showChat ? "bg-blue-600" : "bg-gray-700 hover:bg-gray-600"}`}
          >
            <MessageSquare size={20} />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Video Grid */}
        <div
          className={`flex-1 p-4 overflow-y-auto grid gap-4 ${showWhiteboard || showChat ? "hidden md:grid w-1/3" : "w-full"} grid-cols-1 md:grid-cols-2 lg:grid-cols-3`}
        >
          {/* My Video */}
          <div className="relative rounded-xl overflow-hidden bg-gray-800 aspect-video shadow-lg border-2 border-blue-500">
            <video
              ref={userVideo}
              muted
              autoPlay
              playsInline
              className="w-full h-full object-cover transform scale-x-[-1]"
            />
            <div className="absolute bottom-2 left-2 bg-black/50 px-2 py-1 rounded text-sm font-medium">
              You
            </div>
          </div>

          {/* Peer Videos */}
          {peers.map((peer) => (
            <VideoPlayer
              key={peer.peerId}
              stream={peer.stream}
              username={peer.peerId}
            />
          ))}
        </div>

        {/* Whiteboard / Chat Area */}
        {(showWhiteboard || showChat) && (
          <div className="w-full md:w-2/3 border-l border-gray-700 bg-gray-800 p-4 flex flex-col">
            {showWhiteboard && <Board roomId={meetingId} />}
            {showChat && (
              <div className="flex-1 mt-4">
                <ChatBox roomId={meetingId} />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Controls Bar */}
      <div className="p-4 bg-gray-800 flex justify-center gap-6 items-center shadow-lg rounded-t-xl mx-4 mb-2">
        <button
          onClick={toggleMic}
          className={`p-4 rounded-full ${isMicOn ? "bg-gray-700 hover:bg-gray-600" : "bg-red-500 hover:bg-red-600"} transition`}
        >
          {isMicOn ? <Mic /> : <MicOff />}
        </button>
        <button
          onClick={toggleCamera}
          className={`p-4 rounded-full ${isCameraOn ? "bg-gray-700 hover:bg-gray-600" : "bg-red-500 hover:bg-red-600"} transition`}
        >
          {isCameraOn ? <Video /> : <VideoOff />}
        </button>
        <button
          onClick={toggleScreenShare}
          className={`p-4 rounded-full ${isScreenSharing ? "bg-green-500 text-white" : "bg-gray-700 hover:bg-gray-600"} transition`}
        >
          <Monitor />
        </button>

        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          onChange={handleFileUpload}
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="p-4 rounded-full bg-gray-700 hover:bg-gray-600 transition"
        >
          <Upload />
        </button>

        <button
          onClick={leaveMeeting}
          className="p-4 rounded-full bg-red-600 hover:bg-red-700 transition px-8 flex items-center gap-2 font-bold"
        >
          <PhoneOff /> Leave
        </button>
      </div>
    </div>
  );
};

export default MeetingRoom;
