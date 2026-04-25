const API_URL = "http://localhost:3000";

export async function loginRequest(nome: string, senha: string) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      nome,
      senha,
    }),
  });

  return await res.json();
}

export async function getMe() {
  const token = localStorage.getItem("token");

  const res = await fetch(`${API_URL}/auth/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return await res.json();
}

export async function logoutRequest() {
  const token = localStorage.getItem("token");

  const res = await fetch(`${API_URL}/auth/logout`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return await res.json();
}
