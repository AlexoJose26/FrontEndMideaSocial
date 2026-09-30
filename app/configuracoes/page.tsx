"use client";

import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Bell,
  Check,
  ChevronRight,
  CircleHelp,
  Laptop,
  Lock,
  LogOut,
  Mail,
  Moon,
  Palette,
  Save,
  Shield,
  Sun,
  UserRound,
  X,
} from "lucide-react";

import { getMe, logoutRequest, type UsuarioAPI } from "@/lib/api";
import { usuariosService } from "@/services/usuarios";
import { useAuthStore } from "@/store/auth-store";

type ModalType = "success" | "error" | null;

type SectionId =
  | "conta"
  | "aparencia"
  | "notificacoes"
  | "seguranca"
  | "ajuda";

type UserWithProfile = UsuarioAPI & {
  bio?: string | null;
  fotoPerfil?: string | null;
  foto_perfil?: string | null;
  username?: string | null;
  createdAt?: string | null;
  created_at?: string | null;
  updatedAt?: string | null;
};

type NotificationSettings = {
  notificacoes: boolean;
  curtidas: boolean;
  comentarios: boolean;
  seguidores: boolean;
};

const FOTO_LOCAL_PREFIX = "booknook:foto-perfil:";
const NOTIFICACOES_PREFIX = "booknook:notificacoes:";

const SECTIONS: Array<{
  id: SectionId;
  label: string;
  description: string;
}> = [
    {
      id: "conta",
      label: "Conta",
      description: "Informações pessoais e perfil",
    },
    {
      id: "aparencia",
      label: "Aparência",
      description: "Tema e experiência visual",
    },
    {
      id: "notificacoes",
      label: "Notificações",
      description: "Alertas e atividades",
    },
    {
      id: "seguranca",
      label: "Segurança",
      description: "Proteção e sessão",
    },
    {
      id: "ajuda",
      label: "Ajuda",
      description: "Informações sobre o BookNook",
    },
  ];

const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  notificacoes: true,
  curtidas: true,
  comentarios: true,
  seguidores: true,
};

function getLocalPhoto(userId?: string | null) {
  if (typeof window === "undefined" || !userId) {
    return null;
  }

  try {
    return localStorage.getItem(
      `${FOTO_LOCAL_PREFIX}${userId}`,
    );
  } catch {
    return null;
  }
}

function getUserPhoto(user?: UserWithProfile | null) {
  if (!user?.id) {
    return null;
  }

  return (
    user.fotoPerfil ||
    user.foto_perfil ||
    getLocalPhoto(user.id)
  );
}

function getInitials(nome?: string | null) {
  if (!nome?.trim()) {
    return "BN";
  }

  const partes = nome
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (partes.length === 1) {
    return partes[0].slice(0, 2).toUpperCase();
  }

  return (
    partes[0].charAt(0) +
    partes[partes.length - 1].charAt(0)
  ).toUpperCase();
}

function isUnauthorizedError(error: unknown) {
  const possibleError = error as {
    status?: number;
    statusCode?: number;
    response?: {
      status?: number;
    };
    message?: string;
  };

  if (
    possibleError?.status === 401 ||
    possibleError?.statusCode === 401 ||
    possibleError?.response?.status === 401
  ) {
    return true;
  }

  const message = String(
    possibleError?.message || "",
  ).toLowerCase();

  return (
    message.includes("401") ||
    message.includes("não autenticado") ||
    message.includes("nao autenticado") ||
    message.includes("sessão expirada") ||
    message.includes("sessao expirada") ||
    message.includes("unauthorized")
  );
}

function toAuthUser(user: UserWithProfile) {
  return {
    id: String(user.id),
    nome: user.nome ?? "",
    email: user.email ?? null,
    username: user.username ?? null,
    fotoPerfil:
      user.fotoPerfil ??
      user.foto_perfil ??
      null,
    foto_perfil:
      user.fotoPerfil ??
      user.foto_perfil ??
      null,
    bio: user.bio ?? null,
  };
}

export default function ConfiguracoesPage() {
  const router = useRouter();

  const {
    theme,
    setTheme,
    resolvedTheme,
  } = useTheme();

  const setAuthUser = useAuthStore(
    (state) => state.setUser,
  );

  const clearAuth = useAuthStore(
    (state) => state.clearAuth,
  );

  const [usuario, setUsuario] =
    useState<UserWithProfile | null>(null);

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [bio, setBio] = useState("");

  const [notificacoes, setNotificacoes] =
    useState(true);

  const [
    notificacoesCurtidas,
    setNotificacoesCurtidas,
  ] = useState(true);

  const [
    notificacoesComentarios,
    setNotificacoesComentarios,
  ] = useState(true);

  const [
    notificacoesSeguidores,
    setNotificacoesSeguidores,
  ] = useState(true);

  const [salvando, setSalvando] =
    useState(false);

  const [carregando, setCarregando] =
    useState(true);

  const [saindo, setSaindo] =
    useState(false);

  const [modal, setModal] =
    useState<ModalType>(null);

  const [mensagem, setMensagem] =
    useState("");

  const [secaoAtiva, setSecaoAtiva] =
    useState<SectionId>("conta");

  const [temaMontado, setTemaMontado] =
    useState(false);

  const fotoUsuario = useMemo(
    () => getUserPhoto(usuario),
    [usuario],
  );

  const temaReal =
    resolvedTheme ||
    (theme === "dark" ? "dark" : "light");

  /* -------------------------------------------------------
     MONTAGEM DO TEMA
  ------------------------------------------------------- */

  useEffect(() => {
    setTemaMontado(true);
  }, []);

  /* -------------------------------------------------------
     MODAL / TOAST
  ------------------------------------------------------- */

  function mostrarModal(
    tipo: Exclude<ModalType, null>,
    texto: string,
  ) {
    setModal(tipo);
    setMensagem(texto);

    window.setTimeout(() => {
      setModal(null);
    }, 3500);
  }

  /* -------------------------------------------------------
     NOTIFICAÇÕES
  ------------------------------------------------------- */

  function carregarNotificacoes(userId: string) {
    if (
      typeof window === "undefined" ||
      !userId
    ) {
      return;
    }

    try {
      const saved = localStorage.getItem(
        `${NOTIFICACOES_PREFIX}${userId}`,
      );

      if (!saved) {
        setNotificacoes(
          DEFAULT_NOTIFICATIONS.notificacoes,
        );

        setNotificacoesCurtidas(
          DEFAULT_NOTIFICATIONS.curtidas,
        );

        setNotificacoesComentarios(
          DEFAULT_NOTIFICATIONS.comentarios,
        );

        setNotificacoesSeguidores(
          DEFAULT_NOTIFICATIONS.seguidores,
        );

        return;
      }

      const parsed =
        JSON.parse(saved) as Partial<NotificationSettings>;

      setNotificacoes(
        typeof parsed.notificacoes === "boolean"
          ? parsed.notificacoes
          : DEFAULT_NOTIFICATIONS.notificacoes,
      );

      setNotificacoesCurtidas(
        typeof parsed.curtidas === "boolean"
          ? parsed.curtidas
          : DEFAULT_NOTIFICATIONS.curtidas,
      );

      setNotificacoesComentarios(
        typeof parsed.comentarios === "boolean"
          ? parsed.comentarios
          : DEFAULT_NOTIFICATIONS.comentarios,
      );

      setNotificacoesSeguidores(
        typeof parsed.seguidores === "boolean"
          ? parsed.seguidores
          : DEFAULT_NOTIFICATIONS.seguidores,
      );
    } catch {
      setNotificacoes(
        DEFAULT_NOTIFICATIONS.notificacoes,
      );

      setNotificacoesCurtidas(
        DEFAULT_NOTIFICATIONS.curtidas,
      );

      setNotificacoesComentarios(
        DEFAULT_NOTIFICATIONS.comentarios,
      );

      setNotificacoesSeguidores(
        DEFAULT_NOTIFICATIONS.seguidores,
      );
    }
  }

  function guardarNotificacoes(
    dados: NotificationSettings,
  ) {
    if (
      typeof window === "undefined" ||
      !usuario?.id
    ) {
      return;
    }

    try {
      localStorage.setItem(
        `${NOTIFICACOES_PREFIX}${usuario.id}`,
        JSON.stringify(dados),
      );
    } catch {
      // O funcionamento principal não depende do localStorage.
    }
  }

  function alterarNotificacoes(
    valor: boolean,
  ) {
    const dados = {
      notificacoes: valor,
      curtidas: notificacoesCurtidas,
      comentarios: notificacoesComentarios,
      seguidores: notificacoesSeguidores,
    };

    setNotificacoes(valor);
    guardarNotificacoes(dados);
  }

  function alterarCurtidas(
    valor: boolean,
  ) {
    const dados = {
      notificacoes,
      curtidas: valor,
      comentarios: notificacoesComentarios,
      seguidores: notificacoesSeguidores,
    };

    setNotificacoesCurtidas(valor);
    guardarNotificacoes(dados);
  }

  function alterarComentarios(
    valor: boolean,
  ) {
    const dados = {
      notificacoes,
      curtidas: notificacoesCurtidas,
      comentarios: valor,
      seguidores: notificacoesSeguidores,
    };

    setNotificacoesComentarios(valor);
    guardarNotificacoes(dados);
  }

  function alterarSeguidores(
    valor: boolean,
  ) {
    const dados = {
      notificacoes,
      curtidas: notificacoesCurtidas,
      comentarios: notificacoesComentarios,
      seguidores: valor,
    };

    setNotificacoesSeguidores(valor);
    guardarNotificacoes(dados);
  }

  /* -------------------------------------------------------
     CARREGAMENTO DOS DADOS

     IMPORTANTE:
     Não usamos authUser como dependência de um callback
     que também altera authUser.

     Isso elimina o loop:
     authUser -> callback -> setAuthUser -> authUser...
  ------------------------------------------------------- */

  useEffect(() => {
    let ativo = true;

    async function carregarDados() {
      try {
        setCarregando(true);

        let user =
          useAuthStore.getState().user as UserWithProfile | null;

        if (!user?.id) {
          const resposta = await getMe();

          if (
            !resposta?.success ||
            !resposta.user
          ) {
            if (ativo) {
              router.replace("/login");
            }

            return;
          }

          user =
            resposta.user as UserWithProfile;
        }

        if (!user?.id) {
          if (ativo) {
            router.replace("/login");
          }

          return;
        }

        const fotoLocal =
          getLocalPhoto(user.id);

        const userComFoto: UserWithProfile = {
          ...user,
          fotoPerfil:
            user.fotoPerfil ||
            user.foto_perfil ||
            fotoLocal ||
            null,
        };

        if (!ativo) {
          return;
        }

        setUsuario(userComFoto);

        setNome(userComFoto.nome || "");
        setEmail(userComFoto.email || "");
        setBio(userComFoto.bio || "");

        setAuthUser(
          toAuthUser(userComFoto),
        );

        carregarNotificacoes(
          userComFoto.id,
        );
      } catch (error) {
        console.error(
          "Erro ao carregar configurações:",
          error,
        );

        if (!ativo) {
          return;
        }

        if (isUnauthorizedError(error)) {
          clearAuth();
          router.replace("/login");
          return;
        }

        mostrarModal(
          "error",
          "Não foi possível carregar as configurações da sua conta.",
        );
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    void carregarDados();

    return () => {
      ativo = false;
    };
  }, [router, clearAuth, setAuthUser]);

  /* -------------------------------------------------------
     OBSERVADOR DA SECÇÃO ATIVA
  ------------------------------------------------------- */

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      carregando
    ) {
      return;
    }

    const elementos = SECTIONS.map(
      (section) =>
        document.getElementById(section.id),
    ).filter(Boolean) as HTMLElement[];

    if (!elementos.length) {
      return;
    }

    const observer =
      new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter(
              (entry) =>
                entry.isIntersecting,
            )
            .sort(
              (a, b) =>
                b.intersectionRatio -
                a.intersectionRatio,
            );

          const id =
            visible[0]?.target?.id;

          if (id) {
            setSecaoAtiva(
              id as SectionId,
            );
          }
        },
        {
          rootMargin:
            "-15% 0px -70% 0px",
          threshold: [
            0.1,
            0.25,
            0.5,
            0.75,
          ],
        },
      );

    elementos.forEach((elemento) => {
      observer.observe(elemento);
    });

    return () => {
      observer.disconnect();
    };
  }, [carregando]);

  /* -------------------------------------------------------
     NAVEGAÇÃO ENTRE SECÇÕES
  ------------------------------------------------------- */

  function navegarParaSecao(
    id: SectionId,
  ) {
    setSecaoAtiva(id);

    document
      .getElementById(id)
      ?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
  }

  /* -------------------------------------------------------
     GUARDAR PERFIL
  ------------------------------------------------------- */

  async function salvarPerfil() {
    if (!usuario) {
      return;
    }

    const nomeLimpo = nome.trim();
    const emailLimpo = email
      .trim()
      .toLowerCase();
    const bioLimpa = bio.trim();

    if (!nomeLimpo) {
      mostrarModal(
        "error",
        "O nome não pode ficar vazio.",
      );
      return;
    }

    if (!emailLimpo) {
      mostrarModal(
        "error",
        "O e-mail não pode ficar vazio.",
      );
      return;
    }

    try {
      setSalvando(true);

      const atualizado =
        await usuariosService.atualizarPerfil(
          {
            nome: nomeLimpo,
            email: emailLimpo,
            bio: bioLimpa || null,
          },
        );

      if (!atualizado) {
        throw new Error(
          "Não foi possível atualizar os seus dados.",
        );
      }

      const userAtualizado:
        UserWithProfile = {
        ...usuario,
        ...atualizado,
        nome:
          atualizado.nome ||
          nomeLimpo,
        email:
          atualizado.email ||
          emailLimpo,
        bio:
          atualizado.bio ??
          (bioLimpa || null),
      };

      setUsuario(userAtualizado);
      setNome(userAtualizado.nome || "");
      setEmail(userAtualizado.email || "");
      setBio(userAtualizado.bio || "");

      setAuthUser(
        toAuthUser(userAtualizado),
      );

      window.dispatchEvent(
        new CustomEvent(
          "booknook:user-updated",
          {
            detail: userAtualizado,
          },
        ),
      );

      mostrarModal(
        "success",
        "As informações da sua conta foram atualizadas com sucesso.",
      );
    } catch (error) {
      console.error(
        "Erro ao atualizar perfil:",
        error,
      );

      mostrarModal(
        "error",
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar as informações.",
      );
    } finally {
      setSalvando(false);
    }
  }

  /* -------------------------------------------------------
     TERMINAR SESSÃO
  ------------------------------------------------------- */

  async function sair() {
    try {
      setSaindo(true);

      await logoutRequest();
    } catch (error) {
      console.error(
        "Erro ao terminar sessão:",
        error,
      );
    } finally {
      clearAuth();

      try {
        localStorage.removeItem("token");
        localStorage.removeItem("authToken");
      } catch {
        // Ignorar falha de armazenamento.
      }

      router.replace("/login");
    }
  }

  /* -------------------------------------------------------
     TEMA
  ------------------------------------------------------- */

  function selecionarTema(
    valor: "light" | "dark" | "system",
  ) {
    setTheme(valor);

    mostrarModal(
      "success",
      valor === "light"
        ? "O tema claro foi ativado."
        : valor === "dark"
          ? "O tema escuro foi ativado."
          : "O tema do sistema foi ativado.",
    );
  }

  /* -------------------------------------------------------
     LOADING
  ------------------------------------------------------- */

  if (carregando) {
    return (
      <main className="settings-page loading-page">
        <div className="loading-card">
          <div className="loading-brand">
            BN
          </div>

          <div className="loading-spinner" />

          <h2>
            A carregar as definições
          </h2>

          <p>
            Estamos a preparar as
            definições da sua conta.
          </p>
        </div>

        <style jsx>{`
          .settings-page {
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 30px;
            background: #f0f2f5;
            color: #1c1e21;
          }

          .loading-card {
            width: min(430px, 100%);
            padding: 42px 30px;
            border: 1px solid #dddfe2;
            border-radius: 20px;
            background: #ffffff;
            box-shadow: 0 10px 30px
              rgba(0, 0, 0, 0.08);
            text-align: center;
          }

          .loading-brand {
            width: 54px;
            height: 54px;
            margin: 0 auto 22px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 16px;
            background: #1877f2;
            color: #ffffff;
            font-size: 18px;
            font-weight: 900;
          }

          .loading-spinner {
            width: 30px;
            height: 30px;
            margin: 0 auto 20px;
            border: 3px solid #e4e6eb;
            border-top-color: #1877f2;
            border-radius: 50%;
            animation: spin 0.7s linear infinite;
          }

          h2 {
            margin: 0 0 10px;
            font-size: 20px;
            line-height: 1.3;
          }

          p {
            margin: 0;
            color: #65676b;
            font-size: 13px;
            line-height: 1.6;
            text-align: center;
          }

          @keyframes spin {
            to {
              transform: rotate(360deg);
            }
          }
        `}</style>
      </main>
    );
  }

  return (
    <main
      className={`settings-page ${temaReal === "dark"
          ? "is-dark"
          : "is-light"
        }`}
    >
      <div className="settings-shell">

        {/* ==================================================
            CABEÇALHO
        ================================================== */}

        <header className="settings-header">
          <div className="header-main">
            <div className="header-icon">
              <UserRound size={24} />
            </div>

            <div className="header-copy">
              <span className="header-eyebrow">
                BOOKNOOK
              </span>

              <h1>Definições</h1>

              <p>
                Personalize a sua conta,
                aparência, notificações e
                opções de segurança.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="profile-shortcut"
            onClick={() =>
              router.push("/perfil")
            }
          >
            <div className="shortcut-avatar">
              {fotoUsuario ? (
                <img
                  src={fotoUsuario}
                  alt={
                    usuario?.nome ||
                    "Foto de perfil"
                  }
                />
              ) : (
                <span>
                  {getInitials(
                    usuario?.nome,
                  )}
                </span>
              )}
            </div>

            <div className="shortcut-info">
              <strong>
                {usuario?.nome ||
                  "Utilizador"}
              </strong>

              <span>
                Abrir o meu perfil
              </span>
            </div>

            <ChevronRight size={18} />
          </button>
        </header>

        {/* ==================================================
            LAYOUT
        ================================================== */}

        <div className="settings-layout">

          {/* ==================================================
              MENU
          ================================================== */}

          <aside className="settings-sidebar">
            <div className="sidebar-inner">
              <span className="sidebar-title">
                Definições da conta
              </span>

              <nav className="settings-nav">
                {SECTIONS.map(
                  (section) => {
                    const Icon =
                      section.id ===
                        "conta"
                        ? UserRound
                        : section.id ===
                          "aparencia"
                          ? Palette
                          : section.id ===
                            "notificacoes"
                            ? Bell
                            : section.id ===
                              "seguranca"
                              ? Shield
                              : CircleHelp;

                    const active =
                      secaoAtiva ===
                      section.id;

                    return (
                      <button
                        type="button"
                        key={section.id}
                        className={`nav-item ${active
                            ? "active"
                            : ""
                          }`}
                        onClick={() =>
                          navegarParaSecao(
                            section.id,
                          )
                        }
                      >
                        <span className="nav-icon">
                          <Icon size={18} />
                        </span>

                        <span className="nav-copy">
                          <strong>
                            {
                              section.label
                            }
                          </strong>

                          <small>
                            {
                              section.description
                            }
                          </small>
                        </span>

                        {active && (
                          <ChevronRight
                            size={16}
                            className="nav-arrow"
                          />
                        )}
                      </button>
                    );
                  },
                )}
              </nav>
            </div>
          </aside>

          {/* ==================================================
              CONTEÚDO
          ================================================== */}

          <section className="settings-content">

            {/* ==================================================
                CONTA
            ================================================== */}

            <section
              id="conta"
              className="settings-card"
            >
              <SectionHeader
                icon={
                  <UserRound size={20} />
                }
                title="Informações da conta"
                description="Atualize os seus dados pessoais e mantenha o seu perfil do BookNook sempre atualizado."
                tone="blue"
              />

              <div className="account-preview">
                <div className="account-avatar">
                  {fotoUsuario ? (
                    <img
                      src={fotoUsuario}
                      alt={
                        usuario?.nome ||
                        "Foto de perfil"
                      }
                    />
                  ) : (
                    <span>
                      {getInitials(
                        usuario?.nome,
                      )}
                    </span>
                  )}
                </div>

                <div className="account-preview-copy">
                  <strong>
                    {usuario?.nome ||
                      "Utilizador"}
                  </strong>

                  <span>
                    {usuario?.email ||
                      "Sem e-mail associado"}
                  </span>
                </div>

                <button
                  type="button"
                  className="outline-button"
                  onClick={() =>
                    router.push("/perfil")
                  }
                >
                  <UserRound size={15} />
                  Ver perfil
                </button>
              </div>

              <div className="divider" />

              <div className="form-grid">
                <label className="field">
                  <span>Nome completo</span>

                  <div className="input-wrapper">
                    <UserRound
                      size={17}
                    />

                    <input
                      value={nome}
                      onChange={(event) =>
                        setNome(
                          event.target.value,
                        )
                      }
                      placeholder="Introduza o seu nome"
                      maxLength={100}
                    />
                  </div>
                </label>

                <label className="field">
                  <span>
                    Endereço de e-mail
                  </span>

                  <div className="input-wrapper">
                    <Mail size={17} />

                    <input
                      type="email"
                      value={email}
                      onChange={(event) =>
                        setEmail(
                          event.target.value,
                        )
                      }
                      placeholder="seuemail@exemplo.com"
                    />
                  </div>
                </label>
              </div>

              <label className="field">
                <span>
                  Biografia
                </span>

                <textarea
                  value={bio}
                  onChange={(event) =>
                    setBio(
                      event.target.value,
                    )
                  }
                  placeholder="Conte um pouco sobre si, os seus livros favoritos e os seus hábitos de leitura."
                  maxLength={300}
                />

                <small className="character-count">
                  {bio.length}/300 caracteres
                </small>
              </label>

              <div className="card-footer">
                <div className="footer-note">
                  <Check size={15} />

                  <span>
                    As alterações serão
                    associadas à sua conta
                    quando forem guardadas.
                  </span>
                </div>

                <button
                  type="button"
                  className="primary-button"
                  onClick={salvarPerfil}
                  disabled={salvando}
                >
                  {salvando ? (
                    <>
                      <span className="button-spinner" />
                      A guardar...
                    </>
                  ) : (
                    <>
                      <Save size={17} />
                      Guardar alterações
                    </>
                  )}
                </button>
              </div>
            </section>

            {/* ==================================================
                APARÊNCIA
            ================================================== */}

            <section
              id="aparencia"
              className="settings-card"
            >
              <SectionHeader
                icon={
                  <Palette size={20} />
                }
                title="Aparência"
                description="Escolha o modo de apresentação que proporciona a melhor experiência para si."
                tone="purple"
              />

              <div className="theme-options">
                <ThemeOption
                  icon={<Sun size={22} />}
                  title="Claro"
                  description="Interface clara e luminosa"
                  value="light"
                  selected={
                    temaMontado &&
                    theme === "light"
                  }
                  preview="light"
                  onClick={() =>
                    selecionarTema(
                      "light",
                    )
                  }
                />

                <ThemeOption
                  icon={<Moon size={22} />}
                  title="Escuro"
                  description="Interface escura e confortável"
                  value="dark"
                  selected={
                    temaMontado &&
                    theme === "dark"
                  }
                  preview="dark"
                  onClick={() =>
                    selecionarTema(
                      "dark",
                    )
                  }
                />

                <ThemeOption
                  icon={
                    <Laptop size={22} />
                  }
                  title="Sistema"
                  description="Acompanhar o tema do dispositivo"
                  value="system"
                  selected={
                    temaMontado &&
                    theme === "system"
                  }
                  preview="system"
                  onClick={() =>
                    selecionarTema(
                      "system",
                    )
                  }
                />
              </div>

              {temaMontado && (
                <div className="theme-status">
                  <span className="status-dot" />

                  <span>
                    Tema atualmente utilizado:
                    {" "}
                    <strong>
                      {theme === "system"
                        ? `Sistema (${temaReal === "dark" ? "escuro" : "claro"})`
                        : temaReal ===
                          "dark"
                          ? "Escuro"
                          : "Claro"}
                    </strong>
                  </span>
                </div>
              )}
            </section>

            {/* ==================================================
                NOTIFICAÇÕES
            ================================================== */}

            <section
              id="notificacoes"
              className="settings-card"
            >
              <SectionHeader
                icon={
                  <Bell size={20} />
                }
                title="Notificações"
                description="Controle os avisos que pretende receber sobre atividades e interações da comunidade."
                tone="orange"
              />

              <div className="switch-list">
                <SettingSwitch
                  title="Notificações"
                  description="Ativar ou desativar as notificações da sua conta."
                  checked={notificacoes}
                  onChange={
                    alterarNotificacoes
                  }
                />

                <SettingSwitch
                  title="Curtidas"
                  description="Receber avisos quando alguém gostar ou reagir às suas publicações."
                  checked={
                    notificacoesCurtidas &&
                    notificacoes
                  }
                  disabled={!notificacoes}
                  onChange={
                    alterarCurtidas
                  }
                />

                <SettingSwitch
                  title="Comentários"
                  description="Receber avisos quando alguém comentar nas suas publicações ou interagir com elas."
                  checked={
                    notificacoesComentarios &&
                    notificacoes
                  }
                  disabled={!notificacoes}
                  onChange={
                    alterarComentarios
                  }
                />

                <SettingSwitch
                  title="Atividade de leitores"
                  description="Receber atualizações relacionadas com seguidores e outras atividades da comunidade."
                  checked={
                    notificacoesSeguidores &&
                    notificacoes
                  }
                  disabled={!notificacoes}
                  onChange={
                    alterarSeguidores
                  }
                />
              </div>

              <div className="settings-info-box">
                <Bell size={17} />

                <span>
                  As suas preferências de
                  notificações são guardadas
                  neste dispositivo para
                  manter as suas escolhas.
                </span>
              </div>
            </section>

            {/* ==================================================
                SEGURANÇA
            ================================================== */}

            <section
              id="seguranca"
              className="settings-card"
            >
              <SectionHeader
                icon={
                  <Shield size={20} />
                }
                title="Segurança"
                description="Consulte o estado da sua conta e as informações relacionadas com a sessão atual."
                tone="green"
              />

              <div className="security-list">
                <div className="security-row">
                  <div className="security-icon">
                    <Lock size={19} />
                  </div>

                  <div className="security-copy">
                    <strong>
                      Palavra-passe
                    </strong>

                    <span>
                      Por motivos de
                      segurança, a sua
                      palavra-passe nunca é
                      apresentada nesta
                      página.
                    </span>
                  </div>

                  <button
                    type="button"
                    className="outline-button"
                    onClick={() =>
                      router.push(
                        "/perfil",
                      )
                    }
                  >
                    <UserRound size={15} />
                    Ver conta
                    <ChevronRight
                      size={15}
                    />
                  </button>
                </div>

                <div className="security-row">
                  <div className="security-icon">
                    <Mail size={19} />
                  </div>

                  <div className="security-copy">
                    <strong>
                      E-mail da conta
                    </strong>

                    <span>
                      {usuario?.email ||
                        "E-mail não disponível"}
                    </span>
                  </div>

                  <span className="account-badge">
                    <Check size={13} />
                    Conta ativa
                  </span>
                </div>

                <div className="security-row last">
                  <div className="security-icon">
                    <Shield size={19} />
                  </div>

                  <div className="security-copy">
                    <strong>
                      Sessão atual
                    </strong>

                    <span>
                      A sessão encontra-se
                      ativa neste
                      dispositivo.
                    </span>
                  </div>

                  <span className="session-badge">
                    Ativa
                  </span>
                </div>
              </div>
            </section>

            {/* ==================================================
                AJUDA
            ================================================== */}

            <section
              id="ajuda"
              className="settings-card"
            >
              <SectionHeader
                icon={
                  <CircleHelp size={20} />
                }
                title="Ajuda e informações"
                description="Encontre informações úteis para conhecer melhor o BookNook e utilizar as principais funcionalidades."
                tone="slate"
              />

              <div className="help-grid">
                <button
                  type="button"
                  className="help-card help-card-button"
                  onClick={() =>
                    router.push("/livros")
                  }
                >
                  <div className="help-card-icon">
                    <CircleHelp size={19} />
                  </div>

                  <div>
                    <strong>
                      Descobrir livros
                    </strong>

                    <p>
                      Explore livros,
                      encontre novas
                      leituras e descubra
                      conteúdos partilhados
                      pela comunidade.
                    </p>
                  </div>

                  <ChevronRight
                    size={17}
                    className="help-arrow"
                  />
                </button>

                <button
                  type="button"
                  className="help-card help-card-button"
                  onClick={() =>
                    router.push("/criticas")
                  }
                >
                  <div className="help-card-icon">
                    <Palette size={19} />
                  </div>

                  <div>
                    <strong>
                      Críticas e leituras
                    </strong>

                    <p>
                      Consulte críticas,
                      acompanhe leituras e
                      partilhe as suas
                      opiniões sobre livros.
                    </p>
                  </div>

                  <ChevronRight
                    size={17}
                    className="help-arrow"
                  />
                </button>

                <button
                  type="button"
                  className="help-card help-card-button"
                  onClick={() =>
                    router.push("/usuarios")
                  }
                >
                  <div className="help-card-icon">
                    <UserRound size={19} />
                  </div>

                  <div>
                    <strong>
                      Comunidade
                    </strong>

                    <p>
                      Conheça outros
                      leitores e acompanhe
                      a atividade da
                      comunidade BookNook.
                    </p>
                  </div>

                  <ChevronRight
                    size={17}
                    className="help-arrow"
                  />
                </button>

                <button
                  type="button"
                  className="help-card help-card-button"
                  onClick={() =>
                    router.push("/perfil")
                  }
                >
                  <div className="help-card-icon">
                    <Shield size={19} />
                  </div>

                  <div>
                    <strong>
                      O seu perfil
                    </strong>

                    <p>
                      Consulte e personalize
                      as informações
                      apresentadas no seu
                      perfil de leitor.
                    </p>
                  </div>

                  <ChevronRight
                    size={17}
                    className="help-arrow"
                  />
                </button>
              </div>

              <div className="about-footer">
                <span>
                  BookNook
                </span>

                <span>
                  Rede social para leitores
                </span>
              </div>
            </section>

            {/* ==================================================
                TERMINAR SESSÃO
            ================================================== */}

            <section className="danger-card">
              <div className="danger-content">
                <div className="danger-icon">
                  <LogOut size={20} />
                </div>

                <div className="danger-copy">
                  <h2>
                    Terminar sessão
                  </h2>

                  <p>
                    Termine a sessão neste
                    dispositivo. Os dados
                    associados à sua conta
                    permanecem guardados.
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="logout-button"
                onClick={sair}
                disabled={saindo}
              >
                {saindo ? (
                  <>
                    <span className="button-spinner danger-spinner" />
                    A terminar...
                  </>
                ) : (
                  <>
                    <LogOut size={17} />
                    Terminar sessão
                  </>
                )}
              </button>
            </section>
          </section>
        </div>
      </div>

      {/* ==================================================
          TOAST
      ================================================== */}

      {modal && (
        <div
          className={`toast ${modal === "success"
              ? "toast-success"
              : "toast-error"
            }`}
        >
          <div className="toast-icon">
            {modal === "success" ? (
              <Check size={17} />
            ) : (
              <X size={17} />
            )}
          </div>

          <span>{mensagem}</span>

          <button
            type="button"
            onClick={() =>
              setModal(null)
            }
            aria-label="Fechar mensagem"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* ==================================================
          ESTILOS
      ================================================== */}

      <style jsx>{`
        .settings-page {
          --settings-bg: #f0f2f5;
          --settings-card: #ffffff;
          --settings-text: #1c1e21;
          --settings-muted: #65676b;
          --settings-border: #dddfe2;
          --settings-input: #f0f2f5;
          --settings-hover: #f2f3f5;
          --settings-shadow:
            0 2px 8px rgba(0, 0, 0, 0.07);

          min-height: 100vh;
          padding: 32px 24px 70px;
          background: var(--settings-bg);
          color: var(--settings-text);
          transition:
            background 0.25s ease,
            color 0.25s ease;
        }

        .settings-page.is-dark {
          --settings-bg: #18191a;
          --settings-card: #242526;
          --settings-text: #e4e6eb;
          --settings-muted: #b0b3b8;
          --settings-border: #3e4042;
          --settings-input: #3a3b3c;
          --settings-hover: #303031;
          --settings-shadow:
            0 2px 10px rgba(0, 0, 0, 0.25);
        }

        .settings-shell {
          width: min(1180px, 100%);
          margin: 0 auto;
        }

        /* HEADER */

        .settings-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 28px;
          margin-bottom: 26px;
        }

        .header-main {
          display: flex;
          align-items: flex-start;
          gap: 15px;
          min-width: 0;
        }

        .header-icon {
          width: 48px;
          height: 48px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 48px;
          border-radius: 50%;
          background: #e7f3ff;
          color: #1877f2;
        }

        .is-dark .header-icon {
          background: #263a50;
        }

        .header-copy {
          min-width: 0;
        }

        .header-eyebrow {
          display: block;
          margin-bottom: 5px;
          color: #1877f2;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.14em;
        }

        .settings-header h1 {
          margin: 0;
          font-size: 28px;
          line-height: 1.2;
          letter-spacing: -0.025em;
        }

        .settings-header p {
          max-width: 610px;
          margin: 8px 0 0;
          color: var(--settings-muted);
          font-size: 13px;
          line-height: 1.65;
          text-align: justify;
        }

        /* PERFIL */

        .profile-shortcut {
          display: flex;
          align-items: center;
          gap: 11px;
          min-width: 250px;
          padding: 9px 11px;
          border: 1px solid var(--settings-border);
          border-radius: 12px;
          background: var(--settings-card);
          color: var(--settings-text);
          cursor: pointer;
          text-align: left;
          box-shadow: var(--settings-shadow);
          transition:
            transform 0.2s ease,
            border-color 0.2s ease,
            background 0.2s ease;
        }

        .profile-shortcut:hover {
          border-color: #1877f2;
          transform: translateY(-1px);
        }

        .shortcut-avatar {
          width: 42px;
          height: 42px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 42px;
          overflow: hidden;
          border-radius: 50%;
          background: #e7f3ff;
          color: #1877f2;
          font-size: 13px;
          font-weight: 800;
        }

        .shortcut-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .shortcut-info {
          display: flex;
          flex: 1;
          min-width: 0;
          flex-direction: column;
          gap: 4px;
        }

        .shortcut-info strong {
          overflow: hidden;
          font-size: 13px;
          line-height: 1.25;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .shortcut-info span {
          color: var(--settings-muted);
          font-size: 11px;
          line-height: 1.3;
        }

        /* LAYOUT */

        .settings-layout {
          display: grid;
          grid-template-columns: 250px minmax(0, 1fr);
          gap: 22px;
          align-items: start;
        }

        .settings-sidebar {
          position: sticky;
          top: 20px;
          min-width: 0;
        }

        .sidebar-inner {
          padding: 9px;
          border: 1px solid var(--settings-border);
          border-radius: 14px;
          background: var(--settings-card);
          box-shadow: var(--settings-shadow);
        }

        .sidebar-title {
          display: block;
          padding: 9px 11px 10px;
          color: var(--settings-muted);
          font-size: 11px;
          font-weight: 700;
          line-height: 1.4;
        }

        .settings-nav {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .nav-item {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 9px;
          border: 0;
          border-radius: 10px;
          background: transparent;
          color: var(--settings-muted);
          cursor: pointer;
          text-align: left;
          transition:
            background 0.18s ease,
            color 0.18s ease,
            transform 0.18s ease;
        }

        .nav-item:hover {
          background: var(--settings-hover);
          color: var(--settings-text);
        }

        .nav-item.active {
          background: #e7f3ff;
          color: #1877f2;
        }

        .is-dark .nav-item.active {
          background: #263a50;
        }

        .nav-icon {
          width: 36px;
          height: 36px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 36px;
          border-radius: 50%;
          background: var(--settings-input);
        }

        .nav-item.active .nav-icon {
          background: #1877f2;
          color: #ffffff;
        }

        .nav-copy {
          display: flex;
          flex: 1;
          min-width: 0;
          flex-direction: column;
          gap: 4px;
        }

        .nav-copy strong {
          font-size: 12px;
          line-height: 1.25;
        }

        .nav-copy small {
          color: var(--settings-muted);
          font-size: 10px;
          line-height: 1.45;
          text-align: justify;
        }

        .nav-item.active .nav-copy small {
          color: #1877f2;
        }

        .nav-arrow {
          flex: 0 0 auto;
        }

        /* CONTEÚDO */

        .settings-content {
          display: flex;
          min-width: 0;
          flex-direction: column;
          gap: 17px;
        }

        .settings-card,
        .danger-card {
          scroll-margin-top: 25px;
          border: 1px solid var(--settings-border);
          border-radius: 14px;
          background: var(--settings-card);
          box-shadow: var(--settings-shadow);
        }

        .settings-card {
          padding: 24px;
        }

        /* HEADERS DAS SECÇÕES */

        .card-heading {
          display: flex;
          align-items: flex-start;
          gap: 13px;
          margin-bottom: 23px;
        }

        .heading-icon {
          width: 42px;
          height: 42px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 42px;
          border-radius: 50%;
        }

        .heading-icon.blue {
          background: #e7f3ff;
          color: #1877f2;
        }

        .heading-icon.purple {
          background: #f0e9ff;
          color: #7c3aed;
        }

        .heading-icon.orange {
          background: #fff1e6;
          color: #ea580c;
        }

        .heading-icon.green {
          background: #e8f7ee;
          color: #16a34a;
        }

        .heading-icon.slate {
          background: var(--settings-input);
          color: var(--settings-muted);
        }

        .is-dark .heading-icon.blue {
          background: #263a50;
        }

        .is-dark .heading-icon.purple {
          background: #352950;
        }

        .is-dark .heading-icon.orange {
          background: #432d20;
        }

        .is-dark .heading-icon.green {
          background: #213b2b;
        }

        .card-heading > div:last-child {
          min-width: 0;
          flex: 1;
        }

        .card-heading h2 {
          margin: 0;
          font-size: 17px;
          line-height: 1.3;
          letter-spacing: -0.015em;
        }

        .card-heading p {
          max-width: 700px;
          margin: 7px 0 0;
          color: var(--settings-muted);
          font-size: 12px;
          line-height: 1.65;
          text-align: justify;
        }

        /* CONTA */

        .account-preview {
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 14px;
          border-radius: 11px;
          background: var(--settings-input);
        }

        .account-avatar {
          width: 50px;
          height: 50px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 50px;
          overflow: hidden;
          border-radius: 50%;
          background: #1877f2;
          color: #ffffff;
          font-size: 15px;
          font-weight: 800;
        }

        .account-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .account-preview-copy {
          display: flex;
          flex: 1;
          min-width: 0;
          flex-direction: column;
          gap: 5px;
        }

        .account-preview-copy strong {
          overflow: hidden;
          font-size: 14px;
          line-height: 1.3;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .account-preview-copy span {
          overflow: hidden;
          color: var(--settings-muted);
          font-size: 11px;
          line-height: 1.4;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .divider {
          height: 1px;
          margin: 23px 0;
          background: var(--settings-border);
        }

        .form-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 17px;
        }

        .field {
          display: block;
          margin-bottom: 19px;
        }

        .field > span {
          display: block;
          margin-bottom: 8px;
          font-size: 12px;
          font-weight: 700;
          line-height: 1.4;
        }

        .input-wrapper {
          min-height: 44px;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 0 12px;
          border: 1px solid var(--settings-border);
          border-radius: 9px;
          background: var(--settings-input);
          color: var(--settings-muted);
          transition:
            border-color 0.18s ease,
            box-shadow 0.18s ease;
        }

        .input-wrapper:focus-within {
          border-color: #1877f2;
          box-shadow:
            0 0 0 3px
            rgba(24, 119, 242, 0.12);
        }

        input,
        textarea {
          width: 100%;
          border: 0;
          outline: 0;
          background: transparent;
          color: var(--settings-text);
          font-family: inherit;
          font-size: 13px;
        }

        input::placeholder,
        textarea::placeholder {
          color: var(--settings-muted);
          opacity: 0.72;
        }

        textarea {
          min-height: 105px;
          padding: 12px;
          resize: vertical;
          border: 1px solid var(--settings-border);
          border-radius: 9px;
          background: var(--settings-input);
          line-height: 1.65;
          text-align: justify;
          transition:
            border-color 0.18s ease,
            box-shadow 0.18s ease;
        }

        textarea:focus {
          border-color: #1877f2;
          box-shadow:
            0 0 0 3px
            rgba(24, 119, 242, 0.12);
        }

        .character-count {
          display: block;
          margin-top: 6px;
          color: var(--settings-muted);
          font-size: 10px;
          line-height: 1.4;
          text-align: right;
        }

        .card-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
        }

        .footer-note {
          display: flex;
          align-items: flex-start;
          gap: 7px;
          max-width: 450px;
          color: var(--settings-muted);
          font-size: 11px;
          line-height: 1.55;
          text-align: justify;
        }

        .footer-note svg {
          flex: 0 0 auto;
          margin-top: 2px;
          color: #16a34a;
        }

        /* BOTÕES */

        .primary-button,
        .outline-button,
        .logout-button {
          min-height: 40px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 0 15px;
          border-radius: 8px;
          font-family: inherit;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          transition:
            transform 0.18s ease,
            background 0.18s ease,
            border-color 0.18s ease,
            color 0.18s ease;
        }

        .primary-button {
          border: 0;
          background: #1877f2;
          color: #ffffff;
        }

        .primary-button:hover:not(:disabled) {
          background: #166fe5;
          transform: translateY(-1px);
        }

        .outline-button {
          border: 1px solid var(--settings-border);
          background: var(--settings-card);
          color: var(--settings-text);
          white-space: nowrap;
        }

        .outline-button:hover {
          border-color: #1877f2;
          color: #1877f2;
        }

        button:disabled {
          cursor: not-allowed;
          opacity: 0.55;
        }

        .button-spinner {
          width: 14px;
          height: 14px;
          border: 2px solid
            rgba(255, 255, 255, 0.35);
          border-top-color: #ffffff;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }

        /* APARÊNCIA */

        .theme-options {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 13px;
        }

        .theme-option {
          position: relative;
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
          padding: 14px;
          border: 1px solid var(--settings-border);
          border-radius: 10px;
          background: var(--settings-card);
          color: var(--settings-text);
          cursor: pointer;
          text-align: left;
          transition:
            border-color 0.18s ease,
            transform 0.18s ease,
            background 0.18s ease;
        }

        .theme-option:hover {
          border-color: #1877f2;
          transform: translateY(-1px);
        }

        .theme-option.selected {
          border-color: #1877f2;
          background: #e7f3ff;
        }

        .is-dark .theme-option.selected {
          background: #263a50;
        }

        .theme-preview {
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 40px;
          border-radius: 10px;
        }

        .light-preview {
          background: #fff7e6;
          color: #f59e0b;
        }

        .dark-preview {
          background: #1f2937;
          color: #dbeafe;
        }

        .system-preview {
          background: #e7f3ff;
          color: #1877f2;
        }

        .theme-copy {
          display: flex;
          min-width: 0;
          flex-direction: column;
          gap: 5px;
        }

        .theme-copy strong {
          font-size: 12px;
          line-height: 1.3;
        }

        .theme-copy span {
          color: var(--settings-muted);
          font-size: 10px;
          line-height: 1.5;
          text-align: justify;
        }

        .theme-check {
          position: absolute;
          top: 8px;
          right: 8px;
          width: 20px;
          height: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: #1877f2;
          color: #ffffff;
        }

        .theme-status {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 16px;
          color: var(--settings-muted);
          font-size: 11px;
          line-height: 1.5;
        }

        .status-dot {
          width: 7px;
          height: 7px;
          flex: 0 0 7px;
          border-radius: 50%;
          background: #16a34a;
        }

        /* SWITCHES */

        .switch-list {
          display: flex;
          flex-direction: column;
        }

        .switch-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          padding: 17px 0;
          border-bottom: 1px solid
            var(--settings-border);
        }

        .switch-row:first-child {
          padding-top: 0;
        }

        .switch-row:last-child {
          padding-bottom: 0;
          border-bottom: 0;
        }

        .switch-info {
          min-width: 0;
          flex: 1;
        }

        .switch-info strong {
          display: block;
          margin-bottom: 6px;
          font-size: 13px;
          line-height: 1.3;
        }

        .switch-info span {
          display: block;
          max-width: 650px;
          color: var(--settings-muted);
          font-size: 11px;
          line-height: 1.6;
          text-align: justify;
        }

        .switch {
          position: relative;
          width: 44px;
          height: 25px;
          padding: 0;
          flex: 0 0 44px;
          border: 0;
          border-radius: 20px;
          background: #ccd0d5;
          cursor: pointer;
          transition: background 0.2s ease;
        }

        .switch.on {
          background: #1877f2;
        }

        .switch.disabled {
          cursor: not-allowed;
          opacity: 0.4;
        }

        .switch-knob {
          position: absolute;
          top: 3px;
          left: 3px;
          width: 19px;
          height: 19px;
          border-radius: 50%;
          background: #ffffff;
          box-shadow:
            0 1px 3px
            rgba(0, 0, 0, 0.25);
          transition:
            transform 0.2s ease;
        }

        .switch.on .switch-knob {
          transform: translateX(19px);
        }

        .settings-info-box {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          margin-top: 19px;
          padding: 12px 13px;
          border-radius: 9px;
          background: var(--settings-input);
          color: var(--settings-muted);
          font-size: 11px;
          line-height: 1.55;
          text-align: justify;
        }

        .settings-info-box svg {
          flex: 0 0 auto;
          margin-top: 1px;
          color: #1877f2;
        }

        /* SEGURANÇA */

        .security-list {
          display: flex;
          flex-direction: column;
        }

        .security-row {
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 16px 0;
          border-bottom: 1px solid
            var(--settings-border);
        }

        .security-row:first-child {
          padding-top: 0;
        }

        .security-row.last {
          padding-bottom: 0;
          border-bottom: 0;
        }

        .security-icon {
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 40px;
          border-radius: 50%;
          background: var(--settings-input);
          color: var(--settings-muted);
        }

        .security-copy {
          display: flex;
          flex: 1;
          min-width: 0;
          flex-direction: column;
          gap: 5px;
        }

        .security-copy strong {
          font-size: 12px;
          line-height: 1.3;
        }

        .security-copy span {
          max-width: 620px;
          color: var(--settings-muted);
          font-size: 11px;
          line-height: 1.6;
          text-align: justify;
        }

        .account-badge,
        .session-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          padding: 6px 9px;
          border-radius: 20px;
          font-size: 10px;
          font-weight: 700;
          white-space: nowrap;
        }

        .account-badge {
          background: #e8f7ee;
          color: #15803d;
        }

        .session-badge {
          background: #e7f3ff;
          color: #1877f2;
        }

        .is-dark .account-badge {
          background: #213b2b;
        }

        .is-dark .session-badge {
          background: #263a50;
        }

        /* AJUDA */

        .help-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 13px;
        }

        .help-card {
          position: relative;
          display: flex;
          align-items: flex-start;
          gap: 12px;
          min-width: 0;
          padding: 15px;
          border-radius: 10px;
          background: var(--settings-input);
        }

        .help-card-button {
          width: 100%;
          border: 0;
          color: var(--settings-text);
          cursor: pointer;
          text-align: left;
          font-family: inherit;
          transition:
            transform 0.18s ease,
            background 0.18s ease;
        }

        .help-card-button:hover {
          transform: translateY(-1px);
          background: var(--settings-hover);
        }

        .help-card-icon {
          width: 35px;
          height: 35px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 35px;
          border-radius: 50%;
          background: #1877f2;
          color: #ffffff;
        }

        .help-card > div:nth-child(2) {
          min-width: 0;
          padding-right: 22px;
        }

        .help-card strong {
          display: block;
          font-size: 12px;
          line-height: 1.35;
        }

        .help-card p {
          margin: 7px 0 0;
          color: var(--settings-muted);
          font-size: 11px;
          line-height: 1.65;
          text-align: justify;
        }

        .help-arrow {
          position: absolute;
          top: 17px;
          right: 14px;
          color: var(--settings-muted);
        }

        .about-footer {
          display: flex;
          justify-content: space-between;
          gap: 20px;
          margin-top: 18px;
          padding-top: 15px;
          border-top: 1px solid
            var(--settings-border);
          color: var(--settings-muted);
          font-size: 10px;
          line-height: 1.5;
        }

        .about-footer span:first-child {
          font-weight: 800;
          color: #1877f2;
        }

        /* SAIR */

        .danger-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 22px;
          padding: 20px 24px;
          border-color: #f1b8b8;
        }

        .danger-content {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          min-width: 0;
        }

        .danger-icon {
          width: 41px;
          height: 41px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 41px;
          border-radius: 50%;
          background: #ffebe9;
          color: #dc2626;
        }

        .is-dark .danger-icon {
          background: #422426;
        }

        .danger-copy {
          min-width: 0;
        }

        .danger-card h2 {
          margin: 0;
          color: #dc2626;
          font-size: 14px;
          line-height: 1.3;
        }

        .danger-card p {
          max-width: 580px;
          margin: 7px 0 0;
          color: var(--settings-muted);
          font-size: 11px;
          line-height: 1.6;
          text-align: justify;
        }

        .logout-button {
          border: 0;
          background: #dc2626;
          color: #ffffff;
          white-space: nowrap;
        }

        .logout-button:hover:not(:disabled) {
          background: #b91c1c;
          transform: translateY(-1px);
        }

        .danger-spinner {
          border-color: rgba(255, 255, 255, 0.3);
          border-top-color: #ffffff;
        }

        /* TOAST */

        .toast {
          position: fixed;
          z-index: 1000;
          right: 22px;
          bottom: 22px;
          width: min(400px, calc(100vw - 30px));
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 13px;
          border: 1px solid var(--settings-border);
          border-radius: 11px;
          background: var(--settings-card);
          color: var(--settings-text);
          box-shadow:
            0 14px 40px
            rgba(0, 0, 0, 0.18);
          animation: toastIn 0.22s ease;
        }

        .toast-icon {
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 32px;
          border-radius: 50%;
        }

        .toast-success .toast-icon {
          background: #e8f7ee;
          color: #16a34a;
        }

        .toast-error .toast-icon {
          background: #ffebe9;
          color: #dc2626;
        }

        .toast > span {
          flex: 1;
          font-size: 12px;
          font-weight: 600;
          line-height: 1.55;
          text-align: justify;
        }

        .toast > button {
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 28px;
          border: 0;
          border-radius: 50%;
          background: transparent;
          color: var(--settings-muted);
          cursor: pointer;
        }

        .toast > button:hover {
          background: var(--settings-hover);
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes toastIn {
          from {
            opacity: 0;
            transform: translateY(8px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* TABLET */

        @media (max-width: 950px) {
          .settings-layout {
            grid-template-columns: 1fr;
          }

          .settings-sidebar {
            position: sticky;
            top: 10px;
            z-index: 20;
          }

          .sidebar-inner {
            overflow-x: auto;
            padding: 7px;
          }

          .sidebar-title {
            display: none;
          }

          .settings-nav {
            flex-direction: row;
            min-width: max-content;
          }

          .nav-item {
            width: auto;
            min-width: 135px;
          }

          .nav-copy small,
          .nav-arrow {
            display: none;
          }

          .nav-icon {
            width: 33px;
            height: 33px;
            flex-basis: 33px;
          }
        }

        /* MOBILE */

        @media (max-width: 760px) {
          .settings-page {
            padding: 18px 12px 50px;
          }

          .settings-header {
            align-items: stretch;
            flex-direction: column;
            gap: 17px;
          }

          .settings-header h1 {
            font-size: 24px;
          }

          .settings-header p {
            max-width: none;
            line-height: 1.6;
          }

          .profile-shortcut {
            width: 100%;
            min-width: 0;
          }

          .settings-card {
            padding: 18px;
          }

          .card-heading {
            margin-bottom: 20px;
          }

          .form-grid,
          .help-grid,
          .theme-options {
            grid-template-columns: 1fr;
          }

          .card-footer {
            align-items: stretch;
            flex-direction: column;
          }

          .primary-button {
            width: 100%;
          }

          .theme-option {
            width: 100%;
          }

          .security-row {
            align-items: flex-start;
            flex-wrap: wrap;
          }

          .security-row .outline-button,
          .account-badge,
          .session-badge {
            margin-left: 53px;
          }

          .danger-card {
            align-items: stretch;
            flex-direction: column;
          }

          .logout-button {
            width: 100%;
          }

          .danger-content {
            align-items: flex-start;
          }

          .help-card p {
            text-align: left;
          }
        }

        @media (max-width: 480px) {
          .settings-page {
            padding-right: 8px;
            padding-left: 8px;
          }

          .header-main {
            align-items: flex-start;
          }

          .header-icon {
            width: 43px;
            height: 43px;
            flex-basis: 43px;
          }

          .settings-header p {
            font-size: 12px;
          }

          .settings-card {
            border-radius: 11px;
          }

          .settings-sidebar {
            top: 5px;
          }

          .nav-item {
            min-width: 110px;
            padding: 7px;
          }

          .nav-copy strong {
            font-size: 11px;
          }

          .account-preview {
            flex-wrap: wrap;
          }

          .account-preview .outline-button {
            width: 100%;
          }

          .footer-note {
            align-items: flex-start;
          }

          .about-footer {
            align-items: flex-start;
            flex-direction: column;
            gap: 5px;
          }

          .toast {
            right: 10px;
            bottom: 10px;
            left: 10px;
            width: auto;
          }

          .card-heading p,
          .switch-info span,
          .security-copy span,
          .danger-card p {
            text-align: left;
          }
        }
      `}</style>
    </main>
  );
}

/* ==========================================================
   CABEÇALHO DAS SECÇÕES
========================================================== */

function SectionHeader({
  icon,
  title,
  description,
  tone,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  tone:
  | "blue"
  | "purple"
  | "orange"
  | "green"
  | "slate";
}) {
  return (
    <div className="card-heading">
      <div
        className={`heading-icon ${tone}`}
      >
        {icon}
      </div>

      <div>
        <h2>{title}</h2>

        <p>{description}</p>
      </div>
    </div>
  );
}

/* ==========================================================
   OPÇÃO DE TEMA
========================================================== */

function ThemeOption({
  icon,
  title,
  description,
  value,
  selected,
  preview,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  value: "light" | "dark" | "system";
  selected: boolean;
  preview:
  | "light"
  | "dark"
  | "system";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`theme-option ${selected ? "selected" : ""
        }`}
      onClick={onClick}
      aria-pressed={selected}
      data-theme={value}
    >
      <div
        className={`theme-preview ${preview}-preview`}
      >
        {icon}
      </div>

      <div className="theme-copy">
        <strong>{title}</strong>

        <span>{description}</span>
      </div>

      {selected && (
        <span className="theme-check">
          <Check size={13} />
        </span>
      )}
    </button>
  );
}

/* ==========================================================
   SWITCH DE CONFIGURAÇÃO
========================================================== */

interface SettingSwitchProps {
  title: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}

function SettingSwitch({
  title,
  description,
  checked,
  disabled = false,
  onChange,
}: SettingSwitchProps) {
  return (
    <div className="switch-row">
      <div className="switch-info">
        <strong>{title}</strong>

        <span>{description}</span>
      </div>

      <button
        type="button"
        className={`switch ${checked ? "on" : ""
          } ${disabled ? "disabled" : ""
          }`}
        disabled={disabled}
        onClick={() =>
          onChange(!checked)
        }
        aria-label={`${title}: ${checked
            ? "ativado"
            : "desativado"
          }`}
        aria-pressed={checked}
      >
        <span className="switch-knob" />
      </button>
    </div>
  );
}
