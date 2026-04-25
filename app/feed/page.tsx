"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { PostCard } from "@/components/PostCard";

export default function FeedClient({ initialFeed }: any) {
  const [posts, setPosts] = useState(initialFeed);
  const [loading, setLoading] = useState(false);

  // 🌐 REALTIME WS
  useEffect(() => {
    const ws = new WebSocket("ws://localhost:3000/ws");

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === "NEW_POST") {
        setPosts((prev: any) => [data.post, ...prev]);
      }

      if (data.type === "LIKE_UPDATE") {
        setPosts((prev: any) =>
          prev.map((p: any) =>
            p.id === data.postId ? { ...p, likes: data.likes } : p
          )
        );
      }
    };

    return () => ws.close();
  }, []);

  // 🔄 infinite scroll
  useEffect(() => {
    const handle = () => {
      if (
        window.innerHeight + window.scrollY >=
        document.body.offsetHeight - 400
      ) {
        loadMore();
      }
    };

    window.addEventListener("scroll", handle);
    return () => window.removeEventListener("scroll", handle);
  }, [posts]);

  async function loadMore() {
    if (loading) return;

    setLoading(true);

    const res = await fetch("/api/feed?offset=" + posts.length);
    const data = await res.json();

    setPosts((prev: any) => [...prev, ...data]);
    setLoading(false);
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">

      {/* ✍️ COMPOSER (Instagram style) */}
      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm p-4">

        <div className="flex gap-3 items-start">

          <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-500 to-pink-500" />

          <div className="flex-1">

            <textarea
              placeholder="Partilha o que estás a ler..."
              className="w-full resize-none bg-transparent outline-none text-sm text-gray-800 dark:text-gray-100"
              rows={2}
            />

            <div className="flex justify-between items-center mt-3">

              <span className="text-xs text-gray-400">
                Inspira outros leitores ✨
              </span>

              <button className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-medium hover:opacity-90 transition">
                Publicar
              </button>

            </div>

          </div>
        </div>
      </div>

      {/* 🧱 FEED */}
      <div className="space-y-5">
        {posts.map((post: any) => (
          <motion.div
            key={post.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            <PostCard post={post} />
          </motion.div>
        ))}
      </div>

      {/* LOADING */}
      {loading && (
        <div className="space-y-3">
          <div className="h-20 rounded-xl bg-gray-200 dark:bg-gray-800 animate-pulse" />
          <div className="h-20 rounded-xl bg-gray-200 dark:bg-gray-800 animate-pulse" />
        </div>
      )}

    </div>
  );
}
