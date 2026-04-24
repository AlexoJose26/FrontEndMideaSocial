export interface Estante {
  id: number;
  usuario_id: string;
  livro_id: string;
  status: "Lido" | "Lendo" | "Quero ler";
  createdAt: string;
  usuario?: string;
  livro?: string;
}
