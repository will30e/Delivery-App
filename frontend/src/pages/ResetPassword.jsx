import { useMemo, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import "./AuthForms.css";

const API_BASE = import.meta.env.VITE_API_BASE || "";

export default function ResetPassword () {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const token = params.get("token") || "";
  const email = params.get("email") || "";

  const [pw1, setPw1] = useState("");
  const [pw2, setPw2] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [loading, setLoading] = useState(false);

  const emailLooksValid = useMemo(() => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }, [email]);

  const canSubmit = useMemo(() => {
    if (!token) return false;
    if (!emailLooksValid) return false;
    if (pw1 !== pw2) return false;
    return true;
  }, [token, emailLooksValid, pw1, pw2]);

  async function handleSubmit (e) {
    e.preventDefault();
    setError("");
    setOk("");

    if (!token) {
      setError("Missing token. Please use the reset link from your email.");
      return;
    }
    if (!emailLooksValid) {
      setError("Invalid email.");
      return;
    }
    if (pw1 !== pw2) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/backup/api/reset-password.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token, new_password: pw1 }),
      });

      const data = await res.json().catch(() => ({}));

      if (data.success) {
        setOk("Password reset successful. Redirecting to login…");
        setTimeout(() => navigate("/login"), 800);
      } else {
        setError(data.error || "Reset failed.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>


      <div className="auth-form">
        <h2 className="auth-form__title">Reset Password</h2>

        <p className="auth-form__description" style={{ lineHeight: 1.6, marginTop: 4 }}>
          Resetting password for:
          <br />
          <strong>{email || "(missing email in link)"}</strong>
        </p>

        {!token && (
          <p className="auth-form__error">
            Missing token. Please open the reset link from your email.
          </p>
        )}

        {error && <p className="auth-form__error">{error}</p>}

        {ok && (
          <p
            style={{
              fontSize: "0.8rem",
              color: "#166534",
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              padding: "0.5rem 0.75rem",
              borderRadius: "var(--border-radius)",
              width: "100%",
              textAlign: "center",
            }}
          >
            {ok}
          </p>
        )}

        <form onSubmit={handleSubmit} className="auth-form__form">
          <input
            type="password"
            placeholder="New password"
            value={pw1}
            onChange={(e) => setPw1(e.target.value)}
            required
            className="auth-form__input"
            autoComplete="new-password"
          />

          <input
            type="password"
            placeholder="Confirm new password"
            value={pw2}
            onChange={(e) => setPw2(e.target.value)}
            required
            className="auth-form__input"
            autoComplete="new-password"
          />

          <button
            type="submit"
            className="auth-form__submit"
            disabled={!canSubmit || loading}
          >
            {loading ? "Resetting…" : "Reset Password"}
          </button>

          <div style={{ marginTop: 14, textAlign: "center" }}>
            <Link
              to="/login"
              style={{
                fontSize: "0.85rem",
                fontWeight: 600,
                color: "#000",
                textDecoration: "underline",
                textUnderlineOffset: 3,
              }}
            >
              Back to Login
            </Link>
          </div>
        </form>
      </div>
    </AuthLayout>
  );
}