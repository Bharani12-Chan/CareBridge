
import React, {
  useCallback,
  useState,
  useSyncExternalStore,
} from "react";

import { useApp } from "../context/AppContext";

import api, {
  HOSPITALS,
  SUPPORT_OPTIONS,
  BOOKING_STATUSES,
  todayISO,
  addDays,
  getServiceDays,
  availabilityError,
  validatePatient,
} from "../services/api";

import {
  dashboardHref,
} from "../components/Layout";

import {
  PageHeader,
  Card,
  StatCard,
  StatusBadge,
  DataTable,
  Avatar,
  Modal,
  ConfirmDialog,
  Toast,
  ActivityList,
  ProfileCard,
  EmptyState,
  Icon,
  formatMoney,
} from "../components/UI";

/* ========================================
   1. UTILITIES
======================================== */

const service = api.booker;

const cities = Object.keys(HOSPITALS);

const languages = [
  "Tamil",
  "English",
  "Hindi",
  "Telugu",
  "Malayalam",
  "Kannada",
];

const relationships = [
  "Parent",
  "Spouse",
  "Sibling",
  "Relative",
  "Other authorised person",
];

function formatDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(value.length === 10
      ? { timeZone: "UTC" }
      : {}),
  });
}

function capitalize(value) {
  const string = String(value || "");

  return (
    string.charAt(0).toUpperCase() +
    string.slice(1)
  );
}

function shortId(id) {
  return String(id).length > 18
    ? `${String(id).slice(0, 11)}…`
    : id;
}

function statusType(status) {
  if (
    [
      "confirmed",
      "completed",
      "paid",
      "published",
      "success",
    ].includes(status)
  ) {
    return "success";
  }

  if (
    [
      "pending",
      "accepted",
      "unpaid",
    ].includes(status)
  ) {
    return "warning";
  }

  if (status === "active") {
    return "primary";
  }

  if (
    ["cancelled", "declined"].includes(
      status
    )
  ) {
    return "danger";
  }

  return "neutral";
}

function BookingBadge({ status }) {
  return (
    <StatusBadge type={statusType(status)}>
      {capitalize(status)}
    </StatusBadge>
  );
}

function canPay(booking) {
  return (
    booking.status === "accepted" &&
    booking.paymentStatus === "unpaid" &&
    booking.startDate >= todayISO()
  );
}

function canCancel(booking) {
  return (
    [
      "pending",
      "accepted",
      "confirmed",
    ].includes(booking.status) &&
    booking.startDate >= todayISO()
  );
}

function useBookerData() {
  return useSyncExternalStore(
    service.subscribe,
    service.getSnapshot
  );
}

/* ========================================
   2. SCOPED BOOKER STYLES
======================================== */

function BookerStyles() {
  return (
    <style>{`
      .cb-booker .bk-stack {
        display: flex;
        flex-direction: column;
        gap: 18px;
      }

      .cb-booker .bk-form {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      .cb-booker .bk-grid {
        display: grid;
        grid-template-columns:
          repeat(2, minmax(0, 1fr));
        gap: 15px;
      }

      .cb-booker .bk-filter-grid {
        display: grid;
        grid-template-columns:
          repeat(3, minmax(0, 1fr));
        gap: 14px;
      }

      .cb-booker .bk-caretaker-grid,
      .cb-booker .bk-patient-grid {
        display: grid;
        grid-template-columns:
          repeat(auto-fit,
            minmax(min(100%, 270px), 1fr));
        gap: 16px;
        align-items: stretch;
      }

      .cb-booker .bk-caretaker-card,
      .cb-booker .bk-patient-card {
        display: flex;
        flex-direction: column;
        gap: 15px;
      }

      .cb-booker .bk-profile-top {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .cb-booker .bk-profile-copy {
        flex: 1;
        min-width: 0;
      }

      .cb-booker .bk-profile-copy h3 {
        margin-bottom: 3px;
      }

      .cb-booker .bk-profile-copy p {
        font-size: 12px;
      }

      .cb-booker .bk-card-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 9px;
        margin-top: auto;
      }

      .cb-booker .bk-card-actions > * {
        flex: 1;
      }

      .cb-booker .bk-price-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        padding: 14px 0;
        border-top: 1px solid var(--border);
        border-bottom: 1px solid var(--border);
      }

      .cb-booker .bk-price-row strong {
        color: var(--primary-text);
        font-size: 26px;
        letter-spacing: -0.04em;
      }

      .cb-booker .bk-price-row small {
        display: block;
        color: var(--text-muted);
        font-size: 11px;
      }

      .cb-booker .bk-checkbox {
        display: flex;
        align-items: flex-start;
        gap: 9px;
        font-size: 12px;
        color: var(--text-secondary);
        cursor: pointer;
      }

      .cb-booker .bk-checkbox input {
        width: 17px;
        height: 17px;
        flex-shrink: 0;
        margin-top: 2px;
        accent-color: var(--primary);
      }

      .cb-booker .bk-error {
        color: var(--danger);
        font-size: 11px;
      }

      .cb-booker .bk-summary {
        padding: 18px;
        background: var(--surface-alt);
        border: 1px solid var(--border);
        border-radius: 14px;
      }

      .cb-booker .bk-summary-line {
        display: flex;
        justify-content: space-between;
        gap: 15px;
        padding: 8px 0;
        font-size: 13px;
      }

      .cb-booker .bk-summary-total {
        margin-top: 8px;
        padding-top: 15px;
        border-top: 1px solid var(--border);
        font-size: 16px;
        font-weight: 750;
        color: var(--primary-text);
      }

      .cb-booker .bk-table-actions {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
      }

      .cb-booker .bk-table-actions .btn {
        min-height: 34px;
        padding: 7px 11px;
        font-size: 11px;
      }

      .cb-booker .bk-stars {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }

      .cb-booker .bk-star-button {
        display: grid;
        place-items: center;
        width: 43px;
        height: 43px;
        border: 1px solid var(--border);
        border-radius: 10px;
        background: var(--surface-alt);
        color: var(--text-muted);
        font-size: 26px;
      }

      .cb-booker .bk-star-button.selected {
        color: #b7791f;
        background: var(--warning-soft);
        border-color: #d97706;
      }

      .cb-booker .bk-review-text {
        overflow-wrap: anywhere;
        white-space: pre-wrap;
      }

      .cb-booker .bk-timeline-item {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 13px 0;
        border-bottom: 1px solid var(--border);
      }

      .cb-booker .bk-timeline-item:last-child {
        border-bottom: 0;
      }

      .cb-booker .bk-section-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 14px;
      }

      .cb-booker .bk-section-header h3 {
        margin-bottom: 4px;
      }

      .cb-booker .bk-muted-small {
        font-size: 11px;
        color: var(--text-muted);
      }

      .cb-booker .field input[aria-invalid="true"],
      .cb-booker .field select[aria-invalid="true"] {
        border-color: var(--danger);
      }

      @media (max-width: 1050px) {
        .cb-booker .bk-filter-grid {
          grid-template-columns:
            repeat(2, minmax(0, 1fr));
        }
      }

      @media (max-width: 600px) {
        .cb-booker .bk-grid,
        .cb-booker .bk-filter-grid {
          grid-template-columns: 1fr;
        }

        .cb-booker .bk-card-actions {
          flex-direction: column;
        }

        .cb-booker .bk-price-row strong {
          font-size: 23px;
        }
      }
    `}</style>
  );
}

/* ========================================
   3. REUSABLE FORM ELEMENTS
======================================== */

function Field({
  label,
  error,
  options,
  type = "text",
  value,
  onChange,
  ...props
}) {
  return (
    <label className="field">
      <span>{label}</span>

      {options ? (
        <select
          {...props}
          value={value}
          aria-invalid={Boolean(error)}
          onChange={(event) =>
            onChange(event.target.value)
          }
        >
          {options.map((option) => (
            <option
              key={
                typeof option === "string"
                  ? option
                  : option.value
              }
              value={
                typeof option === "string"
                  ? option
                  : option.value
              }
            >
              {typeof option === "string"
                ? option
                : option.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          {...props}
          type={type}
          value={value}
          aria-invalid={Boolean(error)}
          onChange={(event) =>
            onChange(event.target.value)
          }
        />
      )}

      {error && (
        <small className="bk-error">
          {error}
        </small>
      )}
    </label>
  );
}

function DetailGrid({ items }) {
  return (
    <div className="cb-detail-grid">
      {items.map((item) => (
        <div
          className="cb-detail-item"
          key={item.label}
        >
          <span>{item.label}</span>

          <strong>{item.value ?? "—"}</strong>
        </div>
      ))}
    </div>
  );
}

function ErrorMessage({ message }) {
  return message ? (
    <div
      className="error-message"
      role="alert"
    >
      {message}
    </div>
  ) : null;
}

function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action) {
    if (busy) {
      return false;
    }

    setBusy(true);
    setError("");

    try {
      await action();
      return true;
    } catch (err) {
      setError(
        err.message ||
          "Unable to complete the action."
      );

      return false;
    } finally {
      setBusy(false);
    }
  }

  return {
    busy,
    error,
    run,
    setError,
  };
}

/* ========================================
   4. BOOKER OVERVIEW
======================================== */

function Overview({ user, data }) {
  const bookings = data.bookings;

  const upcoming = bookings.filter(
    (booking) =>
      [
        "pending",
        "accepted",
        "confirmed",
      ].includes(booking.status) &&
      booking.startDate >= todayISO()
  );

  const completed = bookings.filter(
    (booking) =>
      booking.status === "completed"
  );

  const active = bookings.filter(
    (booking) =>
      booking.status === "active"
  );

  const totalPaid =
    data.transactions.reduce(
      (total, transaction) =>
        total +
        (transaction.type === "refund"
          ? -transaction.amount
          : transaction.amount),
      0
    );

  return (
    <div className="cb-workspace-stack">
      <section className="cb-welcome-panel">
        <div>
          <h2>Welcome, {user.name}.</h2>

          <p>
            Manage support for your loved ones,
            find suitable caretakers and track
            your bookings in one place.
          </p>
        </div>

        <a
          href={dashboardHref(
            "booker",
            "find-care"
          )}
          className="btn btn-primary"
        >
          <Icon name="search" size={18} />
          Find a Caretaker
        </a>
      </section>

      <div className="cb-stat-grid">
        <StatCard
          label="Total bookings"
          value={bookings.length}
          description="All booking records"
          icon="calendar"
        />

        <StatCard
          label="Upcoming bookings"
          value={upcoming.length}
          description="Requests and reservations"
          icon="clock"
          tone="warning"
        />

        <StatCard
          label="Completed care"
          value={completed.length}
          description={`${active.length} active assignments`}
          icon="check"
          tone="success"
        />

        <StatCard
          label="Net payments"
          value={formatMoney(totalPaid)}
          description="Simulated payments less refunds"
          icon="wallet"
          tone="info"
        />
      </div>

      <div className="cb-two-column">
        <ActivityList
          title="Quick actions"
          items={[
            {
              id: "find",
              icon: "search",
              title: "Find a caretaker",
              description:
                "Compare suitable care providers.",
              href: dashboardHref(
                "booker",
                "find-care"
              ),
            },
            {
              id: "patient",
              icon: "users",
              title: "Manage patient profiles",
              description:
                `${data.patients.length} saved fictional profile(s).`,
              href: dashboardHref(
                "booker",
                "patients"
              ),
            },
            {
              id: "booking",
              icon: "calendar",
              title: "Track your bookings",
              description:
                "View booking requests and status.",
              href: dashboardHref(
                "booker",
                "bookings"
              ),
            },
            {
              id: "reviews",
              icon: "star",
              title: "Share your feedback",
              description:
                "Review completed assignments.",
              href: dashboardHref(
                "booker",
                "reviews"
              ),
            },
          ]}
        />

        <Card>
          <h3>Care overview</h3>

          <DetailGrid
            items={[
              {
                label: "Patient profiles",
                value: data.patients.length,
              },
              {
                label: "Active care",
                value: active.length,
              },
              {
                label: "Awaiting payment",
                value: bookings.filter(canPay)
                  .length,
              },
              {
                label: "Reviews submitted",
                value: data.reviews.length,
              },
              {
                label: "Verified sample caretakers",
                value: data.caretakers.length,
              },
            ]}
          />
        </Card>
      </div>

      <DataTable
        title="Recent bookings"
        description="Your latest care booking records."
        rows={[...bookings]
          .sort(
            (a, b) =>
              b.createdAt.localeCompare(
                a.createdAt
              )
          )
          .slice(0, 5)}
        searchable={false}
        columns={[
          {
            key: "caretakerName",
            label: "Caretaker",
          },
          {
            key: "hospital",
            label: "Hospital",
          },
          {
            key: "startDate",
            label: "Start date",
            render: (item) =>
              formatDate(item.startDate),
          },
          {
            key: "totalAmount",
            label: "Amount",
            render: (item) =>
              formatMoney(item.totalAmount),
          },
          {
            key: "status",
            label: "Status",
            render: (item) => (
              <BookingBadge
                status={item.status}
              />
            ),
          },
        ]}
        emptyMessage="You have no booking records yet."
      />

      <a
        href={dashboardHref(
          "booker",
          "bookings"
        )}
        className="btn btn-outline"
      >
        View All Bookings
      </a>
    </div>
  );
}

/* ========================================
   5. PATIENT FORM
======================================== */

function PatientForm({
  patient,
  onClose,
  onSuccess,
}) {
  const [form, setForm] = useState({
    id: patient?.id || "",
    name: patient?.name || "",
    relationship:
      patient?.relationship || "Parent",
    city: patient?.city || cities[0],
    hospital:
      patient?.hospital ||
      HOSPITALS[cities[0]][0],
    contactName:
      patient?.contactName || "",
    contactPhone:
      patient?.contactPhone || "",
    authorised: false,
  });

  const [errors, setErrors] = useState({});

  const action = useAction();

  function update(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,

      ...(name === "city"
        ? {
            hospital:
              HOSPITALS[value]?.[0] || "",
          }
        : {}),
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: undefined,
      ...(name === "city"
        ? { hospital: undefined }
        : {}),
    }));

    action.setError("");
  }

  function props(name) {
    return {
      value: form[name],
      error: errors[name],
      onChange: (value) =>
        update(name, value),
    };
  }

  async function submit(event) {
    event.preventDefault();

    const validation =
      validatePatient(form);

    setErrors(validation);

    if (Object.keys(validation).length) {
      return;
    }

    const success = await action.run(
      () => service.patients.save(form)
    );

    if (success) {
      onSuccess(
        patient
          ? "Patient profile updated."
          : "Patient profile created."
      );
    }
  }

  return (
    <Modal
      open
      title={
        patient
          ? "Edit patient profile"
          : "Add patient profile"
      }
      description="Use fictional information only."
      onClose={
        action.busy ? undefined : onClose
      }
    >
      <form
        className="bk-form"
        onSubmit={submit}
        noValidate
      >
        <Field
          label="Fictional patient name"
          {...props("name")}
          placeholder="Sample Patient B"
          maxLength={80}
        />

        <Field
          label="Relationship to patient"
          {...props("relationship")}
          options={relationships}
        />

        <Field
          label="City"
          {...props("city")}
          options={cities}
        />

        <Field
          label="Hospital"
          {...props("hospital")}
          options={
            HOSPITALS[form.city] || []
          }
        />

        <Field
          label="Authorised contact name"
          {...props("contactName")}
          placeholder="Sample Contact"
          maxLength={80}
        />

        <Field
          label="Test emergency contact number"
          {...props("contactPhone")}
          type="tel"
          inputMode="numeric"
          maxLength={10}
          placeholder="9000000000"
        />

        <div className="info-message">
          This prototype does not collect
          diagnoses, medical records or real
          emergency contact information.
        </div>

        <label className="bk-checkbox">
          <input
            type="checkbox"
            checked={form.authorised}
            onChange={(event) =>
              update(
                "authorised",
                event.target.checked
              )
            }
          />

          I confirm that I am authorised to
          arrange support for this patient.
          This is a fictional demo record.
        </label>

        {errors.authorised && (
          <small className="bk-error">
            {errors.authorised}
          </small>
        )}

        <ErrorMessage
          message={action.error}
        />

        <button
          type="submit"
          className="btn btn-primary btn-block"
          disabled={action.busy}
        >
          {action.busy
            ? "Saving..."
            : "Save Patient Profile"}
        </button>
      </form>
    </Modal>
  );
}

/* ========================================
   6. PATIENT MANAGEMENT
======================================== */

function Patients({
  data,
  notify,
}) {
  const [editing, setEditing] =
    useState(null);

  const [removing, setRemoving] =
    useState(null);

  const action = useAction();

  async function removePatient() {
    const success = await action.run(
      () =>
        service.patients.remove(
          removing.id
        )
    );

    if (success) {
      setRemoving(null);

      notify(
        "Patient profile removed."
      );
    }
  }

  return (
    <div className="bk-stack">
      <Card>
        <div className="bk-section-header">
          <div>
            <h3>Saved patient profiles</h3>

            <p className="muted">
              Create a profile before requesting
              a caretaker booking.
            </p>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setEditing({})}
          >
            + Add Patient
          </button>
        </div>
      </Card>

      <div className="info-message">
        Hospital names are fictional. Updating
        a patient profile does not change the
        historical details of an existing booking.
      </div>

      {data.patients.length ? (
        <div className="bk-patient-grid">
          {data.patients.map((patient) => (
            <Card
              key={patient.id}
              className="bk-patient-card"
            >
              <div className="bk-profile-top">
                <Avatar name={patient.name} />

                <div className="bk-profile-copy">
                  <h3>{patient.name}</h3>

                  <p className="muted">
                    {patient.relationship}
                  </p>
                </div>
              </div>

              <DetailGrid
                items={[
                  {
                    label: "Hospital",
                    value: patient.hospital,
                  },
                  {
                    label: "City",
                    value: patient.city,
                  },
                  {
                    label: "Authorised contact",
                    value: patient.contactName,
                  },
                  {
                    label: "Test contact number",
                    value: patient.contactPhone,
                  },
                ]}
              />

              <div className="bk-card-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() =>
                    setEditing(patient)
                  }
                >
                  Edit Profile
                </button>

                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={
                    data.bookings.some(
                      (booking) =>
                        booking.patientId ===
                        patient.id
                    )
                  }
                  title="Profiles with booking history cannot be deleted"
                  onClick={() => {
                    action.setError("");
                    setRemoving(patient);
                  }}
                >
                  Remove
                </button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No patient profiles yet"
          description="Add a fictional patient profile to start exploring the booking workflow."
          icon="users"
          action={
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setEditing({})}
            >
              Add Your First Patient
            </button>
          }
        />
      )}

      {editing !== null && (
        <PatientForm
          patient={
            editing.id ? editing : null
          }
          onClose={() => setEditing(null)}
          onSuccess={(message) => {
            setEditing(null);
            notify(message);
          }}
        />
      )}

      <Modal
        open={Boolean(removing)}
        title="Remove patient profile?"
        description="This action cannot be undone."
        onClose={
          action.busy
            ? undefined
            : () => setRemoving(null)
        }
        footer={
          <>
            <button
              type="button"
              className="btn btn-outline"
              disabled={action.busy}
              onClick={() => setRemoving(null)}
            >
              Cancel
            </button>

            <button
              type="button"
              className="btn cb-btn-danger"
              disabled={action.busy}
              onClick={removePatient}
            >
              {action.busy
                ? "Removing..."
                : "Remove Profile"}
            </button>
          </>
        }
      >
        <p>
          Remove {removing?.name} from your
          saved patient profiles?
        </p>

        <ErrorMessage
          message={action.error}
        />
      </Modal>
    </div>
  );
}

/* ========================================
   7. CARETAKER PROFILE MODAL
======================================== */

function CaretakerProfile({
  caretaker,
  reviews,
  onClose,
  onBook,
}) {
  if (!caretaker) {
    return null;
  }

  return (
    <Modal
      open
      title="Caretaker profile"
      description="Fictional demonstration record"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onClose}
          >
            Close
          </button>

          <button
            type="button"
            className="btn btn-primary"
            disabled={
              caretaker.availability !==
              "available"
            }
            onClick={onBook}
          >
            Request Booking
          </button>
        </>
      }
    >
      <div className="bk-stack">
        <div className="bk-profile-top">
          <Avatar
            name={caretaker.name}
            size="large"
          />

          <div className="bk-profile-copy">
            <h2>{caretaker.name}</h2>

            <p className="muted">
              {caretaker.city}
            </p>

            <StatusBadge type="success">
              Sample verified profile
            </StatusBadge>
          </div>
        </div>

        <DetailGrid
          items={[
            {
              label: "Experience",
              value:
                `${caretaker.experienceYears} years`,
            },
            {
              label: "Daily charge",
              value:
                formatMoney(
                  caretaker.dailyCharge
                ),
            },
            {
              label: "Shift duration",
              value:
                `${caretaker.shiftHours} hours`,
            },
            {
              label: "Average rating",
              value:
                caretaker.rating ?? "New",
            },
            {
              label: "Completed bookings",
              value:
                caretaker.completedBookings,
            },
            {
              label: "Review count",
              value: caretaker.reviewCount,
            },
            {
              label: "Languages",
              value:
                caretaker.languages.join(", "),
            },
            {
              label: "Working days",
              value:
                caretaker.workingDays.join(", "),
            },
          ]}
        />

        <div>
          <h3>Supported hospitals</h3>

          {caretaker.hospitals.map(
            (hospital) => (
              <p
                key={hospital}
                className="muted"
              >
                {hospital}
              </p>
            )
          )}
        </div>

        <div>
          <h3>Support services</h3>

          <div className="tag-list">
            {caretaker.services.map(
              (item) => (
                <span
                  key={item}
                  className="tag"
                >
                  {item}
                </span>
              )
            )}
          </div>
        </div>

        <div>
          <h3>Customer feedback</h3>

          {reviews.length ? (
            reviews.map((review) => (
              <div
                key={review.id}
                className="bk-summary"
                style={{ marginTop: 10 }}
              >
                <strong>
                  {"★".repeat(review.rating)}
                  {" "}
                  {review.rating}/5
                </strong>

                <p className="bk-review-text">
                  {review.comment}
                </p>

                <small className="muted">
                  {formatDate(review.createdAt)}
                </small>
              </div>
            ))
          ) : (
            <p className="muted">
              No written feedback has been
              submitted in this demo session.
              Existing aggregate ratings are
              fictional baseline data.
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}

/* ========================================
   8. BOOKING REQUEST FORM
======================================== */

function BookingForm({
  caretaker,
  patients,
  initialStart,
  initialEnd,
  initialHospital,
  onClose,
  onSuccess,
}) {
  const eligiblePatients = patients.filter(
    (patient) =>
      patient.city === caretaker.city &&
      caretaker.hospitals.includes(
        patient.hospital
      )
  );

  const preferredPatient =
    eligiblePatients.find(
      (patient) =>
        patient.hospital === initialHospital
    ) || eligiblePatients[0];

  const [form, setForm] = useState({
    patientId: preferredPatient?.id || "",
    startDate: initialStart || todayISO(),
    endDate:
      initialEnd ||
      initialStart ||
      todayISO(),
    support: SUPPORT_OPTIONS[0],
    permissionConfirmed: false,
  });

  const action = useAction();

  function update(name, value) {
    setForm((previous) => {
      const next = {
        ...previous,
        [name]: value,
      };

      if (
        name === "startDate" &&
        next.endDate < value
      ) {
        next.endDate = value;
      }

      return next;
    });

    action.setError("");
  }

  const patient = eligiblePatients.find(
    (item) => item.id === form.patientId
  );

  const days = getServiceDays(
    form.startDate,
    form.endDate
  );

  const availability = availabilityError(
    caretaker,
    form.startDate,
    form.endDate
  );

  const total =
    days.length * caretaker.dailyCharge;

  async function submit(event) {
    event.preventDefault();

    const success = await action.run(
      () =>
        service.bookings.create({
          ...form,
          caretakerId: caretaker.id,
        })
    );

    if (success) {
      onSuccess(
        "Booking request submitted successfully."
      );
    }
  }

  return (
    <Modal
      open
      title="Request a caretaker"
      description={
        `${caretaker.name} · ${formatMoney(caretaker.dailyCharge)}/day`
      }
      onClose={
        action.busy ? undefined : onClose
      }
    >
      {eligiblePatients.length === 0 ? (
        <div className="bk-stack">
          <div className="info-message">
            Add a patient profile at one of
            this caretaker's supported hospitals
            before requesting a booking.
          </div>

          <a
            href={dashboardHref(
              "booker",
              "patients"
            )}
            className="btn btn-primary"
            onClick={onClose}
          >
            Manage Patient Profiles
          </a>
        </div>
      ) : (
        <form
          className="bk-form"
          onSubmit={submit}
        >
          <Field
            label="Select patient"
            value={form.patientId}
            onChange={(value) =>
              update("patientId", value)
            }
            options={eligiblePatients.map(
              (item) => ({
                value: item.id,
                label: item.name,
              })
            )}
          />

          {patient && (
            <div className="bk-summary">
              <strong>{patient.hospital}</strong>

              <p className="muted">
                {patient.city} ·{" "}
                {patient.relationship}
              </p>
            </div>
          )}

          <div className="bk-grid">
            <Field
              label="Start date"
              type="date"
              min={todayISO()}
              value={form.startDate}
              onChange={(value) =>
                update("startDate", value)
              }
              required
            />

            <Field
              label="End date"
              type="date"
              min={form.startDate}
              max={
                addDays(form.startDate, 29)
              }
              value={form.endDate}
              onChange={(value) =>
                update("endDate", value)
              }
              required
            />
          </div>

          <Field
            label="Required non-clinical support"
            value={form.support}
            options={SUPPORT_OPTIONS}
            onChange={(value) =>
              update("support", value)
            }
          />

          <div className="bk-summary">
            <strong>Booking price summary</strong>

            <div className="bk-summary-line">
              <span>Daily charge</span>

              <strong>
                {formatMoney(
                  caretaker.dailyCharge
                )}
              </strong>
            </div>

            <div className="bk-summary-line">
              <span>Service days</span>
              <strong>{days.length}</strong>
            </div>

            <div className="bk-summary-line">
              <span>Working hours per day</span>

              <strong>
                {caretaker.shiftHours} hours
              </strong>
            </div>

            <div className="bk-summary-line bk-summary-total">
              <span>Total charge</span>

              <strong>
                {formatMoney(total)}
              </strong>
            </div>
          </div>

          {availability ? (
            <ErrorMessage
              message={availability}
            />
          ) : (
            <StatusBadge type="success">
              Selected dates are available
            </StatusBadge>
          )}

          <label className="bk-checkbox">
            <input
              type="checkbox"
              checked={
                form.permissionConfirmed
              }
              onChange={(event) =>
                update(
                  "permissionConfirmed",
                  event.target.checked
                )
              }
            />

            I confirm that this fictional care
            arrangement represents permitted
            non-clinical support and requires
            hospital approval.
          </label>

          <ErrorMessage
            message={action.error}
          />

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={
              action.busy ||
              Boolean(availability) ||
              !form.permissionConfirmed ||
              !patient
            }
          >
            {action.busy
              ? "Submitting..."
              : "Submit Booking Request"}
          </button>

          <p className="bk-muted-small">
            No payment is collected at this stage.
            The request must first be accepted.
          </p>
        </form>
      )}
    </Modal>
  );
}

/* ========================================
   9. ADVANCED CARETAKER DISCOVERY
======================================== */

const initialFilters = {
  search: "",
  city: "",
  hospital: "",
  budget: "",
  language: "",
  experience: "",
  rating: "",
  startDate: "",
  endDate: "",
  availableOnly: true,
  sort: "rating",
};

function FindCare({
  data,
  notify,
}) {
  const [filters, setFilters] =
    useState(initialFilters);

  const [selectedId, setSelectedId] =
    useState(null);

  const [bookingId, setBookingId] =
    useState(null);

  function update(name, value) {
    setFilters((previous) => ({
      ...previous,
      [name]: value,

      ...(name === "city"
        ? { hospital: "" }
        : {}),

      ...(name === "startDate" &&
      previous.endDate &&
      previous.endDate < value
        ? { endDate: value }
        : {}),
    }));
  }

  function props(name) {
    return {
      value: filters[name],
      onChange: (value) =>
        update(name, value),
    };
  }

  const hasDateRange =
    filters.startDate &&
    filters.endDate;

  const partialDates =
    Boolean(filters.startDate) !==
    Boolean(filters.endDate);

  const invalidDateRange =
    hasDateRange &&
    (
      !getServiceDays(
        filters.startDate,
        filters.endDate
      ).length ||
      filters.startDate < todayISO()
    );

  const filtered = data.caretakers
    .filter((caretaker) => {
      const query =
        filters.search.trim().toLowerCase();

      const searchableText = [
        caretaker.name,
        caretaker.city,
        ...caretaker.languages,
        ...caretaker.services,
        ...caretaker.hospitals,
      ]
        .join(" ")
        .toLowerCase();

      if (
        !searchableText.includes(query)
      ) {
        return false;
      }

      if (
        filters.city &&
        caretaker.city !== filters.city
      ) {
        return false;
      }

      if (
        filters.hospital &&
        !caretaker.hospitals.includes(
          filters.hospital
        )
      ) {
        return false;
      }

      if (
        filters.budget &&
        caretaker.dailyCharge >
          Number(filters.budget)
      ) {
        return false;
      }

      if (
        filters.language &&
        !caretaker.languages.includes(
          filters.language
        )
      ) {
        return false;
      }

      if (
        filters.experience &&
        caretaker.experienceYears <
          Number(filters.experience)
      ) {
        return false;
      }

      if (
        filters.rating &&
        (caretaker.rating ?? 0) <
          Number(filters.rating)
      ) {
        return false;
      }

      if (
        filters.availableOnly &&
        caretaker.availability !==
          "available"
      ) {
        return false;
      }

      if (
        invalidDateRange ||
        partialDates
      ) {
        return false;
      }

      if (
        hasDateRange &&
        availabilityError(
          caretaker,
          filters.startDate,
          filters.endDate
        )
      ) {
        return false;
      }

      return true;
    })
    .sort((a, b) => {
      if (filters.sort === "price-low") {
        return a.dailyCharge - b.dailyCharge;
      }

      if (filters.sort === "price-high") {
        return b.dailyCharge - a.dailyCharge;
      }

      if (filters.sort === "experience") {
        return (
          b.experienceYears -
          a.experienceYears
        );
      }

      return (
        (b.rating ?? 0) -
        (a.rating ?? 0)
      );
    });

  const selected = data.caretakers.find(
    (person) => person.id === selectedId
  );

  const bookingCaretaker =
    data.caretakers.find(
      (person) => person.id === bookingId
    );

  function openBooking(id) {
    setSelectedId(null);
    setBookingId(id);
  }

  return (
    <div className="bk-stack">
      <div className="info-message">
        All caretaker profiles, hospitals,
        verification statuses, rates and
        availability information are
        fictional demonstration data.
      </div>

      <Card>
        <div className="bk-section-header">
          <h3>Find your preferred caretaker</h3>

          <button
            type="button"
            className="text-button"
            onClick={() =>
              setFilters(initialFilters)
            }
          >
            Reset Filters
          </button>
        </div>

        <div
          className="bk-filter-grid"
          style={{ marginTop: 18 }}
        >
          <Field
            label="Search"
            {...props("search")}
            placeholder="Name, language or service"
            type="search"
          />

          <Field
            label="City"
            {...props("city")}
            options={[
              {
                value: "",
                label: "All cities",
              },
              ...cities,
            ]}
          />

          <Field
            label="Hospital"
            {...props("hospital")}
            options={[
              {
                value: "",
                label: "All hospitals",
              },
              ...(
                filters.city
                  ? HOSPITALS[filters.city]
                  : Object.values(
                      HOSPITALS
                    ).flat()
              ),
            ]}
          />

          <Field
            label="Maximum daily budget"
            {...props("budget")}
            options={[
              {
                value: "",
                label: "Any budget",
              },
              {
                value: "800",
                label: "Up to ₹800",
              },
              {
                value: "1000",
                label: "Up to ₹1,000",
              },
              {
                value: "1500",
                label: "Up to ₹1,500",
              },
            ]}
          />

          <Field
            label="Preferred language"
            {...props("language")}
            options={[
              {
                value: "",
                label: "Any language",
              },
              ...languages,
            ]}
          />

          <Field
            label="Minimum experience"
            {...props("experience")}
            options={[
              {
                value: "",
                label: "Any experience",
              },
              {
                value: "1",
                label: "1+ year",
              },
              {
                value: "2",
                label: "2+ years",
              },
              {
                value: "3",
                label: "3+ years",
              },
            ]}
          />

          <Field
            label="Minimum rating"
            {...props("rating")}
            options={[
              {
                value: "",
                label: "Any rating",
              },
              {
                value: "4",
                label: "4.0 and above",
              },
              {
                value: "4.5",
                label: "4.5 and above",
              },
              {
                value: "4.8",
                label: "4.8 and above",
              },
            ]}
          />

          <Field
            label="Start date"
            {...props("startDate")}
            type="date"
            min={todayISO()}
          />

          <Field
            label="End date"
            {...props("endDate")}
            type="date"
            min={
              filters.startDate || todayISO()
            }
            max={
              filters.startDate
                ? addDays(
                    filters.startDate,
                    29
                  )
                : undefined
            }
          />

          <Field
            label="Sort by"
            {...props("sort")}
            options={[
              {
                value: "rating",
                label: "Highest rated",
              },
              {
                value: "price-low",
                label: "Price: Low to high",
              },
              {
                value: "price-high",
                label: "Price: High to low",
              },
              {
                value: "experience",
                label: "Most experienced",
              },
            ]}
          />
        </div>

        <label
          className="bk-checkbox"
          style={{ marginTop: 18 }}
        >
          <input
            type="checkbox"
            checked={filters.availableOnly}
            onChange={(event) =>
              update(
                "availableOnly",
                event.target.checked
              )
            }
          />

          Show currently available
          caretakers only
        </label>
      </Card>

      {partialDates && (
        <ErrorMessage
          message="Select both start and end dates to check date-specific availability."
        />
      )}

      {invalidDateRange && (
        <ErrorMessage
          message="Choose a valid future date range of up to 30 days."
        />
      )}

      <div className="bk-section-header">
        <strong aria-live="polite">
          {filtered.length} matching caretaker(s)
        </strong>

        <span className="bk-muted-small">
          Verified sample profiles only
        </span>
      </div>

      {filtered.length ? (
        <div className="bk-caretaker-grid">
          {filtered.map((person) => {
            const available =
              person.availability ===
              "available";

            return (
              <Card
                key={person.id}
                className="bk-caretaker-card"
              >
                <div className="bk-profile-top">
                  <Avatar name={person.name} />

                  <div className="bk-profile-copy">
                    <h3>{person.name}</h3>

                    <p className="muted">
                      {person.city}
                    </p>
                  </div>

                  <span
                    className="verified-icon"
                    title="Verified in sample data"
                  >
                    <Icon name="shield" />
                  </span>
                </div>

                <div className="badge-row">
                  <StatusBadge
                    type={
                      available
                        ? "success"
                        : "warning"
                    }
                  >
                    {available
                      ? "Available"
                      : "Unavailable"}
                  </StatusBadge>

                  <span className="rating">
                    <Icon
                      name="star"
                      size={16}
                    />

                    {person.rating ?? "New"}

                    {" "}
                    ({person.reviewCount})
                  </span>
                </div>

                <DetailGrid
                  items={[
                    {
                      label: "Experience",
                      value:
                        `${person.experienceYears} years`,
                    },
                    {
                      label: "Completed care",
                      value:
                        person.completedBookings,
                    },
                    {
                      label: "Languages",
                      value:
                        person.languages.join(", "),
                    },
                    {
                      label: "Working days",
                      value:
                        person.workingDays.join(", "),
                    },
                  ]}
                />

                <div className="bk-price-row">
                  <div>
                    <strong>
                      {formatMoney(
                        person.dailyCharge
                      )}
                    </strong>

                    <small>
                      Per {person.shiftHours}-hour day
                    </small>
                  </div>
                </div>

                <div className="bk-card-actions">
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() =>
                      setSelectedId(person.id)
                    }
                  >
                    View Profile
                  </button>

                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={!available}
                    onClick={() =>
                      openBooking(person.id)
                    }
                  >
                    Request Care
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No matching caretakers"
          description="Try changing the date range, location, budget or other search filters."
          icon="search"
          action={
            <button
              type="button"
              className="btn btn-outline"
              onClick={() =>
                setFilters(initialFilters)
              }
            >
              Clear Filters
            </button>
          }
        />
      )}

      <CaretakerProfile
        caretaker={selected}
        reviews={data.publicReviews.filter(
          (review) =>
            review.caretakerId === selectedId
        )}
        onClose={() =>
          setSelectedId(null)
        }
        onBook={() =>
          openBooking(selectedId)
        }
      />

      {bookingCaretaker && (
        <BookingForm
          key={bookingCaretaker.id}
          caretaker={bookingCaretaker}
          patients={data.patients}
          initialStart={filters.startDate}
          initialEnd={filters.endDate}
          initialHospital={filters.hospital}
          onClose={() =>
            setBookingId(null)
          }
          onSuccess={(message) => {
            setBookingId(null);
            notify(message);
          }}
        />
      )}
    </div>
  );
}

/* ========================================
   10. BOOKING DETAILS MODAL
======================================== */

function BookingDetails({
  booking,
  onClose,
}) {
  if (!booking) {
    return null;
  }

  return (
    <Modal
      open
      title="Booking details"
      description={booking.id}
      onClose={onClose}
      footer={
        <button
          type="button"
          className="btn btn-outline"
          onClick={onClose}
        >
          Close
        </button>
      }
    >
      <div className="bk-stack">
        <div className="badge-row">
          <BookingBadge
            status={booking.status}
          />

          <StatusBadge
            type={
              statusType(booking.paymentStatus)
            }
          >
            Payment:{" "}
            {capitalize(booking.paymentStatus)}
          </StatusBadge>
        </div>

        <DetailGrid
          items={[
            {
              label: "Caretaker",
              value: booking.caretakerName,
            },
            {
              label: "Patient",
              value: booking.patient.name,
            },
            {
              label: "Hospital",
              value: booking.hospital,
            },
            {
              label: "Location",
              value: booking.city,
            },
            {
              label: "Start date",
              value:
                formatDate(booking.startDate),
            },
            {
              label: "End date",
              value:
                formatDate(booking.endDate),
            },
            {
              label: "Service duration",
              value:
                `${booking.serviceDays} day(s)`,
            },
            {
              label: "Daily working hours",
              value:
                `${booking.shiftHours} hours`,
            },
            {
              label: "Daily charge",
              value:
                formatMoney(booking.dailyCharge),
            },
            {
              label: "Total booking charge",
              value:
                formatMoney(booking.totalAmount),
            },
            {
              label: "Requested support",
              value: booking.support,
            },
            {
              label: "Authorised contact",
              value: booking.patient.contactName,
            },
            {
              label: "Test contact number",
              value: booking.patient.contactPhone,
            },
          ]}
        />

        <div>
          <h3>Booking timeline</h3>

          {booking.timeline.map(
            (item, index) => (
              <div
                key={`${item.time}-${index}`}
                className="bk-timeline-item"
              >
                <span className="cb-activity-icon">
                  <Icon
                    name="clock"
                    size={18}
                  />
                </span>

                <div>
                  <BookingBadge
                    status={item.status}
                  />

                  <p
                    className="muted"
                    style={{ marginTop: 6 }}
                  >
                    {item.note}
                  </p>

                  <small className="bk-muted-small">
                    {formatDate(item.time)}
                  </small>
                </div>
              </div>
            )
          )}
        </div>

        <div>
          <h3>Care activity updates</h3>

          {booking.careUpdates?.length ? (
            booking.careUpdates.map(
              (item, index) => (
                <div
                  key={item.id || index}
                  className="bk-timeline-item"
                >
                  <span className="cb-activity-icon">
                    <Icon
                      name="activity"
                      size={18}
                    />
                  </span>

                  <div>
                    <strong>
                      {item.title || "Care update"}
                    </strong>

                    <p className="muted">
                      {item.message}
                    </p>

                    <small className="bk-muted-small">
                      {formatDate(
                        item.createdAt
                      )}
                    </small>
                  </div>
                </div>
              )
            )
          ) : (
            <p className="muted">
              No care activity updates have
              been submitted yet.
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}

/* ========================================
   11. PAYMENT AND CANCELLATION DIALOG
======================================== */

function BookingActionDialog({
  selection,
  onClose,
  onSuccess,
}) {
  const action = useAction();

  if (!selection) {
    return null;
  }

  const { booking, type } = selection;

  const isPayment = type === "pay";

  const refundable =
    !isPayment &&
    booking.paymentStatus === "paid";

  async function confirm() {
    const success = await action.run(
      () =>
        isPayment
          ? service.bookings.pay(booking.id)
          : service.bookings.cancel(booking.id)
    );

    if (success) {
      onSuccess(
        isPayment
          ? "Demo payment recorded. Booking confirmed."
          : refundable
            ? "Booking cancelled and demo refund recorded."
            : "Booking cancelled successfully."
      );
    }
  }

  return (
    <Modal
      open
      title={
        isPayment
          ? "Confirm simulated payment"
          : "Cancel booking?"
      }
      description={
        isPayment
          ? "No actual money will be collected."
          : "This will release the reserved booking dates."
      }
      onClose={
        action.busy ? undefined : onClose
      }
      footer={
        <>
          <button
            type="button"
            className="btn btn-outline"
            disabled={action.busy}
            onClick={onClose}
          >
            Go Back
          </button>

          <button
            type="button"
            className={`btn ${
              isPayment
                ? "btn-primary"
                : "cb-btn-danger"
            }`}
            disabled={action.busy}
            onClick={confirm}
          >
            {action.busy
              ? "Processing..."
              : isPayment
                ? "Simulate Payment"
                : "Confirm Cancellation"}
          </button>
        </>
      }
    >
      <div className="bk-stack">
        <DetailGrid
          items={[
            {
              label: "Caretaker",
              value: booking.caretakerName,
            },
            {
              label: "Patient",
              value: booking.patient.name,
            },
            {
              label: "Booking charge",
              value:
                formatMoney(booking.totalAmount),
            },
            {
              label: "Booking ID",
              value: booking.id,
            },
          ]}
        />

        <div className="info-message">
          {isPayment
            ? "This action creates a fictional transaction and confirms the booking."
            : refundable
              ? "A full simulated refund will be recorded. No real bank transaction will occur."
              : "Cancelling will end this booking request without collecting payment."}
        </div>

        <ErrorMessage
          message={action.error}
        />
      </div>
    </Modal>
  );
}

/* ========================================
   12. MY BOOKINGS
======================================== */

function MyBookings({
  data,
  notify,
}) {
  const [viewId, setViewId] =
    useState(null);

  const [selection, setSelection] =
    useState(null);

  const viewedBooking =
    data.bookings.find(
      (booking) => booking.id === viewId
    );

  const columns = [
    {
      key: "id",
      label: "Booking ID",
      render: (booking) => (
        <span title={booking.id}>
          {shortId(booking.id)}
        </span>
      ),
    },
    {
      key: "caretakerName",
      label: "Caretaker / Patient",
      render: (booking) => (
        <div>
          <strong>
            {booking.caretakerName}
          </strong>

          <p className="bk-muted-small">
            {booking.patient.name}
          </p>
        </div>
      ),
    },
    {
      key: "startDate",
      label: "Service dates",
      render: (booking) => (
        <div>
          {formatDate(booking.startDate)}

          <p className="bk-muted-small">
            to {formatDate(booking.endDate)}
          </p>
        </div>
      ),
    },
    {
      key: "totalAmount",
      label: "Total",
      render: (booking) =>
        formatMoney(booking.totalAmount),
    },
    {
      key: "status",
      label: "Booking status",
      render: (booking) => (
        <BookingBadge
          status={booking.status}
        />
      ),
    },
    {
      key: "paymentStatus",
      label: "Payment",
      render: (booking) => (
        <BookingBadge
          status={booking.paymentStatus}
        />
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (booking) => (
        <div className="bk-table-actions">
          <button
            type="button"
            className="text-button"
            onClick={() =>
              setViewId(booking.id)
            }
          >
            View
          </button>

          {canPay(booking) && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                setSelection({
                  type: "pay",
                  booking,
                })
              }
            >
              Pay
            </button>
          )}

          {canCancel(booking) && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() =>
                setSelection({
                  type: "cancel",
                  booking,
                })
              }
            >
              Cancel
            </button>
          )}

          {booking.status === "completed" &&
            !data.reviews.some(
              (review) =>
                review.bookingId === booking.id
            ) && (
              <a
                href={dashboardHref(
                  "booker",
                  "reviews"
                )}
                className="text-button"
              >
                Review
              </a>
            )}
        </div>
      ),
    },
  ];

  return (
    <div className="bk-stack">
      <div className="cb-stat-grid">
        <StatCard
          label="Pending requests"
          value={data.bookings.filter(
            (item) =>
              item.status === "pending"
          ).length}
          icon="clock"
          tone="warning"
        />

        <StatCard
          label="Confirmed bookings"
          value={data.bookings.filter(
            (item) =>
              item.status === "confirmed"
          ).length}
          icon="calendar"
          tone="success"
        />

        <StatCard
          label="Active assignments"
          value={data.bookings.filter(
            (item) =>
              item.status === "active"
          ).length}
          icon="activity"
          tone="info"
        />

        <StatCard
          label="Completed assignments"
          value={data.bookings.filter(
            (item) =>
              item.status === "completed"
          ).length}
          icon="check"
        />
      </div>

      <Card>
        <div className="bk-section-header">
          <div>
            <h3>Need additional care?</h3>

            <p className="muted">
              Explore the caretaker directory
              and create a new request.
            </p>
          </div>

          <a
            href={dashboardHref(
              "booker",
              "find-care"
            )}
            className="btn btn-primary"
          >
            + New Booking
          </a>
        </div>
      </Card>

      <DataTable
        title="Booking history"
        description="Manage and track your fictional booking records."
        rows={data.bookings}
        columns={columns}
        pageSize={5}
        filterKey="status"
        filterOptions={
          BOOKING_STATUSES.map(
            (status) => ({
              value: status,
              label: capitalize(status),
            })
          )
        }
        getSearchText={(booking) =>
          [
            booking.id,
            booking.caretakerName,
            booking.patient.name,
            booking.hospital,
            booking.status,
            booking.paymentStatus,
          ].join(" ")
        }
        emptyMessage="No matching bookings."
      />

      <BookingDetails
        booking={viewedBooking}
        onClose={() => setViewId(null)}
      />

      {selection && (
        <BookingActionDialog
          key={`${selection.type}-${selection.booking.id}`}
          selection={selection}
          onClose={() => setSelection(null)}
          onSuccess={(message) => {
            setSelection(null);
            notify(message);
          }}
        />
      )}
    </div>
  );
}

/* ========================================
   13. PAYMENT RECEIPT
======================================== */

function TransactionDetails({
  transaction,
  booking,
  onClose,
}) {
  if (!transaction) {
    return null;
  }

  return (
    <Modal
      open
      title="Demo transaction receipt"
      description="Not a real financial receipt"
      onClose={onClose}
      footer={
        <button
          type="button"
          className="btn btn-outline"
          onClick={onClose}
        >
          Close Receipt
        </button>
      }
    >
      <div className="bk-stack">
        <div
          className="bk-summary"
          style={{ textAlign: "center" }}
        >
          <Icon
            name="wallet"
            size={32}
          />

          <h2
            style={{
              color: "var(--primary-text)",
              marginTop: 10,
            }}
          >
            {formatMoney(transaction.amount)}
          </h2>

          <p className="muted">
            Simulated {transaction.type}
          </p>
        </div>

        <DetailGrid
          items={[
            {
              label: "Transaction ID",
              value: transaction.id,
            },
            {
              label: "Booking ID",
              value: transaction.bookingId,
            },
            {
              label: "Caretaker",
              value: booking?.caretakerName,
            },
            {
              label: "Transaction date",
              value:
                formatDate(
                  transaction.createdAt
                ),
            },
            {
              label: "Method",
              value: "Simulation",
            },
            {
              label: "Status",
              value:
                capitalize(transaction.status),
            },
          ]}
        />

        <div className="info-message">
          Demonstration record only. This
          receipt is not valid as proof of
          a real financial transaction.
        </div>
      </div>
    </Modal>
  );
}

/* ========================================
   14. PAYMENT MANAGEMENT
======================================== */

function Payments({
  data,
  notify,
}) {
  const [selectedId, setSelectedId] =
    useState(null);

  const [selection, setSelection] =
    useState(null);

  const pending =
    data.bookings.filter(canPay);

  const payments =
    data.transactions.filter(
      (item) => item.type === "payment"
    );

  const refunds =
    data.transactions.filter(
      (item) => item.type === "refund"
    );

  const gross = payments.reduce(
    (total, item) => total + item.amount,
    0
  );

  const refunded = refunds.reduce(
    (total, item) => total + item.amount,
    0
  );

  const outstanding = pending.reduce(
    (total, item) =>
      total + item.totalAmount,
    0
  );

  const selected =
    data.transactions.find(
      (item) => item.id === selectedId
    );

  return (
    <div className="bk-stack">
      <div className="info-message">
        All transactions in CareBridge are
        simulated. No UPI, bank account or
        card details are required.
      </div>

      <div className="cb-stat-grid">
        <StatCard
          label="Total payments"
          value={formatMoney(gross)}
          icon="wallet"
        />

        <StatCard
          label="Total refunds"
          value={formatMoney(refunded)}
          icon="activity"
          tone="info"
        />

        <StatCard
          label="Net expenditure"
          value={
            formatMoney(gross - refunded)
          }
          icon="check"
          tone="success"
        />

        <StatCard
          label="Awaiting payment"
          value={
            formatMoney(outstanding)
          }
          icon="clock"
          tone="warning"
        />
      </div>

      <DataTable
        title="Pending payments"
        description="Accepted bookings eligible for simulated payment."
        rows={pending}
        searchable={false}
        columns={[
          {
            key: "caretakerName",
            label: "Caretaker",
          },
          {
            key: "startDate",
            label: "Start date",
            render: (item) =>
              formatDate(item.startDate),
          },
          {
            key: "totalAmount",
            label: "Amount",
            render: (item) =>
              formatMoney(item.totalAmount),
          },
          {
            key: "actions",
            label: "Action",
            render: (item) => (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  setSelection({
                    type: "pay",
                    booking: item,
                  })
                }
              >
                Simulate Payment
              </button>
            ),
          },
        ]}
        emptyMessage="No payments are currently due."
      />

      <DataTable
        title="Transaction history"
        description="Simulated payments and refunds."
        rows={data.transactions}
        filterKey="type"
        filterOptions={[
          {
            value: "payment",
            label: "Payments",
          },
          {
            value: "refund",
            label: "Refunds",
          },
        ]}
        columns={[
          {
            key: "id",
            label: "Transaction",
            render: (item) => (
              <span title={item.id}>
                {shortId(item.id)}
              </span>
            ),
          },
          {
            key: "createdAt",
            label: "Date",
            render: (item) =>
              formatDate(item.createdAt),
          },
          {
            key: "type",
            label: "Type",
            render: (item) =>
              capitalize(item.type),
          },
          {
            key: "amount",
            label: "Amount",
            render: (item) =>
              formatMoney(item.amount),
          },
          {
            key: "status",
            label: "Status",
            render: () => (
              <StatusBadge type="success">
                Simulated
              </StatusBadge>
            ),
          },
          {
            key: "actions",
            label: "Receipt",
            render: (item) => (
              <button
                type="button"
                className="text-button"
                onClick={() =>
                  setSelectedId(item.id)
                }
              >
                View Receipt
              </button>
            ),
          },
        ]}
        emptyMessage="No transaction records."
      />

      <TransactionDetails
        transaction={selected}
        booking={data.bookings.find(
          (item) =>
            item.id === selected?.bookingId
        )}
        onClose={() => setSelectedId(null)}
      />

      {selection && (
        <BookingActionDialog
          selection={selection}
          onClose={() =>
            setSelection(null)
          }
          onSuccess={(message) => {
            setSelection(null);
            notify(message);
          }}
        />
      )}
    </div>
  );
}

/* ========================================
   15. REVIEW SUBMISSION FORM
======================================== */

function ReviewForm({
  booking,
  onClose,
  onSuccess,
}) {
  const [rating, setRating] =
    useState(0);

  const [comment, setComment] =
    useState("");

  const action = useAction();

  async function submit(event) {
    event.preventDefault();

    const success = await action.run(
      () =>
        service.reviews.create({
          bookingId: booking.id,
          rating,
          comment,
        })
    );

    if (success) {
      onSuccess(
        "Your review has been submitted."
      );
    }
  }

  return (
    <Modal
      open
      title="Rate your caretaker"
      description={
        `Review your completed booking with ${booking.caretakerName}.`
      }
      onClose={
        action.busy ? undefined : onClose
      }
    >
      <form
        className="bk-form"
        onSubmit={submit}
      >
        <div>
          <strong>Overall experience</strong>

          <div
            className="bk-stars"
            style={{ marginTop: 10 }}
          >
            {[1, 2, 3, 4, 5].map(
              (value) => (
                <button
                  key={value}
                  type="button"
                  className={`bk-star-button ${
                    rating >= value
                      ? "selected"
                      : ""
                  }`}
                  aria-label={
                    `Rate ${value} out of 5`
                  }
                  aria-pressed={
                    rating === value
                  }
                  onClick={() =>
                    setRating(value)
                  }
                >
                  {rating >= value
                    ? "★"
                    : "☆"}
                </button>
              )
            )}
          </div>

          <p
            className="muted"
            style={{ marginTop: 8 }}
          >
            {rating
              ? `${rating} out of 5`
              : "Select a rating"}
          </p>
        </div>

        <label className="field">
          <span>Share your experience</span>

          <textarea
            value={comment}
            onChange={(event) =>
              setComment(event.target.value)
            }
            placeholder="Describe the fictional caretaker's reliability, communication and everyday support."
            minLength={5}
            maxLength={500}
            required
          />

          <small className="bk-muted-small">
            {comment.length}/500 characters
          </small>
        </label>

        <div className="info-message">
          Do not include patient names, medical
          information, contact details or other
          private information in feedback.
          Reviews are visible to other demo bookers.
        </div>

        <ErrorMessage
          message={action.error}
        />

        <button
          type="submit"
          className="btn btn-primary btn-block"
          disabled={
            action.busy ||
            rating === 0 ||
            comment.trim().length < 5
          }
        >
          {action.busy
            ? "Submitting..."
            : "Submit Review"}
        </button>
      </form>
    </Modal>
  );
}

/* ========================================
   16. REVIEW MANAGEMENT
======================================== */

function Reviews({
  data,
  notify,
}) {
  const [selectedId, setSelectedId] =
    useState(null);

  const reviewedIds = new Set(
    data.reviews.map(
      (review) => review.bookingId
    )
  );

  const eligible = data.bookings.filter(
    (booking) =>
      booking.status === "completed" &&
      !reviewedIds.has(booking.id)
  );

  const selected = eligible.find(
    (booking) => booking.id === selectedId
  );

  const average = data.reviews.length
    ? (
        data.reviews.reduce(
          (total, review) =>
            total + review.rating,
          0
        ) / data.reviews.length
      ).toFixed(1)
    : "—";

  return (
    <div className="bk-stack">
      <div className="cb-stat-grid">
        <StatCard
          label="Reviews submitted"
          value={data.reviews.length}
          icon="star"
        />

        <StatCard
          label="Pending feedback"
          value={eligible.length}
          icon="clock"
          tone="warning"
        />

        <StatCard
          label="Average rating given"
          value={average}
          icon="activity"
          tone="success"
        />
      </div>

      <DataTable
        title="Bookings eligible for reviews"
        description="Only completed bookings can be reviewed."
        rows={eligible}
        searchable={false}
        columns={[
          {
            key: "caretakerName",
            label: "Caretaker",
          },
          {
            key: "endDate",
            label: "Completed date",
            render: (booking) =>
              formatDate(booking.endDate),
          },
          {
            key: "actions",
            label: "Feedback",
            render: (booking) => (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  setSelectedId(booking.id)
                }
              >
                Write Review
              </button>
            ),
          },
        ]}
        emptyMessage="No completed bookings are awaiting feedback."
      />

      <Card>
        <h3>My submitted reviews</h3>

        {data.reviews.length ? (
          <div className="bk-stack">
            {data.reviews.map((review) => (
              <div
                className="bk-summary"
                key={review.id}
              >
                <div className="bk-section-header">
                  <strong>
                    {review.caretakerName}
                  </strong>

                  <StatusBadge
                    type={
                      statusType(review.status)
                    }
                  >
                    {capitalize(review.status)}
                  </StatusBadge>
                </div>

                <div
                  style={{
                    color: "#b7791f",
                    margin: "8px 0",
                    fontSize: 18,
                  }}
                >
                  {"★".repeat(review.rating)}
                  {"☆".repeat(
                    5 - review.rating
                  )}
                </div>

                <p className="bk-review-text">
                  {review.comment}
                </p>

                <small className="bk-muted-small">
                  {formatDate(review.createdAt)}
                </small>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">
            You have not submitted any reviews.
          </p>
        )}
      </Card>

      {selected && (
        <ReviewForm
          booking={selected}
          onClose={() =>
            setSelectedId(null)
          }
          onSuccess={(message) => {
            setSelectedId(null);
            notify(message);
          }}
        />
      )}
    </div>
  );
}

/* ========================================
   17. MAIN BOOKER DASHBOARD
======================================== */

export default function BookerDashboard({
  section = "overview",
}) {
  const { user } = useApp();

  const data = useBookerData();

  const [toast, setToast] =
    useState(null);

  const notify = useCallback(
    (message, type = "success") => {
      setToast({
        message,
        type,
      });
    },
    []
  );

  const dismissToast = useCallback(
    () => setToast(null),
    []
  );

  const titles = {
    overview: "Your care overview",
    "find-care": "Find a caretaker",
    bookings: "My bookings",
    patients: "Patient profiles",
    payments: "Payments and transactions",
    reviews: "My reviews",
    profile: "My profile",
  };

  const descriptions = {
    overview:
      "Manage support for your loved ones.",
    "find-care":
      "Compare experience, prices, languages and date-specific availability.",
    bookings:
      "Request care, track booking status and manage reservations.",
    patients:
      "Manage fictional patient profiles and authorised contacts.",
    payments:
      "Track simulated payments, refunds and transaction records.",
    reviews:
      "Share feedback about completed care assignments.",
    profile:
      "View your CareBridge account details.",
  };

  let content;

  switch (section) {
    case "find-care":
      content = (
        <FindCare
          data={data}
          notify={notify}
        />
      );
      break;

    case "bookings":
      content = (
        <MyBookings
          data={data}
          notify={notify}
        />
      );
      break;

    case "patients":
      content = (
        <Patients
          data={data}
          notify={notify}
        />
      );
      break;

    case "payments":
      content = (
        <Payments
          data={data}
          notify={notify}
        />
      );
      break;

    case "reviews":
      content = (
        <Reviews
          data={data}
          notify={notify}
        />
      );
      break;

    case "profile":
      content = (
        <ProfileCard
          user={user}
          roleLabel="Booking Person"
        />
      );
      break;

    default:
      content = (
        <Overview
          user={user}
          data={data}
        />
      );
  }

  return (
    <div className="cb-booker">
      <BookerStyles />

      <PageHeader
        eyebrow="BOOKER WORKSPACE"
        title={
          titles[section] ||
          titles.overview
        }
        description={
          descriptions[section] ||
          descriptions.overview
        }
      />

      {content}

      <Toast
        message={toast?.message}
        type={toast?.type}
        onDismiss={dismissToast}
      />
    </div>
  );
}
