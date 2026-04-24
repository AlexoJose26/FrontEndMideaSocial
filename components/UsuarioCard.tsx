export function UsuarioCard({ usuario }: any) {
  return (
    <div className="bg-white p-4 rounded-xl border shadow">
      <p className="font-semibold">{usuario.nome}</p>
    </div>
  );
}
