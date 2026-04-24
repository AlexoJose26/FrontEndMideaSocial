"use client";

import { useState } from "react";
import { feedService } from "@/services/feed.service";

export function PostCard({ post }: any) {
  const [likes, setLikes] = useState(post.likes || 0);
  const [comentarios, setComentarios] = useState(post.comentarios || []);
  const [text, setText] = useState("");

  async function like() {
    await feedService.like(post.id);
    setLikes((l: number) => l + 1);
  }

  async function comentar() {
    if (!text) return;

    const novo = await feedService.comentar(post.id, text);
    setComentarios((prev: any) => [novo, ...prev]);
    setText("");
  }

  return (
    <div className="bg-white p-4 rounded-xl shadow space-y-3">

      {/* conteúdo */}
      <p className="text-gray-800">{post.texto}</p>

      {/* actions */}
      <div className="flex gap-4 items-center">
        <button
          onClick={like}
          className="text-red-500 font-bold"
        >
          ❤️ {likes}
        </button>
      </div>

      {/* comentários */}
      <div className="space-y-2">
        <input
          className="border w-full p-2"
          placeholder="Escreve um comentário..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />

        <button
          onClick={comentar}
          className="bg-blue-600 text-white px-3 py-1 rounded"
        >
          Comentar
        </button>

        {comentarios.map((c: any) => (
          <div key={c.id} className="text-sm border-t pt-2">
            💬 {c.texto}
          </div>
        ))}
      </div>

    </div>
  );
}
