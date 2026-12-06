import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { Link, useNavigate } from "react-router-dom";
import { api, setCsrf } from "./api";
import { isNative, nativeSession } from "./native";
import { useStore } from "./store";
import { ErrorBox } from "./ui";
import type { Session } from "./types";
const loginSchema = z.object({
  identifier: z.string().trim().email("Introduce tu correo electrónico."),
  password: z.string().min(1, "Introduce tu contraseña."),
});
export function Login() {
  const navigate = useNavigate(),
    store = useStore(),
    [error, setError] = useState<unknown>(null),
    [busy, setBusy] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });
  return (
    <section className="auth-layout">
      <div className="auth-story">
        <p className="eyebrow">TU PANADERÍA, MÁS CERCA</p>
        <h1>
          Qué bueno
          <br />
          verte de nuevo.
        </h1>
        <p>Guarda tus favoritos del día en el carrito y sigue cada paso de tu pedido.</p>
        <span className="auth-emblem" aria-hidden="true">
          B
        </span>
      </div>
      <div className="auth-form">
        <p className="eyebrow">BIENVENIDO A BARRIOS</p>
        <h2>Iniciar sesión</h2>
        <form
          onSubmit={handleSubmit(async (values) => {
            setBusy(true);
            setError(null);
            try {
              const session = await api<Session>("auth/web/login", {
                method: "POST",
                body: values,
              });
              setCsrf(session.csrfToken);
              await store.refresh();
              navigate(
                session.role === "CLIENTE"
                  ? store.cart.items.length
                    ? "/carrito"
                    : "/cuenta"
                  : "/experiencia",
              );
            } catch (e) {
              setError(e);
            } finally {
              setBusy(false);
            }
          })}
          noValidate
        >
          <label>
            Correo electrónico
            <input
              type="email"
              autoComplete="username"
              {...register("identifier")}
              aria-invalid={!!errors.identifier}
            />
            {errors.identifier && (
              <small className="field-error">{errors.identifier.message}</small>
            )}
          </label>
          <label>
            Contraseña
            <input
              type="password"
              autoComplete="current-password"
              {...register("password")}
              aria-invalid={!!errors.password}
            />
            {errors.password && <small className="field-error">{errors.password.message}</small>}
          </label>
          <ErrorBox error={error} />
          <button disabled={busy} className="button primary full">
            {busy ? "Iniciando sesión…" : "Entrar a mi cuenta"}
          </button>
        </form>
        <Link to="/recuperar" className="text-button">
          Olvidé mi contraseña
        </Link>
        <p>
          ¿Es tu primera visita? <Link to="/registro">Crear una cuenta</Link>
        </p>
        <p className="fine-print">
          El acceso habitual utiliza tu contraseña. Google permite verificar la identidad al
          registrar o recuperar tu cuenta.
        </p>
      </div>
    </section>
  );
}
export function Experience() {
  const store = useStore(),
    navigate = useNavigate(),
    [siteId, setSite] = useState(store.context?.siteId ?? ""),
    [error, setError] = useState<unknown>(null);
  if (!store.session)
    return (
      <section className="page-section">
        <h1>Elige tu experiencia</h1>
        <Link to="/acceso">Iniciar sesión</Link>
      </section>
    );
  return (
    <section className="page-section">
      <p className="eyebrow">HOLA, {store.session.user.name}</p>
      <h1>¿Qué hacemos hoy?</h1>
      <div className="experience-grid">
        <article className="panel">
          <span className="big-icon">♧</span>
          <h2>Quiero comprar</h2>
          <p>Consulta productos, realiza un pedido y sigue su preparación.</p>
          <button
            className="button primary"
            onClick={async () => {
              try {
                await store.choose("CLIENTE");
                navigate("/catalogo");
              } catch (e) {
                setError(e);
              }
            }}
          >
            Entrar como cliente
          </button>
        </article>
        {store.session.role !== "CLIENTE" && (
          <article className="panel">
            <span className="big-icon">⌘</span>
            <h2>Voy a trabajar</h2>
            <p>Gestiona las operaciones de una sede autorizada.</p>
            <label>
              Sede de trabajo
              <select value={siteId} onChange={(e) => setSite(e.target.value)}>
                <option value="">Selecciona una sede</option>
                {store.sites
                  .filter(
                    (s) =>
                      store.session!.role === "ADMINISTRADOR" ||
                      store.session!.user.siteIds.includes(s.id),
                  )
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </select>
            </label>
            <button
              disabled={!siteId}
              className="button primary"
              onClick={async () => {
                try {
                  await store.choose("TRABAJO", siteId);
                  navigate("/gestion");
                } catch (e) {
                  setError(e);
                }
              }}
            >
              Entrar a gestión
            </button>
          </article>
        )}
      </div>
      <ErrorBox error={error} />
    </section>
  );
}
type Challenge = { id: string; nonce: string; clientId: string };
export function GoogleProof({
  purpose,
  onVerified,
}: {
  purpose: "REGISTER" | "RECOVER" | "LINK";
  onVerified: (email: string) => void;
}) {
  const [challenge, setChallenge] = useState<Challenge | null>(null),
    [error, setError] = useState<unknown>(null),
    [busy, setBusy] = useState(false),
    [password, setPassword] = useState("");
  return (
    <div className="google-proof">
      {purpose === "LINK" && (
        <label>
          Contraseña actual
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
      )}
      {!challenge ? (
        <button
          type="button"
          className="button secondary full"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError(null);
            try {
              if (isNative()) {
                const result = await nativeSession.googleProof({
                  purpose,
                  ...(purpose === "LINK" ? { currentPassword: password } : {}),
                  contextId: sessionStorage.getItem("pb_context") ?? undefined,
                });
                onVerified(result.email);
              } else
                setChallenge(
                  await api<Challenge>("auth/google/challenge", {
                    method: "POST",
                    body: { purpose },
                  }),
                );
            } catch (e) {
              setError(e);
            } finally {
              setBusy(false);
            }
          }}
        >
          Verificar identidad con Google
        </button>
      ) : (
        <GoogleOAuthProvider clientId={challenge.clientId}>
          <GoogleLogin
            nonce={challenge.nonce}
            useOneTap={false}
            onSuccess={async (result) => {
              setBusy(true);
              setError(null);
              try {
                const verified = await api<{ email: string }>("auth/google/verify", {
                  method: "POST",
                  body: {
                    challengeId: challenge.id,
                    credential: result.credential,
                    ...(purpose === "LINK" ? { currentPassword: password } : {}),
                  },
                });
                onVerified(verified.email);
              } catch (e) {
                setError(e);
                setChallenge(null);
              } finally {
                setBusy(false);
              }
            }}
            onError={() =>
              setError(
                new Error(
                  "Google no pudo completar la verificación. Revisa el origen autorizado y vuelve a intentarlo.",
                ),
              )
            }
          />
        </GoogleOAuthProvider>
      )}
      <ErrorBox error={error} />
      {busy && <p role="status">Comprobando identidad…</p>}
    </div>
  );
}
export function Registration({ recover = false }: { recover?: boolean }) {
  const navigate = useNavigate(),
    [verified, setVerified] = useState(""),
    [error, setError] = useState<unknown>(null),
    [busy, setBusy] = useState(false);
  const { register, handleSubmit, watch } = useForm<Record<string, string>>();
  const pass = watch("password", "");
  return (
    <section className="page-section narrow">
      <p className="eyebrow">{recover ? "RECUPERA TU ACCESO" : "BIENVENIDO A LA MESA"}</p>
      <h1>{recover ? "Volvamos a empezar." : "Crea tu cuenta."}</h1>
      <p>
        {recover
          ? "Verifica la cuenta de Google que vinculaste antes. Después podrás elegir una nueva contraseña."
          : "Verifica tu identidad con Google y elige las credenciales que utilizarás para entrar."}
      </p>
      {!verified ? (
        <GoogleProof purpose={recover ? "RECOVER" : "REGISTER"} onVerified={setVerified} />
      ) : (
        <>
          <p className="success-box">Identidad verificada: {verified}</p>
          <form
            onSubmit={handleSubmit(async (values) => {
              setBusy(true);
              setError(null);
              try {
                await api(recover ? "auth/recover" : "auth/register", {
                  method: "POST",
                  body: recover
                    ? { password: values.password, confirmation: values.confirmation }
                    : values,
                });
                navigate("/acceso");
              } catch (e) {
                setError(e);
              } finally {
                setBusy(false);
              }
            })}
          >
            {!recover && (
              <>
                <div className="form-grid">
                  <label>
                    Nombres
                    <input
                      autoComplete="given-name"
                      {...register("firstName", { required: true, minLength: 2 })}
                    />
                  </label>
                  <label>
                    Apellidos
                    <input
                      autoComplete="family-name"
                      {...register("lastName", { required: true, minLength: 2 })}
                    />
                  </label>
                </div>
                <label>
                  Teléfono
                  <input
                    type="tel"
                    autoComplete="tel"
                    {...register("phone", { required: true, minLength: 7 })}
                  />
                </label>
                <label>
                  Correo para iniciar sesión
                  <input
                    type="email"
                    autoComplete="email"
                    defaultValue={verified}
                    {...register("email", { required: true })}
                  />
                </label>
              </>
            )}
            {!recover && (
              <label className="check-label">
                <input type="checkbox" {...register("linkExistingClient")} />
                Vincular mi contacto comercial existente si coincide con el correo verificado,
                conservando su historial
              </label>
            )}
            <label>
              Nueva contraseña
              <input
                type="password"
                autoComplete="new-password"
                {...register("password", { required: true, minLength: 12 })}
              />
              <small>Al menos 12 caracteres.</small>
            </label>
            <label>
              Repetir contraseña
              <input
                type="password"
                autoComplete="new-password"
                {...register("confirmation", { required: true, validate: (v) => v === pass })}
              />
            </label>
            <ErrorBox error={error} />
            <p className="fine-print">
              Al continuar, consulta los <Link to="/terminos">términos</Link> y el{" "}
              <Link to="/privacidad">aviso de privacidad</Link>.
            </p>
            <button className="button primary full" disabled={busy}>
              {recover ? "Guardar nueva contraseña" : "Crear mi cuenta"}
            </button>
          </form>
        </>
      )}
      <p>
        <Link to="/acceso">Volver al acceso</Link>
      </p>
    </section>
  );
}
