// components/dashboard/DashboardStats.tsx
export function DashboardStats({ lidos, lendo, quero }: any) {
  return (
    <div className="grid grid-cols-3 gap-4">

      <div className="bg-white p-4 rounded-xl shadow">
        <p className="text-gray-500">📚 Lidos</p>
        <p className="text-2xl font-bold">{lidos}</p>
      </div>

      <div className="bg-white p-4 rounded-xl shadow">
        <p className="text-gray-500">📖 Lendo</p>
        <p className="text-2xl font-bold">{lendo}</p>
      </div>

      <div className="bg-white p-4 rounded-xl shadow">
        <p className="text-gray-500">🎯 Quero ler</p>
        <p className="text-2xl font-bold">{quero}</p>
      </div>

    </div>
  );
}
