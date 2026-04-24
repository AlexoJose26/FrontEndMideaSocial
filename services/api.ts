const BASE_URL = "http://localhost:3000";

async function request(path: string, options?: RequestInit) {
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });

    const text = await res.text();

    // tenta JSON
    try {
      return JSON.parse(text);
    } catch {
      console.warn("Resposta não JSON:", text);
      return null;
    }
  } catch (err) {
    console.error("Erro de rede:", err);
    return null;
  }
}

export const apiGet = (p: string) => request(p);
export const apiPost = (p: string, d: any) =>
  request(p, { method: "POST", body: JSON.stringify(d) });

export const apiPut = (p: string, d: any) =>
  request(p, { method: "PUT", body: JSON.stringify(d) });

export const apiDelete = (p: string) =>
  request(p, { method: "DELETE" });
