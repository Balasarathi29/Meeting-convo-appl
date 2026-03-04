"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";
import { Video, Plus, LogOut } from "lucide-react";

export default function Dashboard() {
  const [meetingId, setMeetingId] = useState("");
  const router = useRouter();
  const { user, logout, loading } = useAuth();

  if (loading)
    return <div className="text-white text-center mt-20">Loading...</div>;
  if (!user) {
    router.push("/login");
    return null;
  }

  const createMeeting = async () => {
    try {
      const res = await axios.post(
        "http://localhost:5001/api/meetings",
        {},
        {
          headers: { Authorization: `Bearer ${user.token}` },
        },
      );

      const id = res.data.meetingId;
      // Mark host locally so we can end the meeting on leave
      if (typeof window !== "undefined") {
        localStorage.setItem(`host-${id}`, "true");
      }

      router.push(`/meeting/${id}`);
    } catch (err) {
      console.error("Create meeting failed", err);
      alert(
        err?.response?.data?.message || "Could not create meeting. Try again.",
      );
    }
  };

  const joinMeeting = (e) => {
    e.preventDefault();
    const id = meetingId.trim();
    if (!id) return;

    axios
      .get(`http://localhost:5001/api/meetings/${id}/status`)
      .then(() => {
        router.push(`/meeting/${id}`);
      })
      .catch((error) => {
        const msg = error?.response?.data?.message;
        if (error?.response?.status === 404) {
          alert("Meeting not found. Check the code.");
        } else if (error?.response?.status === 410) {
          alert("Meeting has ended. Ask the host to start a new one.");
        } else {
          alert(msg || "Unable to join meeting right now.");
        }
      });
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <nav className="flex justify-between items-center mb-12">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Video className="text-blue-500" /> CommSite
        </h1>
        <div className="flex items-center gap-4">
          <span>Welcome, {user.username}</span>
          <button
            onClick={logout}
            className="p-2 hover:bg-gray-800 rounded-full transition"
          >
            <LogOut size={20} />
          </button>
        </div>
      </nav>

      <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        {/* Create Meeting */}
        <div
          onClick={createMeeting}
          className="bg-blue-600 p-8 rounded-2xl cursor-pointer hover:bg-blue-700 transition transform hover:-translate-y-1 shadow-lg flex flex-col items-center justify-center gap-4 h-64"
        >
          <div className="p-4 bg-white/20 rounded-full">
            <Plus size={40} />
          </div>
          <h2 className="text-2xl font-bold">New Meeting</h2>
          <p className="text-blue-100">Create a new room instantly</p>
        </div>

        {/* Join Meeting */}
        <div className="bg-gray-800 p-8 rounded-2xl shadow-lg flex flex-col justify-center h-64">
          <h2 className="text-2xl font-bold mb-4">Join Meeting</h2>
          <form onSubmit={joinMeeting} className="flex gap-2">
            <input
              type="text"
              placeholder="Enter Room ID"
              value={meetingId}
              onChange={(e) => setMeetingId(e.target.value)}
              className="flex-1 p-3 bg-gray-700 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              className="px-6 py-3 bg-green-600 hover:bg-green-700 rounded-lg font-bold transition"
            >
              Join
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
