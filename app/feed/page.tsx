"use client";

import { useEffect, useState } from "react";
import { feedService } from "@/services/feed.service";
import { PostCard } from "@/components/PostCard";

export default function FeedPage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [texto, setTexto] = useState("");

  async function load() {
    const data = await feedService.listar();
    setPosts(Array.isArray(data) ? data : []);
  }

  useEffect(() => {
    load();
  }, []);

  async function criar() {
    const novo = await feedService.criar({ texto });
    setPosts((p) => [novo, ...p]);
    setTexto("");
  }

  return (
    <div className="space-y-6">

      <h1 className="text-xl font-bold">🔥 Feed</h1>

      {/* criar post */}
      <div className="bg-white p-4 rounded shadow">
        <textarea
          className="border w-full p-2"
          placeholder="O que estás a ler?"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />

        <button
          onClick={criar}
          className="bg-blue-600 text-white px-4 py-2 rounded mt-2"
        >
          Postar
        </button>
      </div>

      {/* posts */}
      <div className="grid gap-4">
        {posts.map((p) => (
          <PostCard key={p.id} post={p} />
        ))}
      </div>

    </div>
  );
}
