import React, {
  useState,
  useCallback,
  useSyncExternalStore,
} from "react";

import api, {
  BOOKING_STATUSES,
  todayISO,
} from "../services/api";

import { dashboardHref } from "../components/Layout";

import {
  Card,
  PageHeader,
  StatCard,
  StatusBadge,
  DataTable,
  Modal,
  Toast,
  BarChart,
  ActivityList,
  Avatar,
  ProfileCard,
  formatMoney,
} from "../components/UI";

import { useApp } from "../context/AppContext";

const service = api.admin;

const filters = values => values.map(value => ({
  value,
  label: value.replaceAll("_", " "),
}));

const sum = (rows, key) =>
  rows.reduce((total, item) => total + Number(item[key] || 0), 0);

const date = value => value
  ? new Date(value).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      ...(value.length === 10 ? { timeZone: "UTC" } : {}),
    })
  : "—";

const dateTime = value => value
  ? new Date(value).toLocaleString("en-IN")
  : "—";

const shortId = value => String(value || "").length > 18
  ? `${value.slice(0, 12)}…`
  : value;

const actionStyle = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: 8,
};

function Badge({ status }) {
  const success = [
    "verified", "approved", "active", "completed",
    "confirmed", "paid", "published", "resolved", "success",
  ];

  const danger = [
    "rejected", "suspended", "cancelled", "declined", "hidden",
  ];

  return (
    <StatusBadge type={
      success.includes(status) ? "success" :
      danger.includes(status) ? "danger" :
      ["pending", "open", "unpaid", "in_progress", "accepted"].includes(status)
        ? "warning"
        : "neutral"
    }>
      {String(status || "unknown").replaceAll("_", " ")}
    </StatusBadge>
  );
}

function Button({
  children, onClick, danger = false, primary = false, disabled,
}) {
  return (
    <button
      type="button"
      className={`btn ${
        danger ? "cb-btn-danger" :
        primary ? "btn-primary" : "btn-outline"
      }`}
      style={{ minHeight: 34, fontSize: 12, padding: "7px 12px" }}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function Details({ items }) {
  return (
    <div className="cb-detail-grid">
      {items.map(([label, value]) => (
        <div className="cb-detail-item" key={label}>
          <span>{label}</span>
          <strong>{value ?? "Not provided"}</strong>
        </div>
      ))}
    </div>
  );
}

function Person({ person }) {
  return (
    <div className="cb-table-person">
      <Avatar name={person.name} />
      <div>
        <strong>{person.name}</strong>
        <small title={person.id}>{shortId(person.id)}</small>
      </div>
    </div>
  );
}

function ActionDialog({ action, onClose, onSuccess }) {
  const [note, setNote] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();

    if (!confirmed || busy) return;

    setBusy(true);
    setError("");

    try {
      await action.run(note);
      onSuccess(action.success || "Action completed successfully.");
    } catch (err) {
      setError(err.message || "Unable to complete the action.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      title={action.title}
      description={action.description}
      onClose={busy ? undefined : onClose}
    >
      <form className="cb-workspace-stack" onSubmit={submit}>
        {action.warning && (
          <div className="info-message">{action.warning}</div>
        )}

        <label className="field">
          <span>{action.noteLabel || "Reason / decision note"}</span>
          <textarea
            required
            minLength={action.min || 5}
            maxLength={action.max || 300}
            value={note}
            onChange={event => setNote(event.target.value)}
            placeholder="Enter a clear reason using fictional information..."
            rows={4}
          />
          <small className="muted">
            {note.length}/{action.max || 300}
          </small>
        </label>

        <label style={{ display: "flex", gap: 10, fontSize: 13 }}>
          <input
            type="checkbox"
            checked={confirmed}
            onChange={event => setConfirmed(event.target.checked)}
          />
          I confirm this administrative action.
        </label>

        {error && (
          <div className="error-message" role="alert">{error}</div>
        )}

        <div style={actionStyle}>
          <Button onClick={onClose} disabled={busy}>Cancel</Button>

          <button
            type="submit"
            className={`btn ${
              action.danger ? "cb-btn-danger" : "btn-primary"
            }`}
            disabled={
              busy || !confirmed ||
              note.trim().length < (action.min || 5)
            }
          >
            {busy ? "Processing..." : action.label || "Confirm"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ========== OVERVIEW ========== */

function Overview({ data, user }) {
  const pending = data.caretakers.filter(
    item => item.verificationStatus === "pending"
  );

  const verified = data.caretakers.filter(
    item => item.verificationStatus === "verified"
  );

  const openTickets = data.tickets.filter(
    item => item.status !== "resolved"
  );

  const received = sum(
    data.transactions.filter(item => item.type === "payment"),
    "amount"
  );

  const refunded = sum(
    data.transactions.filter(item => item.type === "refund"),
    "amount"
  );

  const payouts = sum(data.payouts, "amount");

  return (
    <div className="cb-workspace-stack">
      <section className="cb-welcome-panel">
        <div>
          <h2>Welcome, {user.name}.</h2>
          <p>
            Manage verification, bookings, platform records,
            payments and support from one workspace.
          </p>
        </div>

        <a
          href={dashboardHref("admin", "verification")}
          className="btn btn-primary"
        >
          Review Caretakers
        </a>
      </section>

      <div className="cb-stat-grid">
        <StatCard
          label="Total accounts"
          value={data.users.length}
          icon="users"
        />
        <StatCard
          label="Verified caretakers"
          value={verified.length}
          icon="shield"
          tone="success"
        />
        <StatCard
          label="Pending verification"
          value={pending.length}
          icon="clock"
          tone="warning"
        />
        <StatCard
          label="Available caretakers"
          value={verified.filter(
            item => item.availability === "available" &&
              item.status === "active"
          ).length}
          icon="calendar"
          tone="info"
        />

        <StatCard
          label="Total booking records"
          value={data.bookings.length}
          icon="calendar"
        />
        <StatCard
          label="Active assignments"
          value={data.bookings.filter(
            item => item.status === "active"
          ).length}
          icon="activity"
        />
        <StatCard
          label="Net demo receipts"
          value={formatMoney(received - refunded)}
          icon="wallet"
          tone="success"
        />
        <StatCard
          label="Open support requests"
          value={openTickets.length}
          icon="file"
          tone="warning"
        />
      </div>

      <div className="cb-two-column">
        <BarChart
          title="Booking status overview"
          description="Current shared booking records."
          data={BOOKING_STATUSES.map(status => ({
            label: status,
            value: data.bookings.filter(
              item => item.status === status
            ).length,
          }))}
        />

        <BarChart
          title="Verification overview"
          data={["verified", "pending", "rejected"].map(status => ({
            label: status,
            value: data.caretakers.filter(
              item => item.verificationStatus === status
            ).length,
          }))}
        />
      </div>

      <div className="cb-two-column">
        <Card>
          <h3>Financial overview</h3>

          <Details items={[
            ["Simulated payments", formatMoney(received)],
            ["Simulated refunds", formatMoney(refunded)],
            ["Recorded payouts", formatMoney(payouts)],
            ["Demo balance before remaining obligations",
              formatMoney(received - refunded - payouts)],
          ]} />

          <p className="muted" style={{ marginTop: 14 }}>
            This balance is not profit or recognised revenue.
            Platform fees and taxes have not been configured.
          </p>
        </Card>

        <ActivityList
          title="Management shortcuts"
          items={[
            {
              id: "verification",
              title: "Verification centre",
              description: `${pending.length} pending profiles`,
              icon: "shield",
              href: dashboardHref("admin", "verification"),
            },
            {
              id: "bookings",
              title: "Booking management",
              description: "Track assignments and resolve exceptions",
              icon: "calendar",
              href: dashboardHref("admin", "bookings"),
            },
            {
              id: "support",
              title: "Support and complaints",
              description: `${openTickets.length} unresolved requests`,
              icon: "file",
              href: dashboardHref("admin", "activity"),
            },
            {
              id: "payments",
              title: "Financial records",
              description: "Manage simulated payments and payouts",
              icon: "wallet",
              href: dashboardHref("admin", "payments"),
            },
          ]}
        />
      </div>

      <ActivityList
        title="Recent platform activity"
        items={data.activity.slice(0, 6).map(item => ({
          id: item.id,
          title: item.action,
          description: item.actorName,
          time: dateTime(item.createdAt),
          icon: "activity",
        }))}
      />
    </div>
  );
}

/* ========== CARETAKER MANAGEMENT ========== */

function Caretakers({ data, verificationOnly, inspect, act }) {
  const rows = verificationOnly
    ? data.caretakers.filter(
        item => item.verificationStatus === "pending"
      )
    : data.caretakers;

  function review(person, decision) {
    act({
      title: decision === "verified"
        ? "Approve caretaker profile?"
        : "Reject caretaker profile?",
      description: person.name,
      label: decision === "verified" ? "Approve Profile" : "Reject Profile",
      danger: decision === "rejected",
      warning: decision === "verified"
        ? "This approves simulated identity records only. The caretaker must enable availability after approval."
        : "The caretaker will receive your reason and may resubmit documents.",
      run: note => service.verifyCaretaker(person.id, decision, note),
    });
  }

  function view(person) {
    inspect({
      title: person.name,
      description: `Caretaker record · ${person.id}`,
      content: (
        <div className="cb-workspace-stack">
          <div className="badge-row">
            <Badge status={person.verificationStatus} />
            <Badge status={person.status} />
          </div>

          <Details items={[
            ["Email", person.email],
            ["Location", person.city || "Not set"],
            ["Mobile", person.phone],
            ["Experience", `${person.experienceYears || 0} years`],
            ["Daily charge", formatMoney(person.dailyCharge)],
            ["Working shift", `${person.shiftHours || 8} hours`],
            ["Languages", person.languages?.join(", ") || "Not set"],
            ["Working days", person.workingDays?.join(", ") || "Not set"],
            ["Hospitals", person.hospitals?.join(", ") || "Not set"],
            ["Age eligibility", person.adultConfirmed ? "Confirmed" : "Missing"],
            ["Care conditions", person.careScopeAccepted ? "Accepted" : "Missing"],
            ["Completed assignments", person.completedBookings || 0],
            ["Rating", person.rating ?? "New"],
          ]} />

          <h3>Current document records</h3>

          {(person.documents || []).length
            ? person.documents.map(doc => (
                <div key={doc.id} className="cb-activity-item">
                  <div className="cb-activity-copy">
                    <strong>{doc.type}</strong>
                    <p className="muted">Simulated document · {doc.id}</p>
                  </div>
                  <Badge status={doc.status} />
                </div>
              ))
            : <p className="muted">No documents submitted.</p>
          }

          <h3>Previous submissions</h3>

          {(person.documentHistory || []).length
            ? person.documentHistory.map((entry, index) => (
                <details key={index}>
                  <summary>
                    {dateTime(entry.archivedAt)} — {entry.verificationStatus}
                  </summary>
                  <p>{entry.verificationNote}</p>
                  {entry.documents.map(doc => (
                    <p key={doc.id}>
                      {doc.type} — {doc.status}
                    </p>
                  ))}
                </details>
              ))
            : <p className="muted">No previous submissions.</p>
          }

          <p className="muted">
            Latest decision: {person.verificationNote || "None recorded"}
          </p>

          {person.verificationStatus === "pending" &&
            person.status === "active" && (
              <div style={actionStyle}>
                <Button primary onClick={() => review(person, "verified")}>
                  Approve
                </Button>
                <Button danger onClick={() => review(person, "rejected")}>
                  Reject
                </Button>
              </div>
            )}
        </div>
      ),
    });
  }

  return (
    <div className="cb-workspace-stack">
      <div className="info-message">
        Inspect profile completeness and simulated document records
        before approving or rejecting eligibility.
      </div>

      <DataTable
        title={verificationOnly
          ? "Pending verification queue"
          : "All caretaker profiles"}
        rows={rows}
        filterKey="verificationStatus"
        filterOptions={filters(["verified", "pending", "rejected"])}
        getSearchText={item =>
          `${item.name} ${item.id} ${item.city} ${item.email}`
        }
        columns={[
          {
            key: "name",
            label: "Caretaker",
            render: item => <Person person={item} />,
          },
          { key: "city", label: "Location" },
          {
            key: "dailyCharge",
            label: "Daily charge",
            render: item => formatMoney(item.dailyCharge),
          },
          {
            key: "verificationStatus",
            label: "Verification",
            render: item => <Badge status={item.verificationStatus} />,
          },
          {
            key: "availability",
            label: "Availability",
            render: item => <Badge status={item.availability} />,
          },
          {
            key: "documents",
            label: "Documents",
            render: item => item.documents?.length || 0,
          },
          {
            key: "action",
            label: "Action",
            render: item => (
              <Button onClick={() => view(item)}>Inspect Profile</Button>
            ),
          },
        ]}
      />
    </div>
  );
}

/* ========== USER MANAGEMENT ========== */

function Users({ data, inspect, act }) {
  function changeStatus(user) {
    const status = user.status === "active" ? "suspended" : "active";

    act({
      title: status === "active" ? "Activate account?" : "Suspend account?",
      description: user.name,
      danger: status === "suspended",
      label: status === "active" ? "Activate" : "Suspend",
      warning: "Accounts with open bookings must have those bookings resolved before suspension.",
      run: note => service.setUserStatus(user.id, status, note),
    });
  }

  return (
    <div className="cb-workspace-stack">
      <DataTable
        title="All registered accounts"
        rows={data.users}
        filterKey="status"
        filterOptions={filters(["active", "suspended"])}
        columns={[
          {
            key: "name",
            label: "User",
            render: item => <Person person={item} />,
          },
          { key: "email", label: "Email" },
          { key: "role", label: "Role" },
          {
            key: "status",
            label: "Account status",
            render: item => <Badge status={item.status} />,
          },
          {
            key: "actions",
            label: "Actions",
            render: item => (
              <div style={actionStyle}>
                <Button onClick={() => inspect({
                  title: "Account information",
                  description: item.id,
                  content: <ProfileCard user={item} />,
                })}>
                  View
                </Button>

                {item.role !== "admin" && (
                  <Button onClick={() => changeStatus(item)}>
                    {item.status === "active" ? "Suspend" : "Activate"}
                  </Button>
                )}
              </div>
            ),
          },
        ]}
      />

      <DataTable
        title="Fictional patient records"
        description="Administrative overview. Booking history preserves original patient snapshots."
        rows={data.patients}
        columns={[
          { key: "name", label: "Patient" },
          { key: "hospital", label: "Hospital" },
          { key: "relationship", label: "Relationship" },
          {
            key: "bookerId",
            label: "Registered booker",
            render: item => data.users.find(
              user => user.id === item.bookerId
            )?.name || item.bookerId,
          },
        ]}
      />
    </div>
  );
}
/* ========== BOOKING MANAGEMENT ========== */

function BookingManagement({ data, inspect, act }) {
  function resolve(booking, decision) {
    act({
      title: decision === "cancel"
        ? "Resolve by cancelling booking?"
        : "Complete booking by admin exception?",
      description: booking.id,
      min: 10,
      max: 500,
      danger: decision === "cancel",
      warning: decision === "cancel"
        ? "A paid booking will receive a full simulated refund. Confirm that any fictional active care arrangement has been safely handed over before cancellation."
        : "Use only after reviewing the fictional service evidence. Missing check-ins are not fabricated. Your reason is retained in the audit trail.",
      run: note => service.resolveBooking(booking.id, decision, note),
    });
  }

  function view(booking) {
    inspect({
      title: "Booking record",
      description: booking.id,
      content: (
        <div className="cb-workspace-stack">
          <div className="badge-row">
            <Badge status={booking.status} />
            <Badge status={booking.paymentStatus} />
          </div>

          <Details items={[
            ["Booker", data.users.find(
              item => item.id === booking.bookerId
            )?.name || booking.bookerId],
            ["Caretaker", booking.caretakerName],
            ["Patient", booking.patient.name],
            ["Hospital", booking.hospital],
            ["Start date", date(booking.startDate)],
            ["End date", date(booking.endDate)],
            ["Service days", booking.serviceDays],
            ["Shift hours", booking.shiftHours],
            ["Daily charge", formatMoney(booking.dailyCharge)],
            ["Total amount", formatMoney(booking.totalAmount)],
            ["Support service", booking.support],
            ["Check-ins", `${booking.checkIns?.length || 0}/${booking.serviceDays}`],
          ]} />

          <h3>Recorded attendance</h3>

          {booking.checkIns?.length
            ? booking.checkIns.map(item => (
                <p key={item.date}>
                  {date(item.date)} · {dateTime(item.time)}
                </p>
              ))
            : <p className="muted">No check-ins recorded.</p>
          }

          <h3>Status history</h3>

          {booking.timeline.map((item, index) => (
            <div className="cb-activity-item" key={index}>
              <div className="cb-activity-copy">
                <Badge status={item.status} />
                <p className="muted">{item.note}</p>
                <small>{dateTime(item.time)}</small>
              </div>
            </div>
          ))}

          <h3>Care updates</h3>

          {booking.careUpdates?.length
            ? booking.careUpdates.map(item => (
                <div className="cb-activity-item" key={item.id}>
                  <div className="cb-activity-copy">
                    <strong>{item.title}</strong>
                    <p>{item.message}</p>
                    <small>{dateTime(item.createdAt)}</small>
                  </div>
                </div>
              ))
            : <p className="muted">No care updates recorded.</p>
          }

          <div style={actionStyle}>
            {["pending", "accepted", "confirmed", "active"].includes(
              booking.status
            ) && (
              <Button danger onClick={() => resolve(booking, "cancel")}>
                Admin Cancellation
              </Button>
            )}

            {booking.status === "active" &&
              booking.paymentStatus === "paid" &&
              todayISO() >= booking.endDate && (
                <Button onClick={() => resolve(booking, "complete")}>
                  Exception Completion
                </Button>
              )}
          </div>
        </div>
      ),
    });
  }

  const overdue = data.bookings.filter(item =>
    ["pending", "accepted", "confirmed", "active"].includes(item.status) &&
    item.endDate < todayISO()
  );

  const columns = [
    {
      key: "id",
      label: "Booking",
      render: item => <span title={item.id}>{shortId(item.id)}</span>,
    },
    { key: "caretakerName", label: "Caretaker" },
    { key: "hospital", label: "Hospital" },
    {
      key: "startDate",
      label: "Service dates",
      render: item => `${date(item.startDate)} – ${date(item.endDate)}`,
    },
    {
      key: "totalAmount",
      label: "Amount",
      render: item => formatMoney(item.totalAmount),
    },
    {
      key: "status",
      label: "Status",
      render: item => <Badge status={item.status} />,
    },
    {
      key: "paymentStatus",
      label: "Payment",
      render: item => <Badge status={item.paymentStatus} />,
    },
    {
      key: "actions",
      label: "Action",
      render: item => <Button onClick={() => view(item)}>View / Resolve</Button>,
    },
  ];

  return (
    <div className="cb-workspace-stack">
      <div className="cb-stat-grid">
        {["pending", "confirmed", "active", "completed"].map(status => (
          <StatCard
            key={status}
            label={`${status} bookings`}
            value={data.bookings.filter(item => item.status === status).length}
            icon="calendar"
          />
        ))}
      </div>

      {overdue.length > 0 && (
        <DataTable
          title="Overdue assignments requiring review"
          description="Review these records individually before resolving them."
          rows={overdue}
          columns={columns}
        />
      )}

      <DataTable
        title="All booking records"
        rows={data.bookings}
        columns={columns}
        filterKey="status"
        filterOptions={filters(BOOKING_STATUSES)}
      />
    </div>
  );
}

/* ========== PAYMENTS AND PAYOUTS ========== */

function FinancialManagement({ data, act, inspect }) {
  const payments = data.transactions.filter(item => item.type === "payment");
  const refunds = data.transactions.filter(item => item.type === "refund");

  const gross = sum(payments, "amount");
  const refunded = sum(refunds, "amount");
  const paidOut = sum(data.payouts, "amount");

  const pending = data.bookings.filter(item =>
    item.status === "completed" &&
    item.paymentStatus === "paid" &&
    !data.payouts.some(payout => payout.bookingId === item.id)
  );

  function payout(booking) {
    act({
      title: "Record simulated caretaker payout?",
      description: `${booking.caretakerName} · ${formatMoney(booking.totalAmount)}`,
      warning: "This records the full original booking amount. No money will be transferred.",
      label: "Record Demo Payout",
      run: note => service.recordPayout(booking.id, note),
    });
  }

  return (
    <div className="cb-workspace-stack">
      <div className="info-message">
        All financial records are simulations. No actual payment
        gateway, bank account, platform commission or tax processing
        is connected.
      </div>

      <div className="cb-stat-grid">
        <StatCard label="Payments received" value={formatMoney(gross)} icon="wallet" />
        <StatCard label="Refunds recorded" value={formatMoney(refunded)} icon="activity" />
        <StatCard label="Caretaker payouts" value={formatMoney(paidOut)} icon="check" tone="success" />
        <StatCard label="Pending completed payouts" value={formatMoney(sum(pending, "totalAmount"))} icon="clock" tone="warning" />
      </div>

      <BarChart
        title="Simulated financial activity"
        description="Amounts in Indian rupees."
        data={[
          { label: "Payments", value: gross },
          { label: "Refunds", value: refunded },
          { label: "Payouts", value: paidOut },
        ]}
      />

      <DataTable
        title="Completed assignments awaiting payout"
        rows={pending}
        columns={[
          { key: "caretakerName", label: "Caretaker" },
          {
            key: "completedAt",
            label: "Completed date",
            render: item => date(item.completedAt),
          },
          {
            key: "totalAmount",
            label: "Payout amount",
            render: item => formatMoney(item.totalAmount),
          },
          {
            key: "actions",
            label: "Action",
            render: item => (
              <Button primary onClick={() => payout(item)}>
                Record Payout
              </Button>
            ),
          },
        ]}
      />

      <DataTable
        title="Payment and refund history"
        rows={data.transactions}
        filterKey="type"
        filterOptions={filters(["payment", "refund"])}
        columns={[
          {
            key: "id",
            label: "Transaction",
            render: item => shortId(item.id),
          },
          { key: "type", label: "Type" },
          {
            key: "amount",
            label: "Amount",
            render: item => formatMoney(item.amount),
          },
          {
            key: "createdAt",
            label: "Date",
            render: item => date(item.createdAt),
          },
          {
            key: "action",
            label: "Details",
            render: item => (
              <Button onClick={() => inspect({
                title: "Simulated transaction",
                description: "Not a real financial receipt",
                content: <Details items={[
                  ["Transaction ID", item.id],
                  ["Booking ID", item.bookingId],
                  ["Type", item.type],
                  ["Amount", formatMoney(item.amount)],
                  ["Method", item.method],
                  ["Date", dateTime(item.createdAt)],
                ]} />,
              })}>
                View
              </Button>
            ),
          },
        ]}
      />

      <DataTable
        title="Caretaker payout history"
        rows={data.payouts}
        columns={[
          { key: "caretakerName", label: "Caretaker" },
          {
            key: "bookingId",
            label: "Booking",
            render: item => shortId(item.bookingId),
          },
          {
            key: "amount",
            label: "Amount",
            render: item => formatMoney(item.amount),
          },
          {
            key: "status",
            label: "Status",
            render: item => <Badge status={item.status} />,
          },
          {
            key: "createdAt",
            label: "Recorded date",
            render: item => date(item.createdAt),
          },
          { key: "note", label: "Decision note" },
        ]}
      />
    </div>
  );
}

/* ========== REVIEW MODERATION ========== */

function ReviewManagement({ data, inspect, act }) {
  function moderate(review) {
    const status = review.status === "published" ? "hidden" : "published";

    act({
      title: status === "hidden" ? "Hide this review?" : "Restore this review?",
      description: review.caretakerName,
      label: status === "hidden" ? "Hide Review" : "Restore Review",
      warning: "Moderation preserves the original record and recalculates the displayed rating. Negative feedback alone is not a reason for removal.",
      run: note => service.moderateReview(review.id, status, note),
    });
  }

  return (
    <div className="cb-workspace-stack">
      <div className="cb-stat-grid">
        <StatCard label="Submitted reviews" value={data.reviews.length} icon="star" />
        <StatCard label="Published" value={data.reviews.filter(
          item => item.status === "published"
        ).length} icon="check" tone="success" />
        <StatCard label="Hidden" value={data.reviews.filter(
          item => item.status === "hidden"
        ).length} icon="file" />
      </div>

      <DataTable
        title="Customer feedback"
        rows={data.reviews}
        filterKey="status"
        filterOptions={filters(["published", "hidden"])}
        columns={[
          { key: "caretakerName", label: "Caretaker" },
          {
            key: "rating",
            label: "Rating",
            render: item => `${item.rating}/5`,
          },
          {
            key: "comment",
            label: "Feedback",
            render: item => item.comment.length > 65
              ? `${item.comment.slice(0, 65)}…`
              : item.comment,
          },
          {
            key: "status",
            label: "Visibility",
            render: item => <Badge status={item.status} />,
          },
          {
            key: "actions",
            label: "Actions",
            render: item => (
              <div style={actionStyle}>
                <Button onClick={() => inspect({
                  title: "Review details",
                  description: item.id,
                  content: (
                    <div className="cb-workspace-stack">
                      <Details items={[
                        ["Caretaker", item.caretakerName],
                        ["Booking", item.bookingId],
                        ["Rating", `${item.rating}/5`],
                        ["Submitted", dateTime(item.createdAt)],
                        ["Moderation note", item.moderationNote],
                      ]} />

                      <p style={{ overflowWrap: "anywhere" }}>
                        {item.comment}
                      </p>
                    </div>
                  ),
                })}>
                  View
                </Button>

                <Button onClick={() => moderate(item)}>
                  {item.status === "published" ? "Hide" : "Restore"}
                </Button>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}

/* ========== SUPPORT AND AUDIT MANAGEMENT ========== */

function ActivityManagement({ data, inspect, act }) {
  function respond(ticket, status) {
    act({
      title: status === "resolved"
        ? "Resolve support request"
        : "Respond to support request",
      description: ticket.subject,
      label: status === "resolved" ? "Resolve Ticket" : "Save Response",
      noteLabel: "Response visible to the user",
      max: 1000,
      run: note => service.updateTicket(ticket.id, status, note),
    });
  }

  return (
    <div className="cb-workspace-stack">
      <div className="cb-stat-grid">
        {["open", "in_progress", "resolved"].map(status => (
          <StatCard
            key={status}
            label={`${status.replaceAll("_", " ")} tickets`}
            value={data.tickets.filter(item => item.status === status).length}
            icon="file"
          />
        ))}
      </div>

      <DataTable
        title="Support requests and disputes"
        description="Review complaints, payment issues and verification queries."
        rows={data.tickets}
        filterKey="status"
        filterOptions={filters(["open", "in_progress", "resolved"])}
        columns={[
          { key: "ownerName", label: "Submitted by" },
          { key: "category", label: "Category" },
          { key: "subject", label: "Subject" },
          {
            key: "status",
            label: "Status",
            render: item => <Badge status={item.status} />,
          },
          {
            key: "actions",
            label: "Actions",
            render: item => (
              <Button onClick={() => inspect({
                title: item.subject,
                description: `${item.category} · ${item.ownerName}`,
                content: (
                  <div className="cb-workspace-stack">
                    <Badge status={item.status} />

                    <Details items={[
                      ["Ticket ID", item.id],
                      ["User role", item.ownerRole],
                      ["Related booking", item.bookingId || "None"],
                      ["Created", dateTime(item.createdAt)],
                    ]} />

                    <p style={{ overflowWrap: "anywhere" }}>
                      {item.message}
                    </p>

                    <h3>Response history</h3>

                    {item.history.map((entry, index) => (
                      <div key={index} className="cb-activity-item">
                        <div className="cb-activity-copy">
                          <Badge status={entry.status} />
                          <p>{entry.note}</p>
                          <small>{dateTime(entry.time)}</small>
                        </div>
                      </div>
                    ))}

                    {item.status !== "resolved" && (
                      <div style={actionStyle}>
                        <Button onClick={() => respond(item, "in_progress")}>
                          Respond
                        </Button>
                        <Button primary onClick={() => respond(item, "resolved")}>
                          Resolve
                        </Button>
                      </div>
                    )}
                  </div>
                ),
              })}>
                View Ticket
              </Button>
            ),
          },
        ]}
      />

      <DataTable
        title="Administrative activity records"
        description="Account actions, verification decisions, booking events and financial actions in the current demo session."
        rows={data.activity}
        pageSize={10}
        columns={[
          {
            key: "createdAt",
            label: "Date and time",
            render: item => dateTime(item.createdAt),
          },
          { key: "actorName", label: "Performed by" },
          { key: "action", label: "Activity" },
          {
            key: "recordId",
            label: "Record",
            render: item => (
              <span title={item.recordId}>{shortId(item.recordId)}</span>
            ),
          },
          { key: "note", label: "Reason / note" },
        ]}
      />
    </div>
  );
}

/* ========== ADMIN DASHBOARD ROUTER ========== */

export default function AdminDashboard({ section = "overview" }) {
  const { user } = useApp();

  const data = useSyncExternalStore(
    service.subscribe,
    service.getSnapshot
  );

  const [details, setDetails] = useState(null);
  const [action, setAction] = useState(null);
  const [toast, setToast] = useState(null);

  const dismissToast = useCallback(() => setToast(null), []);

  function inspect(record) {
    setAction(null);
    setDetails(record);
  }

  function act(record) {
    setDetails(null);
    setAction(record);
  }

  function success(message) {
    setAction(null);
    setDetails(null);
    setToast({ message, type: "success" });
  }

  const titles = {
    overview: "Platform overview",
    verification: "Caretaker verification",
    caretakers: "Caretaker management",
    users: "User and patient management",
    bookings: "Booking management",
    payments: "Payments and payouts",
    reviews: "Review moderation",
    activity: "Support and activity records",
    profile: "My profile",
  };

  const props = { data, inspect, act };

  let content;

  switch (section) {
    case "verification":
      content = <Caretakers {...props} verificationOnly />;
      break;

    case "caretakers":
      content = <Caretakers {...props} />;
      break;

    case "users":
      content = <Users {...props} />;
      break;

    case "bookings":
      content = <BookingManagement {...props} />;
      break;

    case "payments":
      content = <FinancialManagement {...props} />;
      break;

    case "reviews":
      content = <ReviewManagement {...props} />;
      break;

    case "activity":
      content = <ActivityManagement {...props} />;
      break;

    case "profile":
      content = <ProfileCard user={user} roleLabel="Administrator" />;
      break;

    default:
      content = <Overview data={data} user={user} />;
  }

  return (
    <>
      <PageHeader
        eyebrow="ADMIN WORKSPACE"
        title={titles[section] || titles.overview}
        description="Central platform management and operational records."
      />

      <div className="cb-workspace-stack">
        {content}
      </div>

      <Modal
        open={Boolean(details)}
        title={details?.title}
        description={details?.description}
        onClose={() => setDetails(null)}
        footer={
          <Button onClick={() => setDetails(null)}>Close</Button>
        }
      >
        {details?.content}
      </Modal>

      {action && (
        <ActionDialog
          key={action.title + action.description}
          action={action}
          onClose={() => setAction(null)}
          onSuccess={success}
        />
      )}

      <Toast
        message={toast?.message}
        type={toast?.type}
        onDismiss={dismissToast}
      />
    </>
  );
}