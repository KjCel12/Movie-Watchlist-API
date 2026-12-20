import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  decodeJwtPayload,
  loginAccount,
  registerAccount,
  setToken,
} from "../api.js";

import AuthForm from "../components/AuthForm.jsx";
import Alert from "../components/Alert.jsx";

export default function AuthPage({ mode }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("child");

  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setNotice("");
    setLoading(true);

    try {
      if (mode === "register") {
        await registerAccount({
          name: name.trim(),
          username: username.trim(),
          password,
          role,
        });

        navigate("/login", {
          replace: true,
          state: { notice: "Registration successful. Please log in." },
        });

        return;
      }

      const res = await loginAccount({
        username: username.trim(),
        password,
      });

      setToken(res.token);

      const decoded = decodeJwtPayload(res.token);

      if (!decoded?.id) {
        throw new Error("Invalid login response.");
      }

      navigate("/watchlist", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const isLogin = mode === "login";

  return (
    <main className="page">
      <section className="panel auth-panel">
        <h1>Family Movie Watchlist</h1>

        <p className="muted">
          {isLogin
            ? "Sign in to manage your watchlist."
            : "Register a new family member account."}
        </p>

        <div className="mode-switch">
          <Link
            to="/login"
            className={isLogin ? "active" : ""}
          >
            Login
          </Link>

          <Link
            to="/register"
            className={!isLogin ? "active" : ""}
          >
            Register
          </Link>
        </div>

        <Alert notice={notice} error={error} />

        <AuthForm
          mode={mode}
          name={name}
          setName={setName}
          username={username}
          setUsername={setUsername}
          password={password}
          setPassword={setPassword}
          role={role}
          setRole={setRole}
          loading={loading}
          onSubmit={handleSubmit}
        />
      </section>
    </main>
  );
}