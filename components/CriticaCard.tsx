"use client";

import { useState } from "react";
import { criticasService } from "@/services/criticas.service";

export function CriticaCard({ critica, onUpdate, onDelete }: any) {
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState(critica.texto ?? "");
  const [nota, setNota] = useState(critica.nota ?? 0);
  const [loading, setLoading] = useState(false);

  async function salvar() {
    if (!texto.trim()) return;

    setLoading(true);

    try {
      await criticasService.atualizar(critica.id, {
        texto: texto.trim(),
        nota,
      });

      onUpdate(critica.id, {
        texto,
        nota,
      });

      setEditando(false);
    } finally {
      setLoading(false);
    }
  }

  async function remover() {
    setLoading(true);

    try {
      await criticasService.remover(critica.id);
      onDelete(critica.id);
    } finally {
      setLoading(false);
    }
  }

  return (
    <tr className="border-t border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 transition">

      {/* USER */}
      <td className="p-3 text-gray-800 dark:text-gray-200">
        {critica.usuario ?? "Utilizador"}
      </td>

      {/* BOOK */}
      <td className="p-3 text-gray-700 dark:text-gray-300">
        {critica.livro ?? "Livro"}
      </td>

      {/* TEXT */}
      <td className="p-3">
        {editando ? (
          <input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            className="w-full border p-2 rounded bg-white dark:bg-gray-800 text-black dark:text-white"
          />
        ) : (
          <span className="text-gray-800 dark:text-gray-200">
            {critica.texto}
          </span>
        )}
      </td>

      {/* NOTE */}
      <td className="p-3">
        {editando ? (
          <input
            type="number"
            min={0}
            max={5}
            value={nota}
            onChange={(e) => setNota(Number(e.target.value))}
            className="w-16 border p-2 rounded bg-white dark:bg-gray-800"
          />
        ) : (
          <span className="text-yellow-500">
            {"⭐".repeat(critica.nota ?? 0)}
          </span>
        )}
      </td>

      {/* ACTIONS */}
      <td className="p-3 flex gap-2">

        {editando ? (
          <>
            <button
              onClick={salvar}
              disabled={loading}
              className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded"
            >
              Salvar
            </button>

            <button
              onClick={() => setEditando(false)}
              className="bg-gray-400 hover:bg-gray-500 text-white px-3 py-1 rounded"
            >
              Cancelar
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => setEditando(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded"
            >
              Editar
            </button>

            <button
              onClick={remover}
              disabled={loading}
              className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded"
            >
              Apagar
            </button>
          </>
        )}

      </td>

    </tr>
  );
}
