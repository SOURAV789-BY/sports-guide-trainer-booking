// client/src/pages/AdminDashboard.jsx

import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5005";

function StatusBadge({ status }) {
  const approved = status && status.toLowerCase() === "approved";
  return (
    <span
      style={{
        display: "inline-block",
        padding: "3px 12px",
        borderRadius: "999px",
        fontSize: "0.78rem",
        fontWeight: 700,
        letterSpacing: "0.4px",
        background: approved ? "#d1fae5" : "#fef3c7",
        color: approved ? "#065f46" : "#92400e",
        border: `1px solid ${approved ? "#6ee7b7" : "#fcd34d"}`,
      }}
    >
      {approved ? "✔ Approved" : "⏳ Pending"}
    </span>
  );
}

function PendingCard({ item, type, onApprove, approving }) {
  const name =
    item.name ||
    item.userId?.name ||
    item.userId?.fullName ||
    "Unknown";
  const spec = item.specialization || item.sportType || "—";
  const rate = item.hourlyRate || item.hourlyPrice || item.consultationFee || "—";
  const exp = item.experience ?? "—";
  const rating = item.rating ?? "New";
  const status = item.verification || "Pending";
  const isApproved = status.toLowerCase() === "approved";

  // ✅ toJSON transform removes _id and adds id — use item.id
  const itemId = item.id || item._id;

  return (
    <div
      style={{
        background: "#fff",
        borderRadius: "14px",
        padding: "20px 22px",
        marginBottom: "14px",
        boxShadow: "0 2px 12px rgba(26,39,68,0.08)",
        border: isApproved ? "1.5px solid #6ee7b7" : "1.5px solid #e5e7eb",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "16px",
        flexWrap: "wrap",
        transition: "border 0.3s",
      }}
    >
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: "50%",
          background: "#1a2744",
          color: "#fff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontWeight: 700,
          fontSize: "1.1rem",
          flexShrink: 0,
        }}
      >
        {name.charAt(0).toUpperCase()}
      </div>

      <div style={{ flex: 1, minWidth: "160px" }}>
        <div style={{ fontWeight: 700, fontSize: "0.97rem", color: "#1a2744" }}>
          {name}
        </div>
        <div style={{ fontSize: "0.83rem", color: "#6b7280", marginTop: 2 }}>
          {spec} &nbsp;·&nbsp; {exp} yrs exp &nbsp;·&nbsp; ⭐ {rating}
        </div>
        <div style={{ fontSize: "0.83rem", color: "#6b7280" }}>
          {type === "trainer" ? "Rate" : "Fee"}: Rs. {rate}/hr
        </div>
      </div>

      <StatusBadge status={status} />

      {!isApproved && (
        <button
          onClick={() => onApprove(itemId, type)}
          disabled={approving === itemId}
          style={{
            background: "#1a2744",
            color: "#fff",
            border: "none",
            borderRadius: "8px",
            padding: "8px 20px",
            fontWeight: 600,
            fontSize: "0.85rem",
            cursor: "pointer",
            opacity: approving === itemId ? 0.6 : 1,
            transition: "opacity 0.2s, transform 0.1s",
            whiteSpace: "nowrap",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.03)")}
          onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
        >
          {approving === itemId ? "Approving…" : "Request to Approve →"}
        </button>
      )}
    </div>
  );
}

export default function AdminDashboard() {
  const [trainers, setTrainers] = useState([]);
  const [experts, setExperts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [approving, setApproving] = useState(null);
  const [tab, setTab] = useState("trainers");

  async function fetchData() {
    try {
      setLoading(true);
      setError(null);
      const [trRes, exRes] = await Promise.all([
        fetch(`${API}/api/trainers`),
        fetch(`${API}/api/experts`),
      ]);
      if (!trRes.ok || !exRes.ok) throw new Error("Failed to load data");
      const [trData, exData] = await Promise.all([
        trRes.json(),
        exRes.json(),
      ]);
      setTrainers(Array.isArray(trData) ? trData : trData.trainers || []);
      setExperts(Array.isArray(exData) ? exData : exData.experts || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  async function handleApprove(id, type) {
    if (!id) {
      alert("Could not approve: missing ID");
      return;
    }
    setApproving(id);
    try {
      const endpoint =
        type === "trainer"
          ? `${API}/api/trainers/${id}/approve`
          : `${API}/api/experts/${id}/approve`;

      const res = await fetch(endpoint, { method: "PATCH" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || "Approval failed");
      }

      // ✅ update state using item.id
      if (type === "trainer") {
        setTrainers((prev) =>
          prev.map((t) =>
            (t.id || t._id) === id ? { ...t, verification: "Approved" } : t
          )
        );
      } else {
        setExperts((prev) =>
          prev.map((e) =>
            (e.id || e._id) === id ? { ...e, verification: "Approved" } : e
          )
        );
      }
    } catch (err) {
      alert("Could not approve: " + err.message);
    } finally {
      setApproving(null);
    }
  }

  const pendingTrainers = trainers.filter(
    (t) => (t.verification || "").toLowerCase() !== "approved"
  );
  const approvedTrainers = trainers.filter(
    (t) => (t.verification || "").toLowerCase() === "approved"
  );
  const pendingExperts = experts.filter(
    (e) => (e.verification || "").toLowerCase() !== "approved"
  );
  const approvedExperts = experts.filter(
    (e) => (e.verification || "").toLowerCase() === "approved"
  );

  const activeList = tab === "trainers" ? trainers : experts;
  const activePending = tab === "trainers" ? pendingTrainers : pendingExperts;
  const activeApproved = tab === "trainers" ? approvedTrainers : approvedExperts;

  return (
    <div style={{ minHeight: "100vh", background: "#f3f6fb" }}>
      <div
        style={{
          background: "#1a2744",
          padding: "18px 32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div>
          <div style={{ color: "#fff", fontWeight: 800, fontSize: "1.25rem" }}>
            🛡️ Admin Dashboard
          </div>
          <div style={{ color: "#94a3b8", fontSize: "0.82rem", marginTop: 2 }}>
            Manage trainer &amp; expert verification
          </div>
        </div>
        <a
          href="/"
          style={{ color: "#93c5fd", fontSize: "0.85rem", textDecoration: "none", fontWeight: 600 }}
        >
          ← Back to site
        </a>
      </div>

      <div style={{ maxWidth: 800, margin: "0 auto", padding: "28px 16px" }}>
        {/* Stats */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: 14,
            marginBottom: 24,
          }}
        >
          {[
            { label: "Total Trainers", value: trainers.length, color: "#1a2744" },
            { label: "Pending Trainers", value: pendingTrainers.length, color: "#d97706" },
            { label: "Total Experts", value: experts.length, color: "#1a2744" },
            { label: "Pending Experts", value: pendingExperts.length, color: "#d97706" },
          ].map((s) => (
            <div
              key={s.label}
              style={{
                background: "#fff",
                borderRadius: 12,
                padding: "16px 20px",
                boxShadow: "0 1px 6px rgba(0,0,0,0.07)",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "1.6rem", fontWeight: 800, color: s.color }}>
                {s.value}
              </div>
              <div style={{ fontSize: "0.78rem", color: "#6b7280", marginTop: 4 }}>
                {s.label}
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div
          style={{
            display: "flex",
            gap: 8,
            marginBottom: 20,
            borderBottom: "2px solid #e5e7eb",
          }}
        >
          {["trainers", "experts"].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                border: "none",
                background: "transparent",
                padding: "10px 22px",
                fontWeight: 700,
                fontSize: "0.9rem",
                color: tab === t ? "#1a2744" : "#9ca3af",
                borderBottom: tab === t ? "2.5px solid #1a2744" : "2.5px solid transparent",
                cursor: "pointer",
                textTransform: "capitalize",
                transition: "color 0.2s",
                marginBottom: "-2px",
              }}
            >
              {t === "trainers" ? "🏋️ Trainers" : "🎯 Experts"}
              {t === "trainers" && pendingTrainers.length > 0 && (
                <span
                  style={{
                    marginLeft: 6,
                    background: "#f59e0b",
                    color: "#fff",
                    borderRadius: "999px",
                    padding: "1px 7px",
                    fontSize: "0.72rem",
                  }}
                >
                  {pendingTrainers.length}
                </span>
              )}
              {t === "experts" && pendingExperts.length > 0 && (
                <span
                  style={{
                    marginLeft: 6,
                    background: "#f59e0b",
                    color: "#fff",
                    borderRadius: "999px",
                    padding: "1px 7px",
                    fontSize: "0.72rem",
                  }}
                >
                  {pendingExperts.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {loading && (
          <div style={{ textAlign: "center", padding: 40, color: "#6b7280" }}>
            Loading…
          </div>
        )}

        {error && (
          <div
            style={{
              background: "#fee2e2",
              border: "1px solid #fca5a5",
              borderRadius: 10,
              padding: "14px 18px",
              color: "#991b1b",
              marginBottom: 16,
            }}
          >
            ⚠️ {error} &nbsp;
            <button
              onClick={fetchData}
              style={{ background: "none", border: "none", color: "#1d4ed8", cursor: "pointer", fontWeight: 600 }}
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && (
          <>
            {activePending.length > 0 && (
              <div style={{ marginBottom: 28 }}>
                <h6
                  style={{
                    fontWeight: 700,
                    color: "#92400e",
                    marginBottom: 12,
                    fontSize: "0.85rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.6px",
                  }}
                >
                  ⏳ Pending Approval ({activePending.length})
                </h6>
                {activePending.map((item) => (
                  <PendingCard
                    key={item.id || item._id}
                    item={item}
                    type={tab === "trainers" ? "trainer" : "expert"}
                    onApprove={handleApprove}
                    approving={approving}
                  />
                ))}
              </div>
            )}

            {activeApproved.length > 0 && (
              <div>
                <h6
                  style={{
                    fontWeight: 700,
                    color: "#065f46",
                    marginBottom: 12,
                    fontSize: "0.85rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.6px",
                  }}
                >
                  ✔ Already Approved ({activeApproved.length})
                </h6>
                {activeApproved.map((item) => (
                  <PendingCard
                    key={item.id || item._id}
                    item={item}
                    type={tab === "trainers" ? "trainer" : "expert"}
                    onApprove={handleApprove}
                    approving={approving}
                  />
                ))}
              </div>
            )}

            {activeList.length === 0 && (
              <div style={{ textAlign: "center", color: "#6b7280", padding: 40 }}>
                No {tab} found.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
