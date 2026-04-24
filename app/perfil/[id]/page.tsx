import { usuariosService } from "@/services/usuarios.service";
import { estantesService } from "@/services/estantes.service";

export default async function PerfilPage({ params }: any) {
  const user = await usuariosService.buscar(params.id);
  const estante = await estantesService.listar(params.id);

  const safe = Array.isArray(estante) ? estante : [];

  return (
    <div className="space-y-6">

      <div className="bg-white p-6 rounded-xl shadow">
        <h1 className="text-2xl font-bold">👤 {user.nome}</h1>
        <p className="text-gray-500">Perfil de leitura</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-green-100 p-4 rounded-xl">
          Lidos: {safe.filter((b:any)=>b.status==="Lido").length}
        </div>

        <div className="bg-blue-100 p-4 rounded-xl">
          Lendo: {safe.filter((b:any)=>b.status==="Lendo").length}
        </div>

        <div className="bg-yellow-100 p-4 rounded-xl">
          Quero ler: {safe.filter((b:any)=>b.status==="Quero Ler").length}
        </div>
      </div>

    </div>
  );
}
