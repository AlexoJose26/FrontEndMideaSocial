"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useRouter,
  useSearchParams,
} from "next/navigation";

import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronRight,
  ExternalLink,
  Library,
  Loader2,
  Search,
  X,
} from "lucide-react";

import {
  AnimatePresence,
  motion,
} from "framer-motion";

import {
  getMe,
  type UsuarioAPI,
} from "@/lib/api";

type FonteLivro =
  | "google"
  | "local"
  | "openlibrary";

type Livro = {
  id: string;

  titulo: string;

  autor: string;

  capa: string;

  descricao?: string;

  paginas?: number | null;

  publicadoEm?: string;

  categoria?: string;

  editora?: string;

  isbn?: string;

  googleId?: string;

  pdfUrl?: string | null;

  pdfNome?: string | null;

  fonte: FonteLivro;

  localId?: string | null;

  adicionado?: boolean;

  statusEstante?:
  | "quero_ler"
  | "lendo"
  | "lido"
  | null;
};

type LivroLocal = {
  id?: string;

  titulo?: string | null;

  autor?: string | null;

  capa?: string | null;

  descricao?: string | null;

  paginas?: number | null;

  publicadoEm?: string | null;

  categoria?: string | null;

  editora?: string | null;

  isbn?: string | null;

  googleId?: string | null;

  pdfUrl?: string | null;

  pdfNome?: string | null;

  createdAt?: string;

  updatedAt?: string;
};

type EstanteItem = {
  id?: string;

  livroId?: string;

  status?:
  | "quero_ler"
  | "lendo"
  | "lido"
  | string;

  progresso?: number | null;

  livro?: LivroLocal | null;
};

type ConteudoLivroResponse = {
  success?: boolean;

  disponivel?: boolean;

  tipo?:
  | "texto"
  | "pdf"
  | "epub"
  | "externo"
  | null;

  titulo?: string | null;

  autor?: string | null;

  conteudo?: string | null;

  pdfUrl?: string | null;

  pdfNome?: string | null;

  url?: string | null;

  readerUrl?: string | null;

  mensagem?: string | null;

  message?: string | null;
};

type GoogleVolume = {
  id?: string;

  volumeInfo?: {
    title?: string;

    authors?: string[];

    description?: string;

    imageLinks?: {
      thumbnail?: string;

      smallThumbnail?: string;
    };

    pageCount?: number;

    publishedDate?: string;

    publisher?: string;

    categories?: string[];

    industryIdentifiers?: Array<{
      type?: string;

      identifier?: string;
    }>;
  };
};

const GOOGLE_BOOKS_URL =
  "https://www.googleapis.com/books/v1/volumes";

const OPEN_LIBRARY_URL =
  "https://openlibrary.org/search.json";

function normalizarTexto(
  value: unknown,
) {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function obterArrayResposta(
  value: unknown,
): unknown[] {
  if (Array.isArray(value)) {
    return value;
  }

  if (
    value &&
    typeof value === "object"
  ) {
    const root =
      value as Record<
        string,
        unknown
      >;

    if (Array.isArray(root.data)) {
      return root.data;
    }

    if (
      root.data &&
      typeof root.data === "object"
    ) {
      const data =
        root.data as Record<
          string,
          unknown
        >;

      if (Array.isArray(data.items)) {
        return data.items;
      }

      if (Array.isArray(data.livros)) {
        return data.livros;
      }
    }

    if (Array.isArray(root.items)) {
      return root.items;
    }

    if (Array.isArray(root.livros)) {
      return root.livros;
    }
  }

  return [];
}

function normalizarLivroLocal(
  value: unknown,
): LivroLocal | null {
  if (
    !value ||
    typeof value !== "object"
  ) {
    return null;
  }

  const item =
    value as Record<
      string,
      unknown
    >;

  const id =
    typeof item.id === "string"
      ? item.id
      : undefined;

  if (!id) {
    return null;
  }

  return {
    id,

    titulo:
      typeof item.titulo ===
      "string"
        ? item.titulo
        : null,

    autor:
      typeof item.autor ===
      "string"
        ? item.autor
        : null,

    capa:
      typeof item.capa ===
      "string"
        ? item.capa
        : null,

    descricao:
      typeof item.descricao ===
      "string"
        ? item.descricao
        : null,

    paginas:
      Number.isFinite(
        Number(item.paginas),
      )
        ? Number(item.paginas)
        : null,

    publicadoEm:
      typeof item.publicadoEm ===
      "string"
        ? item.publicadoEm
        : typeof item.publicado_em ===
          "string"
          ? item.publicado_em
          : null,

    categoria:
      typeof item.categoria ===
      "string"
        ? item.categoria
        : null,

    editora:
      typeof item.editora ===
      "string"
        ? item.editora
        : null,

    isbn:
      typeof item.isbn ===
      "string"
        ? item.isbn
        : null,

    googleId:
      typeof item.googleId ===
      "string"
        ? item.googleId
        : typeof item.google_id ===
          "string"
          ? item.google_id
          : null,

    pdfUrl:
      typeof item.pdfUrl ===
      "string"
        ? item.pdfUrl
        : typeof item.pdf_url ===
          "string"
          ? item.pdf_url
          : null,

    pdfNome:
      typeof item.pdfNome ===
      "string"
        ? item.pdfNome
        : typeof item.pdf_nome ===
          "string"
          ? item.pdf_nome
          : null,

    createdAt:
      typeof item.createdAt ===
      "string"
        ? item.createdAt
        : undefined,

    updatedAt:
      typeof item.updatedAt ===
      "string"
        ? item.updatedAt
        : undefined,
  };
}

function livroLocalParaLivro(
  value: LivroLocal,
): Livro {
  return {
    id:
      value.id ||
      `local-${Date.now()}`,

    titulo:
      value.titulo ||
      "Livro sem título",

    autor:
      value.autor ||
      "Autor desconhecido",

    capa:
      value.capa ||
      "",

    descricao:
      value.descricao ||
      "",

    paginas:
      value.paginas ??
      null,

    publicadoEm:
      value.publicadoEm ||
      "",

    categoria:
      value.categoria ||
      "",

    editora:
      value.editora ||
      "",

    isbn:
      value.isbn ||
      "",

    googleId:
      value.googleId ||
      null,

    pdfUrl:
      value.pdfUrl ||
      null,

    pdfNome:
      value.pdfNome ||
      null,

    fonte: "local",

    localId:
      value.id ||
      null,
  };
}

function normalizarLivroGoogle(
  volume: GoogleVolume,
): Livro | null {
  const info =
    volume.volumeInfo;

  if (!volume.id || !info) {
    return null;
  }

  const titulo =
    info.title?.trim();

  if (!titulo) {
    return null;
  }

  const imagem =
    info.imageLinks?.thumbnail ||
    info.imageLinks?.smallThumbnail ||
    "";

  const capa =
    imagem
      .replace(
        "http://",
        "https://",
      );

  const isbn =
    info.industryIdentifiers?.find(
      (item) =>
        item.type ===
        "ISBN_13",
    )?.identifier ||
    info.industryIdentifiers?.find(
      (item) =>
        item.type ===
        "ISBN_10",
    )?.identifier ||
    "";

  return {
    id: `google-${volume.id}`,

    titulo,

    autor:
      info.authors?.join(
        ", ",
      ) ||
      "Autor desconhecido",

    capa,

    descricao:
      info.description ||
      "",

    paginas:
      info.pageCount ??
      null,

    publicadoEm:
      info.publishedDate ||
      "",

    categoria:
      info.categories?.[0] ||
      "",

    editora:
      info.publisher ||
      "",

    isbn,

    googleId:
      volume.id,

    pdfUrl: null,

    pdfNome: null,

    fonte: "google",

    localId: null,
  };
}

function normalizarLivroOpenLibrary(
  value: Record<
    string,
    unknown
  >,
): Livro | null {
  const key =
    typeof value.key ===
    "string"
      ? value.key
      : "";

  const titulo =
    typeof value.title ===
    "string"
      ? value.title
      : "";

  if (!titulo) {
    return null;
  }

  const autores =
    Array.isArray(
      value.author_name,
    )
      ? value.author_name
          .filter(
            (item) =>
              typeof item ===
              "string",
          )
          .slice(0, 3)
          .join(", ")
      : "";

  const coverId =
    Number(value.cover_i);

  const capa =
    Number.isFinite(
      coverId,
    ) &&
    coverId > 0
      ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg`
      : "";

  const isbnArray =
    Array.isArray(
      value.isbn,
    )
      ? value.isbn
      : [];

  return {
    id:
      key ||
      `openlibrary-${titulo}`,

    titulo,

    autor:
      autores ||
      "Autor desconhecido",

    capa,

    descricao: "",

    paginas:
      Number.isFinite(
        Number(
          value.number_of_pages_median,
        ),
      )
        ? Number(
            value.number_of_pages_median,
          )
        : null,

    publicadoEm:
      typeof value.first_publish_year ===
      "number"
        ? String(
            value.first_publish_year,
          )
        : "",

    categoria:
      Array.isArray(
        value.subject,
      )
        ? String(
            value.subject[0] ||
              "",
          )
        : "",

    editora:
      Array.isArray(
        value.publisher,
      )
        ? String(
            value.publisher[0] ||
              "",
          )
        : "",

    isbn:
      typeof isbnArray[0] ===
      "string"
        ? isbnArray[0]
        : "",

    googleId: null,

    pdfUrl: null,

    pdfNome: null,

    fonte: "openlibrary",

    localId: null,
  };
}

function combinarResultadoComLocal(
  livro: Livro,
  locais: LivroLocal[],
): Livro {
  const titulo =
    normalizarTexto(
      livro.titulo,
    );

  const autor =
    normalizarTexto(
      livro.autor,
    );

  const local =
    locais.find(
      (item) => {
        const mesmoGoogle =
          livro.googleId &&
          item.googleId &&
          livro.googleId ===
            item.googleId;

        if (mesmoGoogle) {
          return true;
        }

        const mesmoTitulo =
          normalizarTexto(
            item.titulo,
          ) === titulo;

        const mesmoAutor =
          normalizarTexto(
            item.autor,
          ) === autor;

        return (
          mesmoTitulo &&
          mesmoAutor
        );
      },
    );

  if (!local) {
    return livro;
  }

  return {
    ...livro,

    id:
      local.id ||
      livro.id,

    localId:
      local.id ||
      null,

    titulo:
      local.titulo ||
      livro.titulo,

    autor:
      local.autor ||
      livro.autor,

    capa:
      local.capa ||
      livro.capa,

    descricao:
      local.descricao ||
      livro.descricao,

    paginas:
      local.paginas ??
      livro.paginas,

    publicadoEm:
      local.publicadoEm ||
      livro.publicadoEm,

    categoria:
      local.categoria ||
      livro.categoria,

    editora:
      local.editora ||
      livro.editora,

    isbn:
      local.isbn ||
      livro.isbn,

    googleId:
      local.googleId ||
      livro.googleId,

    pdfUrl:
      local.pdfUrl ||
      null,

    pdfNome:
      local.pdfNome ||
      null,
  };
}

function obterPdfDoItem(
  item: Livro,
): string | null {
  return (
    item.pdfUrl ||
    null
  );
}

function getEstanteMatch(
  livro: Livro,
  estantes: EstanteItem[],
) {
  const titulo =
    normalizarTexto(
      livro.titulo,
    );

  const autor =
    normalizarTexto(
      livro.autor,
    );

  return estantes.find(
    (item) => {
      const local =
        item.livro;

      const mesmoId =
        Boolean(
          livro.localId &&
          item.livroId &&
          livro.localId ===
            item.livroId,
        );

      if (mesmoId) {
        return true;
      }

      const mesmoLivroId =
        Boolean(
          livro.id &&
          item.livroId &&
          livro.id ===
            item.livroId,
        );

      if (mesmoLivroId) {
        return true;
      }

      if (!local) {
        return false;
      }

      const mesmoTitulo =
        normalizarTexto(
          local.titulo,
        ) === titulo;

      const mesmoAutor =
        normalizarTexto(
          local.autor,
        ) === autor;

      return (
        mesmoTitulo &&
        mesmoAutor
      );
    },
  );
}

function obterPdfDaEstante(
  item?: EstanteItem,
) {
  if (!item) {
    return null;
  }

  const livro =
    item.livro;

  if (
    livro?.pdfUrl
  ) {
    return livro.pdfUrl;
  }

  return null;
}

function obterNomeAutor(
  livro: Livro,
) {
  return (
    livro.autor ||
    "Autor desconhecido"
  );
}

function obterDescricao(
  livro: Livro,
) {
  const descricao =
    livro.descricao?.trim();

  if (!descricao) {
    return "Este livro ainda não possui uma descrição disponível.";
  }

  return descricao;
}

export default function LivrosPage() {
  const router =
    useRouter();

  const searchParams =
    useSearchParams();

  const [
    usuario,
    setUsuario,
  ] =
    useState<UsuarioAPI | null>(
      null,
    );

  const [
    busca,
    setBusca,
  ] = useState("");

  const [
    buscaRealizada,
    setBuscaRealizada,
  ] = useState("");

  const [
    livros,
    setLivros,
  ] = useState<Livro[]>([]);

  const [
    estantes,
    setEstantes,
  ] = useState<EstanteItem[]>([]);

  const [
    carregando,
    setCarregando,
  ] = useState(false);

  const [
    carregandoUsuario,
    setCarregandoUsuario,
  ] = useState(true);

  const [
    erro,
    setErro,
  ] = useState("");

  const [
    adicionandoId,
    setAdicionandoId,
  ] = useState<
    string | null
  >(null);

  const [
    detalhes,
    setDetalhes,
  ] = useState<Livro | null>(
    null,
  );

  const [
    pdfAberto,
    setPdfAberto,
  ] = useState<{
    livro: Livro;
    url: string;
  } | null>(null);

  const [
    carregandoPdfId,
    setCarregandoPdfId,
  ] = useState<
    string | null
  >(null);

  const [
    erroPdf,
    setErroPdf,
  ] = useState("");

  const [
    termoInicialAplicado,
    setTermoInicialAplicado,
  ] = useState(false);

  const carregarUsuario =
    useCallback(
      async () => {
        try {
          setCarregandoUsuario(
            true,
          );

          const resultado =
            await getMe();

          if (
            resultado?.success &&
            resultado.user
          ) {
            setUsuario(
              resultado.user,
            );
          } else {
            setUsuario(null);
          }
        } catch (error) {
          console.error(
            "Erro ao carregar utilizador:",
            error,
          );

          setUsuario(null);
        } finally {
          setCarregandoUsuario(
            false,
          );
        }
      },
      [],
    );

  useEffect(() => {
    void carregarUsuario();
  }, [
    carregarUsuario,
  ]);

  useEffect(() => {
    if (
      termoInicialAplicado
    ) {
      return;
    }

    const termo =
      searchParams.get(
        "search",
      );

    if (
      termo &&
      termo.trim()
    ) {
      const valor =
        termo.trim();

      setBusca(valor);

      setBuscaRealizada(
        valor,
      );
    }

    setTermoInicialAplicado(
      true,
    );
  }, [
    searchParams,
    termoInicialAplicado,
  ]);

  const carregarEstante =
    useCallback(
      async () => {
        try {
          const response =
            await fetch(
              "/api/estantes",
              {
                method: "GET",
                credentials:
                  "include",
                cache: "no-store",
              },
            );

          if (
            !response.ok
          ) {
            return;
          }

          const data =
            await response
              .json()
              .catch(
                () => null,
              );

          const lista =
            obterArrayResposta(
              data,
            )
              .map(
                (item) => {
                  if (
                    !item ||
                    typeof item !==
                      "object"
                  ) {
                    return null;
                  }

                  const record =
                    item as Record<
                      string,
                      unknown
                    >;

                  const livro =
                    normalizarLivroLocal(
                      record.livro,
                    );

                  return {
                    id:
                      typeof record.id ===
                      "string"
                        ? record.id
                        : undefined,

                    livroId:
                      typeof record.livroId ===
                      "string"
                        ? record.livroId
                        : typeof record.livro_id ===
                          "string"
                          ? record.livro_id
                          : undefined,

                    status:
                      typeof record.status ===
                      "string"
                        ? record.status
                        : undefined,

                    progresso:
                      Number.isFinite(
                        Number(
                          record.progresso,
                        ),
                      )
                        ? Number(
                            record.progresso,
                          )
                        : 0,

                    livro,
                  } satisfies EstanteItem;
                },
              )
              .filter(
                (
                  item,
                ): item is EstanteItem =>
                  Boolean(item),
              );

          setEstantes(
            lista,
          );
        } catch (error) {
          console.error(
            "Erro ao carregar estante:",
            error,
          );
        }
      },
      [],
    );

  useEffect(() => {
    void carregarEstante();
  }, [
    carregarEstante,
  ]);

  useEffect(() => {
    if (
      !buscaRealizada.trim()
    ) {
      setLivros([]);
      return;
    }

    let cancelado = false;

    async function pesquisar() {
      try {
        setCarregando(
          true,
        );

        setErro("");

        const termo =
          buscaRealizada.trim();

        const resultadoGoogle =
          await fetch(
            `${GOOGLE_BOOKS_URL}?q=${encodeURIComponent(
              termo,
            )}&maxResults=20&printType=books`,
            {
              cache: "no-store",
            },
          );

        let googleLivros: Livro[] =
          [];

        if (
          resultadoGoogle.ok
        ) {
          const googleData =
            (await resultadoGoogle
              .json()
              .catch(
                () => null,
              )) as {
              items?: GoogleVolume[];
            } | null;

          googleLivros =
            Array.isArray(
              googleData?.items,
            )
              ? googleData.items
                  .map(
                    normalizarLivroGoogle,
                  )
                  .filter(
                    (
                      item,
                    ): item is Livro =>
                      Boolean(item),
                  )
              : [];
        }

        let locais: LivroLocal[] =
          [];

        try {
          const respostaLocal =
            await fetch(
              `/api/livros?search=${encodeURIComponent(
                termo,
              )}&limit=50`,
              {
                method: "GET",
                credentials:
                  "include",
                cache: "no-store",
              },
            );

          if (
            respostaLocal.ok
          ) {
            const dadosLocal =
              await respostaLocal
                .json()
                .catch(
                  () => null,
                );

            locais =
              obterArrayResposta(
                dadosLocal,
              )
                .map(
                  normalizarLivroLocal,
                )
                .filter(
                  (
                    item,
                  ): item is LivroLocal =>
                    Boolean(item),
                );
          }
        } catch (localError) {
          console.warn(
            "Não foi possível pesquisar livros locais:",
            localError,
          );
        }

        if (
          cancelado
        ) {
          return;
        }

        let resultados =
          googleLivros.map(
            (livro) =>
              combinarResultadoComLocal(
                livro,
                locais,
              ),
          );

        if (
          resultados.length ===
          0
        ) {
          try {
            const openLibraryResponse =
              await fetch(
                `${OPEN_LIBRARY_URL}?q=${encodeURIComponent(
                  termo,
                )}&limit=20`,
                {
                  cache:
                    "no-store",
                },
              );

            if (
              openLibraryResponse.ok
            ) {
              const openData =
                await openLibraryResponse
                  .json()
                  .catch(
                    () => null,
                  );

              const docs =
                Array.isArray(
                  openData?.docs,
                )
                  ? openData.docs
                  : [];

              resultados =
                docs
                  .map(
                    (
                      item: unknown,
                    ) => {
                      if (
                        !item ||
                        typeof item !==
                          "object"
                      ) {
                        return null;
                      }

                      return normalizarLivroOpenLibrary(
                        item as Record<
                          string,
                          unknown
                        >,
                      );
                    },
                  )
                  .filter(
                    (
                      item,
                    ): item is Livro =>
                      Boolean(item),
                  )
                  .map(
                    (livro) =>
                      combinarResultadoComLocal(
                        livro,
                        locais,
                      ),
                  );
            }
          } catch (openLibraryError) {
            console.warn(
              "Open Library indisponível:",
              openLibraryError,
            );
          }
        }

        if (
          resultados.length ===
          0 &&
          locais.length > 0
        ) {
          resultados =
            locais.map(
              livroLocalParaLivro,
            );
        }

        const comEstante =
          resultados.map(
            (livro) => {
              const estante =
                getEstanteMatch(
                  livro,
                  estantes,
                );

              const pdfEstante =
                obterPdfDaEstante(
                  estante,
                );

              return {
                ...livro,

                pdfUrl:
                  pdfEstante ||
                  livro.pdfUrl ||
                  null,

                pdfNome:
                  estante?.livro
                    ?.pdfNome ||
                  livro.pdfNome ||
                  null,

                adicionado:
                  Boolean(
                    estante,
                  ),

                statusEstante:
                  estante?.status ===
                    "quero_ler" ||
                  estante?.status ===
                    "lendo" ||
                  estante?.status ===
                    "lido"
                    ? estante.status
                    : null,
              };
            },
          );

        if (
          !cancelado
        ) {
          setLivros(
            comEstante,
          );

          if (
            comEstante.length ===
            0
          ) {
            setErro(
              "Não encontramos livros para esta pesquisa.",
            );
          }
        }
      } catch (error) {
        console.error(
          "Erro ao pesquisar livros:",
          error,
        );

        if (
          !cancelado
        ) {
          setLivros([]);

          setErro(
            "Não foi possível pesquisar livros neste momento. Tenta novamente.",
          );
        }
      } finally {
        if (
          !cancelado
        ) {
          setCarregando(
            false,
          );
        }
      }
    }

    void pesquisar();

    return () => {
      cancelado = true;
    };
  }, [
    buscaRealizada,
    estantes,
  ]);

  function submeterPesquisa(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const termo =
      busca.trim();

    setErro("");

    if (!termo) {
      setLivros([]);
      setBuscaRealizada(
        "",
      );

      router.replace(
        "/livros",
      );

      return;
    }

    setBuscaRealizada(
      termo,
    );

    router.replace(
      `/livros?search=${encodeURIComponent(
        termo,
      )}`,
    );
  }

  async function adicionarAEstante(
    livro: Livro,
  ) {
    if (
      adicionandoId ===
      livro.id
    ) {
      return;
    }

    if (
      livro.adicionado
    ) {
      return;
    }

    try {
      setAdicionandoId(
        livro.id,
      );

      setErro("");

      if (!usuario?.id) {
        router.push(
          "/login",
        );

        return;
      }

      let livroId =
        livro.localId;

      if (!livroId) {
        const respostaLivro =
          await fetch(
            "/api/livros",
            {
              method: "POST",
              headers: {
                "Content-Type":
                  "application/json",
              },
              credentials:
                "include",
              body: JSON.stringify(
                {
                  titulo:
                    livro.titulo,

                  autor:
                    livro.autor,

                  capa:
                    livro.capa ||
                    null,

                  descricao:
                    livro.descricao ||
                    null,

                  paginas:
                    livro.paginas ||
                    null,

                  publicadoEm:
                    livro.publicadoEm ||
                    null,

                  categoria:
                    livro.categoria ||
                    null,

                  editora:
                    livro.editora ||
                    null,

                  isbn:
                    livro.isbn ||
                    null,

                  googleId:
                    livro.googleId ||
                    null,
                },
              ),
            },
          );

        const dadosLivro =
          await respostaLivro
            .json()
            .catch(
              () => null,
            );

        if (
          !respostaLivro.ok
        ) {
          if (
            respostaLivro.status ===
            401
          ) {
            router.push(
              "/login",
            );

            return;
          }

          throw new Error(
            dadosLivro?.message ||
              dadosLivro?.error ||
              "Não foi possível guardar o livro.",
          );
        }

        const objeto =
          dadosLivro?.data &&
          typeof dadosLivro.data ===
            "object"
            ? dadosLivro.data
            : dadosLivro;

        livroId =
          typeof objeto?.id ===
          "string"
            ? objeto.id
            : typeof objeto?.livro
                ?.id ===
              "string"
              ? objeto.livro.id
              : null;
      }

      if (!livroId) {
        const respostaBusca =
          await fetch(
            `/api/livros?search=${encodeURIComponent(
              livro.titulo,
            )}&limit=20`,
            {
              method: "GET",
              credentials:
                "include",
              cache:
                "no-store",
            },
          );

        if (
          respostaBusca.ok
        ) {
          const dados =
            await respostaBusca
              .json()
              .catch(
                () => null,
              );

          const encontrados =
            obterArrayResposta(
              dados,
            )
              .map(
                normalizarLivroLocal,
              )
              .filter(
                (
                  item,
                ): item is LivroLocal =>
                  Boolean(item),
              );

          const encontrado =
            encontrados.find(
              (item) => {
                const mesmoGoogle =
                  livro.googleId &&
                  item.googleId &&
                  livro.googleId ===
                    item.googleId;

                if (
                  mesmoGoogle
                ) {
                  return true;
                }

                return (
                  normalizarTexto(
                    item.titulo,
                  ) ===
                    normalizarTexto(
                      livro.titulo,
                    ) &&
                  normalizarTexto(
                    item.autor,
                  ) ===
                    normalizarTexto(
                      livro.autor,
                    )
                );
              },
            );

          if (
            encontrado?.id
          ) {
            livroId =
              encontrado.id;
          }
        }
      }

      if (!livroId) {
        throw new Error(
          "O livro foi processado, mas não foi possível obter o identificador interno.",
        );
      }

      const respostaEstante =
        await fetch(
          "/api/estantes",
          {
            method: "POST",
            headers: {
              "Content-Type":
                "application/json",
            },
            credentials:
              "include",
            body: JSON.stringify(
              {
                livroId,
                status:
                  "quero_ler",
                progresso: 0,
              },
            ),
          },
        );

      const dadosEstante =
        await respostaEstante
          .json()
          .catch(
            () => null,
          );

      if (
        !respostaEstante.ok
      ) {
        if (
          respostaEstante.status ===
          401
        ) {
          router.push(
            "/login",
          );

          return;
        }

        if (
          respostaEstante.status ===
          409
        ) {
          setLivros(
            (
              current,
            ) =>
              current.map(
                (item) =>
                  item.id ===
                  livro.id
                    ? {
                        ...item,
                        id:
                          livroId ||
                          item.id,
                        localId:
                          livroId ||
                          item.localId,
                        adicionado:
                          true,
                        statusEstante:
                          "quero_ler",
                      }
                    : item,
              ),
          );

          await carregarEstante();

          return;
        }

        throw new Error(
          dadosEstante?.message ||
            dadosEstante?.error ||
            "Não foi possível adicionar o livro à estante.",
        );
      }

      setLivros(
        (
          current,
        ) =>
          current.map(
            (item) =>
              item.id ===
              livro.id
                ? {
                    ...item,
                    id:
                      livroId ||
                      item.id,
                    localId:
                      livroId ||
                      item.localId,
                    adicionado:
                      true,
                    statusEstante:
                      "quero_ler",
                  }
                : item,
          ),
      );

      await carregarEstante();
    } catch (error) {
      console.error(
        "Erro ao adicionar livro:",
        error,
      );

      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível adicionar o livro à tua estante.",
      );
    } finally {
      setAdicionandoId(
        null,
      );
    }
  }

  async function abrirPdf(
    livro: Livro,
  ) {
    setErroPdf("");

    setCarregandoPdfId(
      livro.id,
    );

    try {
      /*
       * PRIMEIRO:
       * se o livro já possui pdfUrl,
       * abrimos diretamente.
       */
      if (
        livro.pdfUrl
      ) {
        setPdfAberto({
          livro,
          url: livro.pdfUrl,
        });

        return;
      }

      /*
       * SEGUNDO:
       * tentamos obter o conteúdo
       * através da API.
       */
      const livroId =
        livro.localId ||
        (
          livro.id.startsWith(
            "google-",
          )
            ? ""
            : livro.id
        );

      if (!livroId) {
        throw new Error(
          "Este livro ainda não possui um registo interno com PDF disponível.",
        );
      }

      const response =
        await fetch(
          `/api/livros/${encodeURIComponent(
            livroId,
          )}/conteudo`,
          {
            method: "GET",
            credentials:
              "include",
            cache:
              "no-store",
          },
        );

      const data =
        (await response
          .json()
          .catch(
            () => null,
          )) as ConteudoLivroResponse | null;

      if (
        !response.ok
      ) {
        if (
          response.status ===
          401
        ) {
          router.push(
            "/login",
          );

          return;
        }

        if (
          response.status ===
          404
        ) {
          throw new Error(
            "Este livro ainda não possui um PDF disponível para leitura.",
          );
        }

        throw new Error(
          data?.message ||
            data?.mensagem ||
            "Não foi possível carregar o conteúdo do livro.",
        );
      }

      const url =
        data?.pdfUrl ||
        data?.url ||
        data?.readerUrl ||
        null;

      if (!url) {
        throw new Error(
          data?.mensagem ||
            data?.message ||
            "Este livro ainda não possui um PDF disponível para leitura.",
        );
      }

      setPdfAberto({
        livro: {
          ...livro,
          pdfUrl:
            data?.pdfUrl ||
            livro.pdfUrl ||
            null,
        },
        url,
      });
    } catch (error) {
      console.error(
        "Erro ao carregar PDF:",
        error,
      );

      setErroPdf(
        error instanceof Error
          ? error.message
          : "Não foi possível abrir o PDF.",
      );
    } finally {
      setCarregandoPdfId(
        null,
      );
    }
  }

  const resultadosVisiveis =
    useMemo(() => {
      return livros.map(
        (livro) => {
          const estante =
            getEstanteMatch(
              livro,
              estantes,
            );

          const pdfEstante =
            obterPdfDaEstante(
              estante,
            );

          return {
            ...livro,

            pdfUrl:
              pdfEstante ||
              livro.pdfUrl ||
              null,

            pdfNome:
              estante?.livro
                ?.pdfNome ||
              livro.pdfNome ||
              null,

            adicionado:
              Boolean(estante) ||
              Boolean(
                livro.adicionado,
              ),

            statusEstante:
              estante?.status ===
                "quero_ler" ||
              estante?.status ===
                "lendo" ||
              estante?.status ===
                "lido"
                ? estante.status
                : livro.statusEstante,
          };
        },
      );
    }, [
      livros,
      estantes,
    ]);

  const tituloCabecalho =
    buscaRealizada.trim()
      ? `Resultados para "${buscaRealizada}"`
      : "Descobrir livros";

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)] transition-colors duration-200">
      {/* =========================================================
          CABEÇALHO — SOMENTE VOLTAR AO FEED
      ========================================================= */}
      <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur-2xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center px-4 sm:px-6">
          <button
            type="button"
            onClick={() =>
              router.push(
                "/feed",
              )
            }
            aria-label="Voltar ao feed"
            className="flex items-center gap-2.5 rounded-xl bg-[#1877F2] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#0d65d9] active:scale-[0.98]"
          >
            <ArrowLeft
              size={18}
              strokeWidth={2.5}
            />

            <span>
              Voltar ao feed
            </span>
          </button>

          <div className="ml-4 min-w-0">
            <p className="truncate text-sm font-black">
              Livros
            </p>

            <p className="hidden text-[11px] text-[var(--muted)] sm:block">
              Descobre novas leituras
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 pb-12 pt-5 sm:px-6">
        {/* =========================================================
            HERO / PESQUISA
        ========================================================= */}
        <section className="relative overflow-hidden rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] shadow-sm">
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -right-24 -top-28 h-72 w-72 rounded-full bg-[#1877F2]/10 blur-3xl" />

            <div className="absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-blue-400/5 blur-3xl" />
          </div>

          <div className="relative p-5 sm:p-7 lg:p-8">
            <div className="max-w-3xl">
              <div className="mb-3 flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1877F2]/10 text-[#1877F2]">
                  <Library
                    size={18}
                  />
                </div>

                <span className="text-xs font-black uppercase tracking-[0.16em] text-[#1877F2]">
                  Biblioteca BookNook
                </span>
              </div>

              <h1 className="text-2xl font-black tracking-tight sm:text-3xl lg:text-4xl">
                Encontra o teu próximo livro
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)] sm:text-base">
                Pesquisa por título ou
                autor e descobre livros
                disponíveis para adicionar
                à tua estante.
              </p>
            </div>

            <form
              onSubmit={
                submeterPesquisa
              }
              className="mt-7"
            >
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative min-w-0 flex-1">
                  <Search
                    size={19}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                  />

                  <input
                    type="search"
                    value={busca}
                    onChange={(
                      event,
                    ) =>
                      setBusca(
                        event.target
                          .value,
                      )
                    }
                    placeholder="Pesquisar por título ou autor..."
                    aria-label="Pesquisar livros"
                    className="h-12 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] pl-11 pr-11 text-sm font-medium outline-none transition placeholder:text-[var(--muted)] focus:border-[#1877F2] focus:bg-[var(--surface)] focus:ring-4 focus:ring-[#1877F2]/10"
                  />

                  {busca && (
                    <button
                      type="button"
                      onClick={() => {
                        setBusca(
                          "",
                        );

                        setBuscaRealizada(
                          "",
                        );

                        setLivros([]);

                        router.replace(
                          "/livros",
                        );
                      }}
                      aria-label="Limpar pesquisa"
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--muted)] transition hover:bg-[var(--surface)] hover:text-[var(--foreground)]"
                    >
                      <X
                        size={16}
                      />
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={
                    carregando ||
                    !busca.trim()
                  }
                  className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#1877F2] px-6 text-sm font-bold text-white shadow-sm transition hover:bg-[#0d65d9] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {carregando ? (
                    <Loader2
                      size={18}
                      className="animate-spin"
                    />
                  ) : (
                    <Search
                      size={18}
                    />
                  )}

                  Pesquisar
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* =========================================================
            MENSAGEM DE ERRO
        ========================================================= */}
        <AnimatePresence>
          {erro && (
            <motion.div
              initial={{
                opacity: 0,
                y: -8,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
                y: -8,
              }}
              className="mt-5 flex items-start gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4"
            >
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-500/10 text-red-500">
                <X
                  size={16}
                />
              </div>

              <p className="flex-1 text-sm font-medium leading-6 text-red-600 dark:text-red-400">
                {erro}
              </p>

              <button
                type="button"
                onClick={() =>
                  setErro("")
                }
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-red-500 transition hover:bg-red-500/10"
                aria-label="Fechar mensagem"
              >
                <X
                  size={16}
                />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* =========================================================
            ESTADO INICIAL
        ========================================================= */}
        {!buscaRealizada &&
          !carregando && (
            <section className="mt-7 rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] px-6 py-16 text-center shadow-sm">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[1.7rem] bg-[#1877F2]/10">
                <Search
                  size={34}
                  className="text-[#1877F2]"
                />
              </div>

              <h2 className="mt-6 text-xl font-black sm:text-2xl">
                {carregandoUsuario
                  ? "A preparar a biblioteca..."
                  : "Pesquisa por um livro"}
              </h2>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
                Introduz um título ou
                nome de autor acima para
                encontrar livros e
                adicioná-los à tua
                estante.
              </p>
            </section>
          )}

        {/* =========================================================
            RESULTADOS
        ========================================================= */}
        {buscaRealizada &&
          (
            <section className="mt-8">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-xl font-black tracking-tight sm:text-2xl">
                    {tituloCabecalho}
                  </h2>

                  {!carregando && (
                    <p className="mt-1 text-sm text-[var(--muted)]">
                      {resultadosVisiveis.length ===
                      1
                        ? "1 livro encontrado"
                        : `${resultadosVisiveis.length} livros encontrados`}
                    </p>
                  )}
                </div>
              </div>

              {/* Loading */}
              {carregando && (
                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {Array.from(
                    {
                      length: 8,
                    },
                    (_, index) => (
                      <div
                        key={
                          index
                        }
                        className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-sm"
                      >
                        <div className="aspect-[2/3] animate-pulse rounded-2xl bg-[var(--surface-soft)]" />

                        <div className="mt-4 h-4 w-4/5 animate-pulse rounded bg-[var(--surface-soft)]" />

                        <div className="mt-2 h-3 w-3/5 animate-pulse rounded bg-[var(--surface-soft)]" />

                        <div className="mt-5 h-10 animate-pulse rounded-xl bg-[var(--surface-soft)]" />
                      </div>
                    ),
                  )}
                </div>
              )}

              {/* Sem resultados */}
              {!carregando &&
                resultadosVisiveis.length ===
                  0 && (
                  <div className="mt-6 rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] px-6 py-16 text-center shadow-sm">
                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[1.7rem] bg-[#1877F2]/10">
                      <Search
                        size={35}
                        className="text-[#1877F2]"
                      />
                    </div>

                    <h3 className="mt-6 text-xl font-black">
                      Nenhum livro encontrado
                    </h3>

                    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
                      Experimenta pesquisar
                      por outro título,
                      autor ou palavra-chave.
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        setBusca("");
                        setBuscaRealizada(
                          "",
                        );
                        setLivros([]);

                        router.replace(
                          "/livros",
                        );
                      }}
                      className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0d65d9]"
                    >
                      <Search
                        size={17}
                      />

                      Nova pesquisa
                    </button>
                  </div>
                )}

              {/* Cards */}
              {!carregando &&
                resultadosVisiveis.length >
                  0 && (
                  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    <AnimatePresence mode="popLayout">
                      {resultadosVisiveis.map(
                        (
                          livro,
                          index,
                        ) => {
                          const adicionado =
                            Boolean(
                              livro.adicionado,
                            );

                          const adicionando =
                            adicionandoId ===
                            livro.id;

                          const carregandoPdf =
                            carregandoPdfId ===
                            livro.id;

                          const pdfUrl =
                            obterPdfDoItem(
                              livro,
                            );

                          return (
                            <motion.article
                              key={`${livro.id}-${livro.googleId || ""}`}
                              layout
                              initial={{
                                opacity: 0,
                                y: 18,
                              }}
                              animate={{
                                opacity: 1,
                                y: 0,
                              }}
                              exit={{
                                opacity: 0,
                                scale: 0.96,
                              }}
                              transition={{
                                duration:
                                  0.25,
                                delay:
                                  index *
                                  0.025,
                              }}
                              className="group overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                            >
                              {/* Capa */}
                              <div
                                className="relative aspect-[2/3] overflow-hidden rounded-2xl bg-[var(--surface-soft)]"
                              >
                                {livro.capa ? (
                                  <img
                                    src={
                                      livro.capa
                                    }
                                    alt={`Capa de ${livro.titulo}`}
                                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                    loading={
                                      index <
                                      4
                                        ? "eager"
                                        : "lazy"
                                    }
                                  />
                                ) : (
                                  <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#1877F2]/10">
                                    <BookOpen
                                      size={
                                        38
                                      }
                                      className="text-[#1877F2]"
                                    />

                                    <span className="px-5 text-center text-xs font-semibold text-[var(--muted)]">
                                      Sem capa disponível
                                    </span>
                                  </div>
                                )}

                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-0 transition group-hover:opacity-100" />

                                {/* Estado */}
                                {adicionado && (
                                  <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-[10px] font-black text-white shadow-lg">
                                    <Check
                                      size={
                                        12
                                      }
                                    />

                                    Na estante
                                  </div>
                                )}

                                {/* Fonte */}
                                <div className="absolute right-3 top-3 rounded-lg bg-black/55 px-2 py-1.5 text-[9px] font-bold text-white backdrop-blur-md">
                                  {livro.fonte ===
                                  "google"
                                    ? "Google Books"
                                    : livro.fonte ===
                                      "openlibrary"
                                      ? "Open Library"
                                      : "BookNook"}
                                </div>

                                {pdfUrl && (
                                  <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-lg bg-[#1877F2] px-2.5 py-1.5 text-[10px] font-black text-white shadow-lg">
                                    <BookOpen
                                      size={
                                        12
                                      }
                                    />

                                    PDF disponível
                                  </div>
                                )}
                              </div>

                              {/* Conteúdo */}
                              <div className="px-1 pb-1 pt-4">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDetalhes(
                                      livro,
                                    )
                                  }
                                  className="block w-full text-left"
                                >
                                  <h3 className="line-clamp-2 min-h-10 text-sm font-black leading-5 transition-colors group-hover:text-[#1877F2]">
                                    {
                                      livro.titulo
                                    }
                                  </h3>

                                  <p className="mt-1 line-clamp-1 text-xs text-[var(--muted)]">
                                    {obterNomeAutor(
                                      livro,
                                    )}
                                  </p>
                                </button>

                                <div className="mt-4 flex flex-wrap gap-2">
                                  {livro.publicadoEm && (
                                    <span className="rounded-lg bg-[var(--surface-soft)] px-2 py-1 text-[10px] font-semibold text-[var(--muted)]">
                                      {
                                        livro.publicadoEm
                                      }
                                    </span>
                                  )}

                                  {livro.paginas && (
                                    <span className="rounded-lg bg-[var(--surface-soft)] px-2 py-1 text-[10px] font-semibold text-[var(--muted)]">
                                      {
                                        livro.paginas
                                      }{" "}
                                      páginas
                                    </span>
                                  )}
                                </div>

                                {/* Ações */}
                                <div className="mt-4 flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDetalhes(
                                        livro,
                                      )
                                    }
                                    className="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-2.5 text-xs font-bold transition hover:border-[#1877F2]/30 hover:bg-[#1877F2]/10 hover:text-[#1877F2]"
                                  >
                                    Detalhes

                                    <ChevronRight
                                      size={
                                        14
                                      }
                                    />
                                  </button>

                                  {pdfUrl && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void abrirPdf(
                                          livro,
                                        )
                                      }
                                      disabled={
                                        carregandoPdf
                                      }
                                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1877F2] text-white transition hover:bg-[#0d65d9] disabled:opacity-60"
                                      aria-label={`Ler ${livro.titulo}`}
                                      title="Ler PDF"
                                    >
                                      {carregandoPdf ? (
                                        <Loader2
                                          size={
                                            16
                                          }
                                          className="animate-spin"
                                        />
                                      ) : (
                                        <BookOpen
                                          size={
                                            16
                                          }
                                        />
                                      )}
                                    </button>
                                  )}
                                </div>

                                {/* Adicionar */}
                                <button
                                  type="button"
                                  onClick={() =>
                                    void adicionarAEstante(
                                      livro,
                                    )
                                  }
                                  disabled={
                                    adicionado ||
                                    adicionando
                                  }
                                  className={[
                                    "mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition",
                                    adicionado
                                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                      : "bg-[#1877F2] text-white hover:bg-[#0d65d9]",
                                    adicionando
                                      ? "cursor-wait opacity-70"
                                      : "",
                                  ].join(
                                    " ",
                                  )}
                                >
                                  {adicionando ? (
                                    <>
                                      <Loader2
                                        size={
                                          15
                                        }
                                        className="animate-spin"
                                      />

                                      A adicionar...
                                    </>
                                  ) : adicionado ? (
                                    <>
                                      <Check
                                        size={
                                          15
                                        }
                                      />

                                      Já está na estante
                                    </>
                                  ) : (
                                    <>
                                      <Library
                                        size={
                                          15
                                        }
                                      />

                                      Adicionar à estante
                                    </>
                                  )}
                                </button>
                              </div>
                            </motion.article>
                          );
                        },
                      )}
                    </AnimatePresence>
                  </div>
                )}
            </section>
          )}
      </div>

      {/* =========================================================
          MODAL DE DETALHES
      ========================================================= */}
      <AnimatePresence>
        {detalhes && (
          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onMouseDown={(
              event,
            ) => {
              if (
                event.target ===
                event.currentTarget
              ) {
                setDetalhes(
                  null,
                );
              }
            }}
          >
            <motion.div
              initial={{
                opacity: 0,
                y: 20,
                scale: 0.97,
              }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
              }}
              exit={{
                opacity: 0,
                y: 20,
                scale: 0.97,
              }}
              className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4 sm:px-6">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.15em] text-[#1877F2]">
                    Informações do livro
                  </p>

                  <h2 className="mt-1 text-lg font-black">
                    Detalhes
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setDetalhes(
                      null,
                    )
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--muted)] transition hover:bg-[var(--surface)] hover:text-[var(--foreground)]"
                  aria-label="Fechar detalhes"
                >
                  <X
                    size={18}
                  />
                </button>
              </div>

              <div className="max-h-[calc(90vh-80px)] overflow-y-auto p-5 sm:p-7">
                <div className="grid gap-7 md:grid-cols-[190px_minmax(0,1fr)]">
                  <div className="mx-auto w-full max-w-[190px]">
                    <div className="aspect-[2/3] overflow-hidden rounded-2xl bg-[var(--surface-soft)] shadow-lg">
                      {detalhes.capa ? (
                        <img
                          src={
                            detalhes.capa
                          }
                          alt={`Capa de ${detalhes.titulo}`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center gap-3 bg-[#1877F2]/10">
                          <BookOpen
                            size={
                              42
                            }
                            className="text-[#1877F2]"
                          />

                          <span className="px-4 text-center text-xs font-semibold text-[var(--muted)]">
                            Sem capa
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-2xl font-black leading-tight sm:text-3xl">
                      {
                        detalhes.titulo
                      }
                    </h3>

                    <p className="mt-2 text-sm font-semibold text-[#1877F2]">
                      {obterNomeAutor(
                        detalhes,
                      )}
                    </p>

                    <div className="mt-5 flex flex-wrap gap-2">
                      {detalhes.editora && (
                        <span className="rounded-lg bg-[var(--surface-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--muted)]">
                          {
                            detalhes.editora
                          }
                        </span>
                      )}

                      {detalhes.publicadoEm && (
                        <span className="rounded-lg bg-[var(--surface-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--muted)]">
                          {
                            detalhes.publicadoEm
                          }
                        </span>
                      )}

                      {detalhes.paginas && (
                        <span className="rounded-lg bg-[var(--surface-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--muted)]">
                          {
                            detalhes.paginas
                          }{" "}
                          páginas
                        </span>
                      )}

                      {detalhes.categoria && (
                        <span className="rounded-lg bg-[#1877F2]/10 px-3 py-1.5 text-xs font-bold text-[#1877F2]">
                          {
                            detalhes.categoria
                          }
                        </span>
                      )}
                    </div>

                    <div className="mt-6">
                      <h4 className="text-sm font-black">
                        Sobre este livro
                      </h4>

                      <p className="mt-2 text-sm leading-7 text-[var(--muted)]">
                        {obterDescricao(
                          detalhes,
                        )}
                      </p>
                    </div>

                    {detalhes.isbn && (
                      <div className="mt-5">
                        <p className="text-[10px] font-black uppercase tracking-wider text-[var(--muted)]">
                          ISBN
                        </p>

                        <p className="mt-1 text-sm font-semibold">
                          {
                            detalhes.isbn
                          }
                        </p>
                      </div>
                    )}

                    <div className="mt-7 flex flex-col gap-2 sm:flex-row">
                      {detalhes.pdfUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setDetalhes(
                              null,
                            );

                            void abrirPdf(
                              detalhes,
                            );
                          }}
                          className="flex items-center justify-center gap-2 rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0d65d9]"
                        >
                          <BookOpen
                            size={
                              17
                            }
                          />

                          Ler PDF
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          void adicionarAEstante(
                            detalhes,
                          )
                        }
                        disabled={
                          Boolean(
                            detalhes.adicionado,
                          ) ||
                          adicionandoId ===
                            detalhes.id
                        }
                        className={[
                          "flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition",
                          detalhes.adicionado
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "border border-[var(--border)] bg-[var(--surface-soft)] hover:border-[#1877F2]/30 hover:text-[#1877F2]",
                        ].join(
                          " ",
                        )}
                      >
                        {adicionandoId ===
                        detalhes.id ? (
                          <Loader2
                            size={
                              17
                            }
                            className="animate-spin"
                          />
                        ) : detalhes.adicionado ? (
                          <Check
                            size={
                              17
                            }
                          />
                        ) : (
                          <Library
                            size={
                              17
                            }
                          />
                        )}

                        {detalhes.adicionado
                          ? "Já está na estante"
                          : "Adicionar à estante"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =========================================================
          LEITOR PDF
      ========================================================= */}
      <AnimatePresence>
        {pdfAberto && (
          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            className="fixed inset-0 z-[120] flex flex-col bg-[var(--background)]"
          >
            <header className="flex min-h-16 shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)]/95 px-4 backdrop-blur-xl sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setPdfAberto(
                      null,
                    )
                  }
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] transition hover:bg-[var(--surface)]"
                  aria-label="Fechar leitor PDF"
                >
                  <X
                    size={18}
                  />
                </button>

                <div className="min-w-0">
                  <p className="truncate text-sm font-black">
                    {
                      pdfAberto.livro
                        .titulo
                    }
                  </p>

                  <p className="truncate text-xs text-[var(--muted)]">
                    {obterNomeAutor(
                      pdfAberto.livro,
                    )}
                  </p>
                </div>
              </div>

              <a
                href={
                  pdfAberto.url
                }
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-10 shrink-0 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] px-3 text-xs font-bold transition hover:border-[#1877F2]/30 hover:text-[#1877F2] sm:px-4"
              >
                <ExternalLink
                  size={16}
                />

                <span className="hidden sm:inline">
                  Abrir noutra aba
                </span>
              </a>
            </header>

            <div className="min-h-0 flex-1 bg-slate-100 dark:bg-slate-950">
              <iframe
                src={`${pdfAberto.url}#toolbar=1&navpanes=0&scrollbar=1`}
                title={
                  pdfAberto.livro
                    .titulo
                }
                className="h-full w-full border-0"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =========================================================
          ERRO DO PDF
      ========================================================= */}
      <AnimatePresence>
        {erroPdf && (
          <motion.div
            initial={{
              opacity: 0,
              y: 20,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
              y: 20,
            }}
            className="fixed bottom-5 left-1/2 z-[150] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2"
          >
            <div className="flex items-start gap-3 rounded-2xl border border-red-500/20 bg-[var(--surface)] p-4 shadow-2xl">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-500">
                <X
                  size={17}
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-black text-red-600 dark:text-red-400">
                  Não foi possível abrir o livro
                </p>

                <p className="mt-1 text-xs leading-5 text-[var(--muted)]">
                  {erroPdf}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setErroPdf("")
                }
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-soft)]"
                aria-label="Fechar erro"
              >
                <X
                  size={15}
                />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
