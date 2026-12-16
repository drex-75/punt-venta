import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { apiFetch, login } from "../api";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const googleEnabled = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

  function saveSession({ token, user }) {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
    navigate("/pos");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      saveSession(await login(email, password));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle(response) {
    setError("");
    try {
      const data = await apiFetch("/api/auth/google", {
        method: "POST",
        body: JSON.stringify({ credential: response.credential }),
      });
      saveSession(data);
    } catch (err) {
      setError(err.message);
    }
  }

  const input =
    "w-full rounded-lg border border-night/15 bg-paper px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-aqua focus:border-aqua";

  return (
    <div className="min-h-screen bg-mist flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-paper rounded-2xl shadow-xl ring-1 ring-night/5 p-8 space-y-5">
        <div className="flex flex-col items-center gap-2">
          <img src="/logo.png" alt="The Monkey's Venta" className="h-24 w-24 object-contain" />
          <h1 className="text-xl font-bold text-night">Acceso personal</h1>
          <p className="text-xs text-night/60">Ingresa con tu cuenta</p>
        </div>

        {googleEnabled && (
          <>
            <div className="flex justify-center">
              <GoogleLogin
                onSuccess={handleGoogle}
                onError={() => setError("No se pudo iniciar sesión con Google")}
                text="signin_with"
                locale="es"
              />
            </div>
            <div className="flex items-center gap-3 text-xs text-night/50">
              <span className="flex-1 border-t border-night/10" />
              o con correo
              <span className="flex-1 border-t border-night/10" />
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="email"
            placeholder="Correo"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={input}
            required
          />
          <input
            type="password"
            placeholder="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={input}
            required
          />
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <button
            disabled={loading}
            className="w-full rounded-lg bg-night text-aqua py-2.5 font-semibold hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>

        <p className="text-center text-xs">
          <a href="/tienda/puesto-1" className="text-night/60 underline underline-offset-4 hover:text-night">
            Volver a la tienda
          </a>
        </p>
      </div>
    </div>
  );
}
