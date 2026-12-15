import React, {
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";

import { useApp } from "./context/AppContext";

import Layout, {
  DASHBOARD_NAV,
} from "./components/Layout";

import {
  Card,
  PageHeader,
  Modal,
  StatusBadge,
  Icon,
} from "./components/UI";

import { DASHBOARD_ROUTES } from "./data/mockData";

import api, {
  SUPPORT_CATEGORIES,
} from "./services/api";

import Home from "./pages/Home";
import Auth from "./pages/Auth";
import AdminDashboard from "./pages/AdminDashboard";
import CaretakerDashboard from "./pages/CaretakerDashboard";
import BookerDashboard from "./pages/BookerDashboard";

/* ========== FINAL GLOBAL UI ADJUSTMENTS ========== */

function FinalStyles() {
  return (
    <style>{`
      .cb-welcome-panel {
        background: linear-gradient(
          125deg,
          var(--primary-soft),
          var(--surface)
        );
      }

      .cb-two-column > *,
      .cb-stat-grid > *,
      .cb-workspace-stack > * {
        min-width: 0;
      }

      .cb-dialog {
        overflow-wrap: anywhere;
      }

      .cb-final-tools {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        flex-wrap: wrap;
        gap: 9px;
        margin-bottom: 20px;
      }

      .cb-final-tools .btn {
        min-height: 39px;
        font-size: 12px;
      }

      .cb-support-stack {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      .cb-support-ticket {
        padding: 14px;
        background: var(--surface-alt);
        border: 1px solid var(--border);
        border-radius: 12px;
      }

      .cb-support-ticket summary {
        cursor: pointer;
      }

      .cb-support-ticket p {
        margin-top: 9px;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
        font-size: 13px;
      }

      .cb-support-response {
        border-top: 1px solid var(--border);
        margin-top: 12px;
        padding-top: 12px;
      }

      .cb-support-form {
        display: flex;
        flex-direction: column;
        gap: 15px;
      }

      .cb-support-stack .field {
        display: flex;
        flex-direction: column;
        gap: 7px;
      }

      .cb-support-stack input:not([type="checkbox"]),
      .cb-support-stack select,
      .cb-support-stack textarea {
        width: 100%;
        min-width: 0;
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--surface);
        color: var(--text);
        border: 1px solid var(--border);
        font: inherit;
      }

      .cb-support-stack textarea {
        min-height: 110px;
        resize: vertical;
      }

      @media (max-width: 600px) {
        .cb-final-tools {
          justify-content: flex-start;
        }

        .cb-final-tools .btn {
          flex: 1;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after {
          scroll-behavior: auto !important;
          animation-duration: 0.01ms !important;
          transition-duration: 0.01ms !important;
        }
      }
    `}</style>
  );
}

/* ========== SUPPORT CENTRE ========== */

const initialTicket = {
  category: SUPPORT_CATEGORIES[0],
  bookingId: "",
  subject: "",
  message: "",
};

function SupportCentre({ open, onClose }) {
  const data = useSyncExternalStore(
    api.support.subscribe,
    api.support.getSnapshot
  );

  const [form, setForm] = useState(initialTicket);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function update(name, value) {
    setForm(previous => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  }

  async function submit(event) {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await api.support.create(form);

      setForm(initialTicket);
      setCreating(false);
      setSuccess("Support request submitted successfully.");
    } catch (err) {
      setError(err.message || "Unable to submit support request.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      title="Support and complaints"
      description="Report a problem or track your existing requests."
      onClose={busy ? undefined : onClose}
    >
      <div className="cb-support-stack">
        <div className="info-message">
          This is a demonstration support centre, not an emergency
          service. Actual patient emergencies must be handled by
          authorised hospital staff.
        </div>

        {success && (
          <p role="status" style={{ color: "var(--success)" }}>
            {success}
          </p>
        )}

        {!creating ? (
          <>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setSuccess("");
                setCreating(true);
              }}
            >
              + New Support Request
            </button>

            <h3>Your support history</h3>

            {data.tickets.map(ticket => (
              <details className="cb-support-ticket" key={ticket.id}>
                <summary>
                  <strong>{ticket.subject}</strong>
                  {" "}
                  <StatusBadge type={
                    ticket.status === "resolved"
                      ? "success" : "warning"
                  }>
                    {ticket.status.replaceAll("_", " ")}
                  </StatusBadge>
                </summary>

                <p className="muted">{ticket.category}</p>
                <p>{ticket.message}</p>
                <p className="muted">Ticket ID: {ticket.id}</p>

                {ticket.bookingId && (
                  <p className="muted">Booking: {ticket.bookingId}</p>
                )}

                <div className="cb-support-response">
                  <strong>Admin responses</strong>

                  {ticket.history.slice(1).map((entry, index) => (
                    <div key={index}>
                      <p>{entry.note}</p>
                      <small className="muted">
                        {new Date(entry.time).toLocaleString("en-IN")}
                      </small>
                    </div>
                  ))}

                  {ticket.history.length <= 1 && (
                    <p className="muted">
                      Awaiting an administrative response.
                    </p>
                  )}
                </div>
              </details>
            ))}

            {!data.tickets.length && (
              <p className="muted">No support requests submitted yet.</p>
            )}
          </>
        ) : (
          <form className="cb-support-form" onSubmit={submit}>
            <label className="field">
              <span>Issue category</span>
              <select
                value={form.category}
                onChange={event => update("category", event.target.value)}
              >
                {SUPPORT_CATEGORIES.map(category => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Related booking (optional)</span>
              <select
                value={form.bookingId}
                onChange={event => update("bookingId", event.target.value)}
              >
                <option value="">General support request</option>

                {data.bookings.map(booking => (
                  <option key={booking.id} value={booking.id}>
                    {booking.hospital} · {booking.startDate} · {booking.status}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Subject</span>
              <input
                value={form.subject}
                onChange={event => update("subject", event.target.value)}
                minLength={5}
                maxLength={100}
                placeholder="Brief description of the issue"
                required
              />
            </label>

            <label className="field">
              <span>Describe the problem</span>
              <textarea
                value={form.message}
                onChange={event => update("message", event.target.value)}
                minLength={10}
                maxLength={1000}
                placeholder="Describe the fictional issue without private medical or financial information."
                required
              />
            </label>

            {error && (
              <div className="error-message" role="alert">{error}</div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={busy}
            >
              {busy ? "Submitting..." : "Submit Support Request"}
            </button>

            <button
              type="button"
              className="btn btn-outline"
              disabled={busy}
              onClick={() => {
                setCreating(false);
                setError("");
              }}
            >
              Back to Support History
            </button>
          </form>
        )}
      </div>
    </Modal>
  );
}

/* ========== SHARED WORKSPACE TOOLS ========== */

function WorkspaceTools({ role }) {
  const [panel, setPanel] = useState(null);

  const service = role === "caretaker"
    ? api.caretaker
    : api.booker;

  const data = useSyncExternalStore(
    service.subscribe,
    service.getSnapshot
  );

  const support = useSyncExternalStore(
    api.support.subscribe,
    api.support.getSnapshot
  );

  const openTickets = support.tickets.filter(
    item => item.status !== "resolved"
  ).length;

  const updates = data.bookings
    .flatMap(booking => [
      ...(booking.timeline || []).map((item, index) => ({
        id: `${booking.id}-event-${index}`,
        title: `${booking.hospital} — ${item.status}`,
        message: item.note,
        time: item.time,
      })),

      ...(booking.careUpdates || []).map(item => ({
        id: item.id,
        title: item.title,
        message: item.message,
        time: item.createdAt,
      })),
    ])
    .sort((a, b) => b.time.localeCompare(a.time))
    .slice(0, 12);

  return (
    <>
      <div className="cb-final-tools">
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => setPanel("updates")}
        >
          <Icon name="activity" size={17} />
          Booking Updates
        </button>

        <button
          type="button"
          className="btn btn-outline"
          onClick={() => setPanel("support")}
        >
          <Icon name="info" size={17} />
          Support {openTickets ? `(${openTickets})` : ""}
        </button>
      </div>

      <SupportCentre
        open={panel === "support"}
        onClose={() => setPanel(null)}
      />

      <Modal
        open={panel === "updates"}
        title="Recent booking updates"
        description="Latest activity from your shared booking records."
        onClose={() => setPanel(null)}
      >
        <div className="cb-support-stack">
          {updates.map(item => (
            <div className="cb-activity-item" key={item.id}>
              <span className="cb-activity-icon">
                <Icon name="activity" size={18} />
              </span>

              <div className="cb-activity-copy">
                <strong>{item.title}</strong>
                <p className="muted">{item.message}</p>
                <small>
                  {new Date(item.time).toLocaleString("en-IN")}
                </small>
              </div>
            </div>
          ))}

          {!updates.length && (
            <p className="muted">No booking updates yet.</p>
          )}
        </div>
      </Modal>
    </>
  );
}

/* ========== HASH ROUTING ========== */

function subscribeRoute(callback) {
  window.addEventListener("hashchange", callback);

  return () => {
    window.removeEventListener("hashchange", callback);
  };
}

function currentHash() {
  return window.location.hash.slice(1) || "/";
}

function useRoute() {
  const hash = useSyncExternalStore(
    subscribeRoute,
    currentHash
  );

  const separator = hash.indexOf("?");

  const rawPath = separator === -1
    ? hash
    : hash.slice(0, separator);

  const query = separator === -1
    ? ""
    : hash.slice(separator + 1);

  return {
    path: rawPath.replace(/\/+$/, "") || "/",
    params: new URLSearchParams(query),
  };
}

function Navigate({ to }) {
  useEffect(() => {
    if (currentHash() !== to) {
      window.location.replace(`#${to}`);
    }
  }, [to]);

  return (
    <div className="container loading-screen" role="status">
      Redirecting...
    </div>
  );
}

function ProtectedRoute({ role, children }) {
  const { user } = useApp();

  if (!user) {
    return <Navigate to="/login" />;
  }

  if (user.status !== "active") {
    return <Navigate to="/" />;
  }

  if (user.role !== role) {
    return <Navigate to={DASHBOARD_ROUTES[user.role] || "/"} />;
  }

  return children;
}

function NotFound() {
  return (
    <div className="container section">
      <Card className="empty-state">
        <PageHeader
          eyebrow="404 ERROR"
          title="Page not found"
          description="The requested page does not exist."
        />

        <a href="#/" className="btn btn-primary">
          Back to Home
        </a>
      </Card>
    </div>
  );
}

/* ========== MAIN APPLICATION ========== */

export default function App() {
  const { path, params } = useRoute();
  const { user } = useApp();

  const requestedSection = params.get("section");
  const requestedRole = params.get("role");

  const role = Object.keys(DASHBOARD_ROUTES).find(
    key => DASHBOARD_ROUTES[key] === path
  );

  const section = (DASHBOARD_NAV[role] || []).some(
    item => item.id === requestedSection
  )
    ? requestedSection
    : "overview";

  useEffect(() => {
    if (path === "/" && requestedSection) {
      const target = document.getElementById(requestedSection);

      if (target) {
        target.scrollIntoView({ block: "start" });
        return;
      }
    }

    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [path, requestedSection]);

  let page;

  switch (path) {
    case "/":
      page = <Home />;
      break;

    case "/login":
    case "/register": {
      const mode = path === "/register" ? "register" : "login";

      page = user ? (
        <Navigate to={DASHBOARD_ROUTES[user.role] || "/"} />
      ) : (
        <Auth
          key={`${mode}-${requestedRole}`}
          mode={mode}
          initialRole={requestedRole}
        />
      );

      break;
    }

    case "/dashboard/admin":
      page = (
        <ProtectedRoute role="admin">
          <AdminDashboard key={section} section={section} />
        </ProtectedRoute>
      );
      break;

    case "/dashboard/booker":
      page = (
        <ProtectedRoute role="booker">
          <WorkspaceTools key={user?.id} role="booker" />
          <BookerDashboard key={section} section={section} />
        </ProtectedRoute>
      );
      break;

    case "/dashboard/caretaker":
      page = (
        <ProtectedRoute role="caretaker">
          <WorkspaceTools key={user?.id} role="caretaker" />
          <CaretakerDashboard key={section} section={section} />
        </ProtectedRoute>
      );
      break;

    default:
      page = <NotFound />;
  }

  return (
    <>
      <FinalStyles />

      <Layout
        currentPath={path}
        currentSection={section}
      >
        {page}
      </Layout>
    </>
  );
}