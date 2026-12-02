import { useState } from "react";
import api from "../services/api";
import { useNavigate } from "react-router-dom";

function Login() {
  const navigate = useNavigate();
  
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) return;

    setError("");
    setSuccess("");

    const trimmedIdentifier = identifier.trim();

    if (!trimmedIdentifier || !password) {
      setError("Enter your username or email and password.");
      return;
    }

    // send either an email or a username to the backend
    const credentials = trimmedIdentifier.includes("@")
      ? { email: trimmedIdentifier, password }
      : { username: trimmedIdentifier, password };

    setIsSubmitting(true);

    try {
      const { data } = await api.post("/api/v1/user/login", credentials);

      // persist the session across page refreshes
      localStorage.setItem("token", data.token);

      navigate("/employees", { replace: true });

      setSuccess(data.message);
      setPassword("");
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Sorry, unable to connect to the server. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section>
      <h2>Login</h2>

      <form className="auth-form" onSubmit={handleSubmit}>
        <label htmlFor="identifier">Username or email</label>
        <input
          id="identifier"
          name="identifier"
          type="text"
          autoComplete="username"
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
          required
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Signing in..." : "Login"}
        </button>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        {success && (
          <p className="form-success" role="status">
            {success}
          </p>
        )}
      </form>
    </section>
  );
}

export default Login;
