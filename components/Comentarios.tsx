"use client";

import { useState } from "react";

export function Comentarios({ comentarios = [] }: any) {
  const [list, setList] = useState(comentarios);
  const [text, setText] = useState("");

  function addComment() {
    const novo = {
      id: Date.now(),
      texto: text,
    };

    setList([novo, ...list]);
    setText("");
  }

  return (
    <div className="mt-4">

      <div className="flex gap-2">
        <input
          className="border p-2 flex-1 rounded"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Escreve um comentário..."
        />

        <button
          onClick={addComment}
          className="bg-blue-600 text-white px-4 rounded"
        >
          Enviar
        </button>
      </div>

      <div className="mt-3 space-y-2">
        {list.map((c: any) => (
          <div
            key={c.id}
            className="bg-gray-100 p-2 rounded"
          >
            {c.texto}
          </div>
        ))}
      </div>

    </div>
  );
}
