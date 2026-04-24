import { usuariosService } from "@/services/usuarios.service";
import { estantesService } from "@/services/estantes.service";

export default async function PerfilUsuario({
  params,
}: {
  params: { id: string };
}) {
  const usuario = await usuariosService.buscar(params.id);
  const estante = await estantesService.listar(params.id);

  const lidos = estante.filter((e: any) => e.status === "Lido");
  const lendo = estante.filter((e: any) => e.status === "Lendo");
  const quero = estante.filter((e: any) => e.status === "Quero ler");

  return (
    <div className="space-y-8">

      {/* HEADER PERFIL */}
      <div className="bg-white p-6 rounded-xl shadow">
        <h1 className="text-2xl font-bold">{usuario.nome}</h1>
        <p className="text-gray-500">Perfil de leitor</p>
      </div>

      {/* STATS */}
      <div className="grid md:grid-cols-3 gap-4">
        <Stat label="📖 Lidos" value={lidos.length} />
        <Stat label="📚 Lendo" value={lendo.length} />
        <Stat label="⭐ Quero ler" value={quero.length} />
      </div>

    </div>
  );
}

function Stat({ label, value }: any) {
  return (
    <div className="bg-white p-4 rounded-xl shadow text-center">
      <p className="text-gray-500">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );
}
