export type TipoReacao =
  | "gosto"
  | "adoro"
  | "riso"
  | "tristeza"
  | "coragem";

export type ResultadoReacao = {
  success: boolean;
  action?:
    | "created"
    | "changed"
    | "removed";
  tipo: TipoReacao | null;
  reacao: TipoReacao | null;
  ativo: boolean;
  message?: string;
};

async function jsonSeguro(
  response: Response,
) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export const curtidasService = {
  async toggle(
    publicacaoId: string,
    tipo: TipoReacao = "gosto",
  ): Promise<ResultadoReacao> {
    const response =
      await fetch(
        "/api/curtidas",
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type":
              "application/json",
            Accept:
              "application/json",
          },
          cache: "no-store",
          body: JSON.stringify({
            publicacaoId,
            tipo,
          }),
        },
      );

    const data =
      await jsonSeguro(response);

    if (
      !response.ok ||
      !data?.success
    ) {
      throw new Error(
        data?.message ||
          `Não foi possível atualizar a reação. Código ${response.status}.`,
      );
    }

    return {
      success: true,
      action: data.action,
      tipo:
        data.tipo ??
        data.reacao ??
        null,
      reacao:
        data.reacao ??
        data.tipo ??
        null,
      ativo:
        Boolean(data.ativo),
      message: data.message,
    };
  },

  async listar(
    publicacaoId: string,
  ) {
    const response =
      await fetch(
        `/api/curtidas?publicacaoId=${encodeURIComponent(
          publicacaoId,
        )}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept:
              "application/json",
          },
        },
      );

    const data =
      await jsonSeguro(response);

    if (
      !response.ok ||
      !data?.success
    ) {
      throw new Error(
        data?.message ||
          "Não foi possível carregar as reações.",
      );
    }

    return data;
  },
};
