"use client";

import Link from "next/link";
import {
  ChevronRight,
  Mail,
  UserRound,
} from "lucide-react";
import { useState } from "react";

import type { Usuario } from "@/services/usuarios";

interface UsuarioCardProps {
  usuario: Usuario;
  className?: string;
  [key: string]: any;
}

export default function UsuarioCard({
  usuario,
  className = "",
}: UsuarioCardProps) {
  const [erro, setErro] = useState(false);

  const iniciais = usuario.nome
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join("")
    .toUpperCase();

  return (
    <Link
      href={`/usuarios/${usuario.id}`}
      className={[
        "group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900",
        className,
      ].join(" ")}
    >
      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white">
        {usuario.fotoPerfil && !erro ? (
          <img
            src={usuario.fotoPerfil}
            alt={usuario.nome}
            className="h-full w-full object-cover"
            onError={() => setErro(true)}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm font-bold">
            {iniciais || <UserRound size={20} />}
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
          {usuario.nome}
        </h3>

        <div className="mt-1 flex items-center gap-1.5">
          <Mail
            size={12}
            className="text-slate-400"
          />

          <span className="truncate text-xs text-slate-400">
            {usuario.email}
          </span>
        </div>

        {usuario.bio && (
          <p className="mt-2 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
            {usuario.bio}
          </p>
        )}
      </div>

      <ChevronRight
        size={18}
        className="shrink-0 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-blue-500"
      />
    </Link>
  );
}
