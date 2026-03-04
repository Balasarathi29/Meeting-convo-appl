"use client";
import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24 text-center">
      <h1 className="text-6xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-600 mb-8">
        Connect Seamlessly
      </h1>
      <p className="text-xl mb-12 max-w-2xl text-gray-300">
        High-quality video conferencing, real-time collaboration, and secure
        file sharing all in one place.
      </p>

      <div className="flex gap-6">
        <Link
          href="/login"
          className="px-8 py-3 bg-blue-600 rounded-lg font-semibold hover:bg-blue-700 transition"
        >
          Get Started
        </Link>
        <Link
          href="/register"
          className="px-8 py-3 border border-gray-600 rounded-lg font-semibold hover:bg-gray-800 transition"
        >
          Sign Up
        </Link>
      </div>
    </main>
  );
}
