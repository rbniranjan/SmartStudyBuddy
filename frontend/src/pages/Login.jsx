import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { login } from "../services/api";


export default function Login({ onLogin }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const session = await login(email, password);
      onLogin(session);
      navigate("/dashboard", { replace: true });
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="login-shell">
      <article className="card login-card">
        <p className="card-label">Demo Login</p>
        <h1>Sign in to Smart Study Buddy</h1>
        <p className="page-description">
          This is a simple assignment-level login. Demo user credentials come from the local backend
          `.env`.
        </p>

        <form className="stack-form" onSubmit={handleSubmit}>
          <label className="field-group">
            <span className="field-label">Email</span>
            <input
              className="text-input"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="student@example.com"
              required
            />
          </label>

          <label className="field-group">
            <span className="field-label">Password</span>
            <input
              className="text-input"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              required
            />
          </label>

          <button className="button button-primary" disabled={isSubmitting} type="submit">
            {isSubmitting ? "Signing In..." : "Login"}
          </button>
        </form>

        {error ? <p className="feedback error-text">{error}</p> : null}
        <p className="login-helper-text">
          If login fails, confirm the backend is running on `http://127.0.0.1:8011`.
        </p>
      </article>
    </section>
  );
}
