import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth";

const API = import.meta.env.VITE_API_URL || "http://localhost:5005";

export default function AdminAuthPage() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`${API}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email,
          password: form.password,
        }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.message || "Login failed");

      // 🔒 Admin role check
      if (data.user.role !== "admin") {
        throw new Error("Access denied. Admins only.");
      }

      login(data.token, data.user);
      navigate("/admin");

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f3f6fb",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 16px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 420,
          background: "#fff",
          borderRadius: 18,
          boxShadow: "0 8px 32px rgba(26,39,68,0.13)",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            background: "#1a2744",
            padding: "28px 32px 24px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: "2rem", marginBottom: 8 }}>🛡️</div>
          <div style={{ color: "#fff", fontWeight: 800, fontSize: "1.2rem" }}>
            Admin Login
          </div>
          <div style={{ color: "#94a3b8", fontSize: "0.83rem", marginTop: 4 }}>
            Restricted Access 
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ padding: "28px 32px" }}>

          <div style={{ marginBottom: 16 }}>
            <label style={labelStyle}>Email</label>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Enter admin email"
              style={inputStyle}
              required
            />
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={labelStyle}>Password</label>
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Enter password"
              style={inputStyle}
              required
            />
          </div>

          {error && (
            <div
              style={{
                background: "#fee2e2",
                border: "1px solid #fca5a5",
                borderRadius: 8,
                padding: "10px 14px",
                fontSize: "0.85rem",
                color: "#991b1b",
                marginBottom: 16,
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              padding: "13px",
              background: "#1a2744",
              color: "#fff",
              border: "none",
              borderRadius: 10,
              fontWeight: 700,
              fontSize: "1rem",
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? "Please wait…" : "Login as Admin"}
          </button>

          <div
            style={{
              textAlign: "center",
              marginTop: 16,
              fontSize: "0.83rem",
            }}
          >
            <a
              href="/"
              style={{
                color: "#1a2744",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              ← Back to site
            </a>
          </div>

        </form>
      </div>
    </div>
  );
}

const labelStyle = {
  display: "block",
  fontSize: "0.83rem",
  fontWeight: 600,
  color: "#374151",
  marginBottom: 6,
};

const inputStyle = {
  width: "100%",
  padding: "10px 14px",
  border: "1.5px solid #e5e7eb",
  borderRadius: 8,
  fontSize: "0.92rem",
  color: "#1a2744",
  outline: "none",
};