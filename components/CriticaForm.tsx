"use client";

import { useState } from "react";
import { criticasService } from "@/services/criticas.service";

export function CriticaForm({ onCreated }: any) {
  const [texto, setTexto] = useState("");
  const [nota, setNota] = useState(5);
  const [loading, setLoading] = useState(false);

  async function criar() {
    if (!texto.trim()) return;

    setLoading(true);

    try {
      const nova = await criticasService.criar({
        usuario_id: "1",
        livro_id: "1",
        texto: texto.trim(),
        nota,
      });

      if (nova?.id) {
        onCreated({
          ...nova,
          usuario: nova.usuario ?? "Utilizador",
          livro: nova.livro ?? "Livro",
        });
      }

      setTexto("");
      setNota(5);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-4">

      <h2 className="font-semibold text-gray-800 dark:text-white">
        Nova Crítica
      </h2>

      <textarea
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        className="w-full h-28 p-3 rounded-xl bg-gray-50 dark:bg-gray-800 text-black dark:text-white"
        placeholder="Escreve a tua opinião..."
      />

      <div className="flex justify-between items-center">

        <input
          type="number"
          min={0}
          max={5}
          value={nota}
          onChange={(e) => setNota(Number(e.target.value))}
          className="w-16 border p-2 rounded bg-white dark:bg-gray-800"
        />

        <button
          onClick={criar}
          disabled={loading}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl"
        >
          {loading ? "A publicar..." : "Publicar"}
        </button>

      </div>

    </div>
  );
}
