export function ReadingChart({ lidos, lendo, quero }: any) {
  const total = lidos + lendo + quero || 1;

  const percentLidos = (lidos / total) * 100;
  const percentLendo = (lendo / total) * 100;
  const percentQuero = (quero / total) * 100;

  return (
    <div className="bg-white p-4 rounded-xl shadow space-y-3">
      <h2 className="font-bold">📈 Progresso de leitura</h2>

      <div className="h-3 bg-gray-200 rounded">
        <div className="h-3 bg-green-500" style={{ width: `${percentLidos}%` }} />
      </div>
      <p className="text-sm">Lidos</p>

      <div className="h-3 bg-gray-200 rounded">
        <div className="h-3 bg-blue-500" style={{ width: `${percentLendo}%` }} />
      </div>
      <p className="text-sm">Lendo</p>

      <div className="h-3 bg-gray-200 rounded">
        <div className="h-3 bg-yellow-500" style={{ width: `${percentQuero}%` }} />
      </div>
      <p className="text-sm">Quero ler</p>
    </div>
  );
}
