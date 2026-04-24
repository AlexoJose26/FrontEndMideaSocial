"use client";

import { useEffect, useState } from "react";
import { usuariosService } from "@/services/usuarios.service";

export default function UsuariosPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [nome, setNome] = useState("");

  async function load() {
    const data = await usuariosService.listar();
    setUsers(Array.isArray(data) ? data : []);
  }

  useEffect(() => {
    load();
  }, []);

  async function criar() {
    await usuariosService.criar({ nome });
    setNome("");
    load();
  }

  async function remover(id: string) {
    await usuariosService.remover(id);
    load();
  }

  return (
    <div className="space-y-4">

      <h1 className="font-bold text-xl">👤 Usuários</h1>

      <div className="bg-white p-4 rounded shadow space-y-2">
        <input
          className="border p-2 w-full"
          placeholder="Nome"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
        />

        <button
          onClick={criar}
          className="bg-green-600 text-white px-4 py-2 rounded"
        >
          Criar
        </button>
      </div>

      <div className="grid gap-3">
        {users.map((u) => (
          <div key={u.id} className="bg-white p-4 shadow flex justify-between">
            <p>{u.nome}</p>

            <button
              onClick={() => remover(u.id)}
              className="text-red-500"
            >
              Delete
            </button>
          </div>
        ))}
      </div>

    </div>
  );
}
