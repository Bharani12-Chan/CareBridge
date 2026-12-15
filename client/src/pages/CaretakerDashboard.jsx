import React, {
  useCallback,
  useState,
  useSyncExternalStore,
} from "react";

import api, {
  HOSPITALS,
  LANGUAGES,
  WORKING_DAYS,
  IDENTITY_TYPES,
  SUPPORTING_TYPES,
  CARE_UPDATE_TYPES,
  BOOKING_STATUSES,
  todayISO,
  dayType,
  getServiceDays,
} from "../services/api";

import { dashboardHref } from "../components/Layout";

import {
  PageHeader,
  Card,
  StatCard,
  StatusBadge,
  DataTable,
  Modal,
  Toast,
  ActivityList,
  ProfileCard,
  BarChart,
  Avatar,
  EmptyState,
  Icon,
  formatMoney,
} from "../components/UI";

const service = api.caretaker;

const cityOptions = Object.keys(HOSPITALS);

/* ========================================
   1. UTILITIES
======================================== */

function formatDate(value) {
  if (!value) return "—";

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

function badgeType(status) {
  if (
    [
      "verified",
      "approved",
      "confirmed",
      "completed",
      "paid",
      "available",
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

  if (
    [
      "rejected",
      "declined",
      "cancelled",
    ].includes(status)
  ) {
    return "danger";
  }

  return status === "active"
    ? "primary"
    : "neutral";
}

function Badge({ status }) {
  return (
    <StatusBadge type={badgeType(status)}>
      {capitalize(status)}
    </StatusBadge>
  );
}

function useAction(notify) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action, message) {
    if (busy) return false;

    setBusy(true);
    setError("");

    try {
      await action();

      if (message) notify?.(message);

      return true;
    } catch (err) {
      setError(
        err.message ||
        "Unable to complete this action."
      );

      return false;
    } finally {
      setBusy(false);
    }
  }

  return {
    busy,
    error,
    setError,
    run,
  };
}

function getMetrics(data) {
  const bookings = data.bookings;

  const completed = bookings.filter(
    (item) => item.status === "completed"
  );

  const earned = completed
    .filter((item) => item.paymentStatus === "paid")
    .reduce(
      (sum, item) => sum + item.totalAmount,
      0
    );

  const paidOut = data.payouts
    .filter((item) => item.status === "paid")
    .reduce(
      (sum, item) => sum + item.amount,
      0
    );

  return {
    pending: bookings.filter(
      (item) => item.status === "pending"
    ).length,

    upcoming: bookings.filter(
      (item) =>
        ["accepted", "confirmed"].includes(item.status) &&
        item.endDate >= todayISO()
    ).length,

    active: bookings.filter(
      (item) => item.status === "active"
    ).length,

    completed: completed.length,

    earned,
    paidOut,
    pendingPayout: Math.max(0, earned - paidOut),
  };
}

/* ========================================
   2. SCOPED DASHBOARD STYLES
======================================== */

function CaretakerStyles() {
  return (
    <style>{`
      .cb-caretaker .ct-stack,
      .cb-caretaker .ct-form {
        display: flex;
        flex-direction: column;
        gap: 18px;
      }

      .cb-caretaker .ct-grid {
        display: grid;
        grid-template-columns:
          repeat(2, minmax(0, 1fr));
        gap: 16px;
      }

      .cb-caretaker .ct-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
      }

      .cb-caretaker .ct-small {
        color: var(--text-muted);
        font-size: 11px;
      }

      .cb-caretaker .ct-choice-group {
        min-width: 0;
        padding: 0;
        margin: 0;
        border: 0;
      }

      .cb-caretaker .ct-choice-group legend {
        margin-bottom: 10px;
        color: var(--text-secondary);
        font-size: 13px;
        font-weight: 650;
      }

      .cb-caretaker .ct-choices {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .cb-caretaker .ct-choice {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 10px 12px;
        border: 1px solid var(--border);
        border-radius: 10px;
        background: var(--surface);
        color: var(--text-secondary);
        font-size: 12px;
        cursor: pointer;
      }

      .cb-caretaker .ct-choice.selected {
        background: var(--primary-soft);
        border-color: var(--primary);
        color: var(--primary-text);
      }

      .cb-caretaker .ct-checkbox {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        color: var(--text-secondary);
        font-size: 12px;
        cursor: pointer;
      }

      .cb-caretaker input[type="checkbox"] {
        flex-shrink: 0;
        accent-color: var(--primary);
      }

      .cb-caretaker .ct-document-box {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        padding: 24px 16px;
        background: var(--surface-alt);
        border: 1px dashed var(--border);
        border-radius: 14px;
        text-align: center;
      }

      .cb-caretaker .ct-document-box svg {
        color: var(--primary-text);
      }

      .cb-caretaker .ct-calendar {
        display: grid;
        grid-template-columns:
          repeat(7, minmax(0, 1fr));
        gap: 7px;
        margin-top: 20px;
      }

      .cb-caretaker .ct-calendar-label {
        color: var(--text-muted);
        font-size: 11px;
        font-weight: 650;
        text-align: center;
      }

      .cb-caretaker .ct-date {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 4px;
        min-width: 0;
        min-height: 62px;
        padding: 5px 2px;
        border: 1px solid var(--border);
        border-radius: 10px;
        background: var(--surface);
        color: var(--text);
        font-size: 13px;
        font-weight: 650;
      }

      .cb-caretaker .ct-date small {
        font-size: 9px;
        font-weight: 500;
      }

      .cb-caretaker .ct-date.free {
        background: var(--success-soft);
        color: var(--success);
      }

      .cb-caretaker .ct-date.blocked {
        background: var(--danger-soft);
        color: var(--danger);
      }

      .cb-caretaker .ct-date.reserved {
        background: var(--info-soft);
        color: var(--info);
      }

      .cb-caretaker .ct-date.off,
      .cb-caretaker .ct-date.past {
        background: var(--surface-alt);
        color: var(--text-muted);
      }

      .cb-caretaker .ct-date.today {
        border: 2px solid var(--primary);
      }

      .cb-caretaker .ct-date:disabled {
        opacity: 0.75;
      }

      .cb-caretaker .ct-calendar-legend {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        margin-top: 18px;
      }

      .cb-caretaker .ct-legend-item {
        display: flex;
        align-items: center;
        gap: 6px;
        color: var(--text-secondary);
        font-size: 11px;
      }

      .cb-caretaker .ct-legend-dot {
        width: 11px;
        height: 11px;
        border-radius: 3px;
      }

      .cb-caretaker .ct-summary {
        padding: 16px;
        border: 1px solid var(--border);
        background: var(--surface-alt);
        border-radius: 12px;
      }

      .cb-caretaker .ct-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }

      .cb-caretaker .ct-actions .btn {
        min-height: 34px;
        padding: 7px 11px;
        font-size: 11px;
      }

      .cb-caretaker .ct-timeline {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .cb-caretaker .ct-timeline-item {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding-bottom: 12px;
        border-bottom: 1px solid var(--border);
      }

      .cb-caretaker .ct-timeline-item:last-child {
        border-bottom: 0;
      }

      .cb-caretaker .ct-feedback {
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }

      .cb-caretaker .ct-rate-stars {
        color: var(--warning);
        font-size: 19px;
      }

      .cb-caretaker .ct-booking-grid {
        display: grid;
        grid-template-columns:
          repeat(auto-fit,
            minmax(min(100%, 270px), 1fr));
        gap: 16px;
      }

      .cb-caretaker .ct-booking-card {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .cb-caretaker .ct-booking-card .ct-actions {
        margin-top: auto;
      }

      @media (max-width: 600px) {
        .cb-caretaker .ct-grid {
          grid-template-columns: 1fr;
        }

        .cb-caretaker .ct-calendar {
          gap: 3px;
        }

        .cb-caretaker .ct-date {
          min-height: 43px;
          font-size: 12px;
          border-radius: 7px;
        }

        .cb-caretaker .ct-date small {
          display: none;
        }

        .cb-caretaker .ct-calendar-label {
          font-size: 10px;
        }
      }
    `}</style>
  );
}

/* ========================================
   3. COMMON FORM COMPONENTS
======================================== */

function Field({
  label,
  options,
  value,
  onChange,
  type = "text",
  ...props
}) {
  return (
    <label className="field">
      <span>{label}</span>

      {options ? (
        <select
          {...props}
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
        >
          {options.map((option) => {
            const item =
              typeof option === "string"
                ? {
                    value: option,
                    label: option,
                  }
                : option;

            return (
              <option
                key={item.value}
                value={item.value}
              >
                {item.label}
              </option>
            );
          })}
        </select>
      ) : (
        <input
          {...props}
          type={type}
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
        />
      )}
    </label>
  );
}

function Choices({
  label,
  options,
  selected,
  onChange,
}) {
  return (
    <fieldset className="ct-choice-group">
      <legend>{label}</legend>

      <div className="ct-choices">
        {options.map((item) => (
          <label
            key={item}
            className={`ct-choice ${
              selected.includes(item)
                ? "selected"
                : ""
            }`}
          >
            <input
              type="checkbox"
              checked={selected.includes(item)}
              onChange={() =>
                onChange(
                  selected.includes(item)
                    ? selected.filter(
                        (value) => value !== item
                      )
                    : [...selected, item]
                )
              }
            />

            {item}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Checkbox({
  checked,
  onChange,
  children,
}) {
  return (
    <label className="ct-checkbox">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) =>
          onChange(event.target.checked)
        }
      />

      {children}
    </label>
  );
}

function Details({ items }) {
  return (
    <div className="cb-detail-grid">
      {items.map(({ label, value }) => (
        <div
          className="cb-detail-item"
          key={label}
        >
          <span>{label}</span>

          <strong>
            {value ?? "Not provided"}
          </strong>
        </div>
      ))}
    </div>
  );
}

function ErrorMessage({ message }) {
  return message ? (
    <div className="error-message" role="alert">
      {message}
    </div>
  ) : null;
}

/* ========================================
   4. CARETAKER OVERVIEW
======================================== */

function Overview({ data }) {
  const profile = data.profile;

  const metrics = getMetrics(data);

  return (
    <div className="ct-stack">
      <section className="cb-welcome-panel">
        <div>
          <div
            className="badge-row"
            style={{ marginBottom: 12 }}
          >
            <Badge
              status={profile.verificationStatus}
            />

            <Badge
              status={profile.availability}
            />
          </div>

          <h2>Welcome, {profile.name}.</h2>

          <p>
            Manage your availability, incoming
            requests, care assignments and earnings.
          </p>
        </div>

        <a
          className="btn btn-primary"
          href={dashboardHref(
            "caretaker",
            profile.verificationStatus === "verified"
              ? "bookings"
              : "verification"
          )}
        >
          {profile.verificationStatus === "verified"
            ? "View Bookings"
            : "Complete Verification"}
        </a>
      </section>

      {profile.verificationStatus !== "verified" && (
        <div className="info-message">
          Your profile requires admin approval
          before receiving or accepting care requests.
        </div>
      )}

      <div className="cb-stat-grid">
        <StatCard
          label="Daily charge"
          value={formatMoney(profile.dailyCharge)}
          description={
            `${profile.shiftHours || 8}-hour shift`
          }
          icon="wallet"
          tone="success"
        />

        <StatCard
          label="New booking requests"
          value={metrics.pending}
          description="Awaiting your response"
          icon="calendar"
          tone="warning"
        />

        <StatCard
          label="Completed bookings"
          value={profile.completedBookings || 0}
          description="Includes fictional baseline"
          icon="check"
        />

        <StatCard
          label="Customer rating"
          value={
            profile.rating == null
              ? "New"
              : `${profile.rating}/5`
          }
          description={
            `${profile.reviewCount || 0} reviews`
          }
          icon="star"
          tone="info"
        />
      </div>

      <div className="cb-two-column">
        <Card>
          <h3>Work summary</h3>

          <Details items={[
            {
              label: "Upcoming assignments",
              value: metrics.upcoming,
            },
            {
              label: "Active care",
              value: metrics.active,
            },
            {
              label: "Recorded gross earnings",
              value: formatMoney(metrics.earned),
            },
            {
              label: "Pending simulated payout",
              value: formatMoney(metrics.pendingPayout),
            },
          ]} />
        </Card>

        <ActivityList
          title="Quick actions"
          items={[
            {
              id: "requests",
              title: "Review booking requests",
              description:
                `${metrics.pending} pending request(s).`,
              icon: "calendar",
              href: dashboardHref(
                "caretaker",
                "bookings"
              ),
            },
            {
              id: "schedule",
              title: "Manage your schedule",
              description:
                "Set rates, working days and availability.",
              icon: "clock",
              href: dashboardHref(
                "caretaker",
                "availability"
              ),
            },
            {
              id: "earnings",
              title: "Track earnings",
              description:
                "View completed assignment income.",
              icon: "wallet",
              href: dashboardHref(
                "caretaker",
                "earnings"
              ),
            },
          ]}
        />
      </div>

      <DataTable
        title="Recent assignments"
        description="Latest records from the shared demo service."
        rows={data.bookings.slice(0, 5)}
        searchable={false}
        columns={[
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
              <Badge status={item.status} />
            ),
          },
        ]}
        emptyMessage="No assignments recorded yet."
      />
    </div>
  );
}

/* ========================================
   5. PROFESSIONAL PROFILE EDITOR
======================================== */

function ProfessionalEditor({
  profile,
  notify,
}) {
  const [form, setForm] = useState({
    city:
      cityOptions.includes(profile.city)
        ? profile.city
        : cityOptions[0],

    experienceYears:
      String(profile.experienceYears ?? 0),

    dailyCharge:
      String(profile.dailyCharge ?? ""),

    shiftHours:
      String(profile.shiftHours || 8),

    languages: [...(profile.languages || [])],

    workingDays: [...(profile.workingDays || [])],

    hospitals: [...(profile.hospitals || [])],
  });

  const action = useAction(notify);

  function update(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,

      ...(name === "city"
        ? { hospitals: [] }
        : {}),
    }));

    action.setError("");
  }

  function props(name) {
    return {
      value: form[name],
      onChange: (value) => update(name, value),
    };
  }

  async function submit(event) {
    event.preventDefault();

    await action.run(
      () => service.updateProfile(form),
      "Professional profile saved."
    );
  }

  return (
    <Card>
      <h3>Professional details and pricing</h3>

      <p className="muted">
        Update your profile, supported hospitals,
        daily charges and working preferences.
      </p>

      <form
        className="ct-form"
        style={{ marginTop: 20 }}
        onSubmit={submit}
      >
        <div className="ct-grid">
          <Field
            label="Service city"
            options={cityOptions}
            {...props("city")}
          />

          <Field
            label="Experience in years"
            type="number"
            min="0"
            max="60"
            required
            {...props("experienceYears")}
          />

          <Field
            label="Daily charge (₹)"
            type="number"
            min="1"
            max="100000"
            required
            {...props("dailyCharge")}
          />

          <Field
            label="Working hours per day"
            options={[
              { value: "4", label: "4 hours" },
              { value: "8", label: "8 hours" },
              { value: "12", label: "12 hours" },
            ]}
            {...props("shiftHours")}
          />
        </div>

        <Choices
          label="Languages"
          options={LANGUAGES}
          selected={form.languages}
          onChange={(value) =>
            update("languages", value)
          }
        />

        <Choices
          label="Working days"
          options={WORKING_DAYS}
          selected={form.workingDays}
          onChange={(value) =>
            update("workingDays", value)
          }
        />

        <Choices
          label="Supported demo hospitals"
          options={HOSPITALS[form.city] || []}
          selected={form.hospitals}
          onChange={(value) =>
            update("hospitals", value)
          }
        />

        <div className="info-message">
          Updated rates apply to new booking requests
          only. Existing booking prices are preserved.
          Schedule changes cannot conflict with
          existing reservations.
        </div>

        <ErrorMessage message={action.error} />

        <button
          type="submit"
          className="btn btn-primary"
          disabled={action.busy}
        >
          {action.busy
            ? "Saving..."
            : "Save Professional Details"}
        </button>
      </form>
    </Card>
  );
}
/* ========================================
   6. VERIFICATION DOCUMENT FORM
======================================== */

function DocumentForm({
  onClose,
  notify,
}) {
  const [form, setForm] = useState({
    identityType: "",
    identitySubmitted: false,
    supportingDocument: "",
    adultConfirmed: false,
    careScopeAccepted: false,
  });

  const action = useAction(notify);

  function update(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,

      ...(name === "identityType"
        ? { identitySubmitted: false }
        : {}),
    }));

    action.setError("");
  }

  async function submit(event) {
    event.preventDefault();

    const success = await action.run(
      () => service.submitDocuments(form),
      "Demo documents submitted for review."
    );

    if (success) onClose();
  }

  return (
    <Modal
      open
      title="Submit verification documents"
      description="No real files or identity numbers are required."
      onClose={
        action.busy ? undefined : onClose
      }
    >
      <form
        className="ct-form"
        onSubmit={submit}
      >
        <Field
          label="Identity document type"
          value={form.identityType}
          options={[
            {
              value: "",
              label: "Select document",
            },
            ...IDENTITY_TYPES,
          ]}
          onChange={(value) =>
            update("identityType", value)
          }
        />

        <div className="ct-document-box">
          <Icon
            name={
              form.identitySubmitted
                ? "check"
                : "file"
            }
            size={32}
          />

          <strong>
            {form.identitySubmitted
              ? "Simulated document attached"
              : "Attach simulated identity document"}
          </strong>

          <p className="muted">
            This creates a fictional document record,
            not an actual document upload.
          </p>

          <button
            type="button"
            className="btn btn-outline"
            disabled={!form.identityType}
            onClick={() =>
              update(
                "identitySubmitted",
                !form.identitySubmitted
              )
            }
          >
            {form.identitySubmitted
              ? "Remove Demo Document"
              : "Attach Demo Document"}
          </button>
        </div>

        <Field
          label="Supporting document"
          value={form.supportingDocument}
          options={SUPPORTING_TYPES.map(
            (item) => ({
              value: item,
              label: item || "None / Not applicable",
            })
          )}
          onChange={(value) =>
            update("supportingDocument", value)
          }
        />

        <Checkbox
          checked={form.adultConfirmed}
          onChange={(value) =>
            update("adultConfirmed", value)
          }
        >
          I confirm that I am at least 18 years old.
        </Checkbox>

        <Checkbox
          checked={form.careScopeAccepted}
          onChange={(value) =>
            update("careScopeAccepted", value)
          }
        >
          I understand that all services must
          be limited to permitted non-clinical
          assistance and follow hospital rules.
        </Checkbox>

        <ErrorMessage message={action.error} />

        <button
          type="submit"
          className="btn btn-primary"
          disabled={
            action.busy ||
            !form.identitySubmitted ||
            !form.adultConfirmed ||
            !form.careScopeAccepted
          }
        >
          {action.busy
            ? "Submitting..."
            : "Submit for Verification"}
        </button>
      </form>
    </Modal>
  );
}

/* ========================================
   7. VERIFICATION SECTION
======================================== */

function Verification({
  profile,
  notify,
}) {
  const [open, setOpen] = useState(false);

  const verified =
    profile.verificationStatus === "verified";

  const documents = profile.documents || [];

  const submitted = documents.length > 0;

  const steps = [
    {
      title: "Account created",
      done: true,
    },
    {
      title: "Document submission",
      done: submitted,
    },
    {
      title: "Admin verification",
      done: verified,
    },
    {
      title: "Eligible for activation",
      done: verified,
    },
  ];

  return (
    <div className="ct-stack">
      <Card>
        <div className="ct-row">
          <div>
            <h3>Verification status</h3>

            <p className="muted">
              {verified
                ? "Your profile is approved in the demo system."
                : profile.verificationStatus === "rejected"
                  ? "Your profile requires resubmission."
                  : "Your profile is awaiting verification."}
            </p>
          </div>

          <Badge
            status={profile.verificationStatus}
          />
        </div>

        {profile.verificationNote && (
          <div
            className="info-message"
            style={{ marginTop: 15 }}
          >
            {profile.verificationNote}
          </div>
        )}

        {!verified && (
          <div
            className="ct-actions"
            style={{ marginTop: 18 }}
          >
            <a
              className="btn btn-outline"
              href={dashboardHref(
                "caretaker",
                "profile"
              )}
            >
              Complete Profile
            </a>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setOpen(true)}
            >
              {submitted
                ? "Resubmit Documents"
                : "Submit Documents"}
            </button>
          </div>
        )}
      </Card>

      <Card>
        <h3>Verification journey</h3>

        <div className="cb-verification-list">
          {steps.map((step, index) => (
            <div
              key={step.title}
              className="cb-verification-step"
            >
              <span
                className={`cb-verification-number ${
                  step.done ? "completed" : ""
                }`}
              >
                {step.done
                  ? <Icon name="check" size={18} />
                  : index + 1}
              </span>

              <div>
                <strong>{step.title}</strong>

                <div style={{ marginTop: 6 }}>
                  <StatusBadge
                    type={
                      step.done
                        ? "success"
                        : "warning"
                    }
                  >
                    {step.done
                      ? "Completed"
                      : "Not completed"}
                  </StatusBadge>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <DataTable
        title="Verification documents"
        description="Simulated records only."
        searchable={false}
        rows={documents}
        columns={[
          {
            key: "type",
            label: "Document type",
          },
          {
            key: "simulated",
            label: "Record type",
            render: () => "Simulation",
          },
          {
            key: "status",
            label: "Review status",
            render: (item) => (
              <Badge status={item.status} />
            ),
          },
        ]}
        emptyMessage="No documents submitted."
      />

      {open && (
        <DocumentForm
          notify={notify}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}

/* ========================================
   8. INTERACTIVE AVAILABILITY CALENDAR
======================================== */

function Calendar({
  profile,
  reservedDates,
  notify,
}) {
  const [month, setMonth] = useState(() => {
    const today = new Date();

    return {
      year: today.getFullYear(),
      month: today.getMonth(),
    };
  });

  const action = useAction(notify);

  const today = todayISO();

  const first = new Date(
    month.year,
    month.month,
    1
  );

  const lastDay = new Date(
    month.year,
    month.month + 1,
    0
  ).getDate();

  // Monday is the first calendar column.

  const leadingDays =
    (first.getDay() + 6) % 7;

  const cells = [
    ...Array(leadingDays).fill(null),

    ...Array.from(
      { length: lastDay },
      (_, index) => index + 1
    ),
  ];

  function changeMonth(amount) {
    const date = new Date(
      month.year,
      month.month + amount,
      1
    );

    setMonth({
      year: date.getFullYear(),
      month: date.getMonth(),
    });
  }

  function dateISO(day) {
    return [
      month.year,
      String(month.month + 1).padStart(2, "0"),
      String(day).padStart(2, "0"),
    ].join("-");
  }

  function dateStatus(date) {
    if (date < today) return "past";

    if (reservedDates.includes(date)) {
      return "reserved";
    }

    if (profile.blockedDates?.includes(date)) {
      return "blocked";
    }

    if (!profile.workingDays?.includes(dayType(date))) {
      return "off";
    }

    return "free";
  }

  const labels = {
    free: "Working",
    blocked: "Blocked",
    reserved: "Reserved",
    off: "Day off",
    past: "Past",
  };

  const legend = [
    {
      label: "Working day",
      color: "var(--success)",
    },
    {
      label: "Reserved",
      color: "var(--info)",
    },
    {
      label: "Blocked",
      color: "var(--danger)",
    },
    {
      label: "Day off / past",
      color: "var(--text-muted)",
    },
  ];

  const isCurrentMonth =
    month.year === Number(today.slice(0, 4)) &&
    month.month === Number(today.slice(5, 7)) - 1;

  async function toggle(date) {
    await action.run(
      () => service.toggleBlockedDate(date),
      "Calendar availability updated."
    );
  }

  return (
    <Card>
      <div className="ct-row">
        <div>
          <h3>Availability calendar</h3>

          <p className="muted">
            Select a working date to block or unblock it.
          </p>
        </div>

        <div className="ct-actions">
          <button
            type="button"
            className="icon-button"
            aria-label="Previous month"
            disabled={isCurrentMonth}
            onClick={() => changeMonth(-1)}
          >
            <Icon name="chevronLeft" />
          </button>

          <strong>
            {first.toLocaleDateString("en-IN", {
              month: "long",
              year: "numeric",
            })}
          </strong>

          <button
            type="button"
            className="icon-button"
            aria-label="Next month"
            onClick={() => changeMonth(1)}
          >
            <Icon name="chevronRight" />
          </button>
        </div>
      </div>

      <div className="ct-calendar">
        {[
          "Mon",
          "Tue",
          "Wed",
          "Thu",
          "Fri",
          "Sat",
          "Sun",
        ].map((day) => (
          <span
            className="ct-calendar-label"
            key={day}
          >
            {day}
          </span>
        ))}

        {cells.map((day, index) => {
          if (day === null) {
            return <span key={`blank-${index}`} />;
          }

          const date = dateISO(day);
          const status = dateStatus(date);

          const canToggle =
            ["free", "blocked"].includes(status);

          return (
            <button
              type="button"
              key={date}
              title={`${date}: ${labels[status]}`}
              aria-label={`${date}: ${labels[status]}`}
              aria-pressed={
                canToggle
                  ? status === "blocked"
                  : undefined
              }
              className={`ct-date ${status} ${
                date === today ? "today" : ""
              }`}
              disabled={
                !canToggle || action.busy
              }
              onClick={() => toggle(date)}
            >
              {day}

              <small>{labels[status]}</small>
            </button>
          );
        })}
      </div>

      <div className="ct-calendar-legend">
        {legend.map((item) => (
          <span
            key={item.label}
            className="ct-legend-item"
          >
            <span
              className="ct-legend-dot"
              style={{
                background: item.color,
              }}
            />

            {item.label}
          </span>
        ))}
      </div>

      <p
        className="ct-small"
        style={{ marginTop: 14 }}
      >
        Working days indicate schedule preferences.
        Verification and overall availability also
        determine whether requests can be received.
        Reserved dates cannot be blocked.
      </p>

      <ErrorMessage message={action.error} />
    </Card>
  );
}

/* ========================================
   9. AVAILABILITY MANAGEMENT
======================================== */

function Availability({
  data,
  notify,
}) {
  const profile = data.profile;

  const action = useAction(notify);

  const available =
    profile.availability === "available";

  const verified =
    profile.verificationStatus === "verified";

  async function toggleAvailability() {
    await action.run(
      () => service.setAvailability(
        available
          ? "unavailable"
          : "available"
      ),
      available
        ? "New booking requests paused."
        : "You are available for new requests."
    );
  }

  return (
    <div className="ct-stack">
      <Card>
        <div className="ct-row">
          <div>
            <h3>Accept new booking requests</h3>

            <p className="muted">
              Pausing availability does not cancel
              any existing booking or assignment.
            </p>
          </div>

          <Badge status={profile.availability} />
        </div>

        <button
          type="button"
          className={`btn ${
            available
              ? "btn-outline"
              : "btn-primary"
          }`}
          style={{ marginTop: 16 }}
          disabled={
            action.busy ||
            (!verified && !available)
          }
          onClick={toggleAvailability}
        >
          {action.busy
            ? "Updating..."
            : available
              ? "Pause New Requests"
              : "Enable Availability"}
        </button>

        {!verified && (
          <p
            className="ct-small"
            style={{ marginTop: 10 }}
          >
            Verification is required to enable bookings.
          </p>
        )}

        <ErrorMessage message={action.error} />
      </Card>

      <div className="cb-stat-grid">
        <StatCard
          label="Daily charge"
          value={formatMoney(profile.dailyCharge)}
          icon="wallet"
        />

        <StatCard
          label="Shift duration"
          value={`${profile.shiftHours || 8} hrs`}
          icon="clock"
        />

        <StatCard
          label="Reserved future dates"
          value={data.reservedDates.filter(
            (date) => date >= todayISO()
          ).length}
          icon="calendar"
          tone="info"
        />

        <StatCard
          label="Blocked future dates"
          value={(profile.blockedDates || []).filter(
            (date) => date >= todayISO()
          ).length}
          icon="calendar"
          tone="warning"
        />
      </div>

      <Calendar
        profile={profile}
        reservedDates={data.reservedDates}
        notify={notify}
      />

      <ProfessionalEditor
        profile={profile}
        notify={notify}
      />
    </div>
  );
}
/* ========================================
   10. BOOKING ACTION ELIGIBILITY
======================================== */

function hasCheckedInToday(booking) {
  return (booking.checkIns || []).some(
    (item) => item.date === todayISO()
  );
}

function canCheckIn(booking, verified) {
  const today = todayISO();

  return (
    verified &&
    ["confirmed", "active"].includes(booking.status) &&
    booking.paymentStatus === "paid" &&
    today >= booking.startDate &&
    today <= booking.endDate &&
    !hasCheckedInToday(booking)
  );
}

function canUpdateCare(booking, verified) {
  return (
    verified &&
    booking.status === "active" &&
    booking.paymentStatus === "paid" &&
    todayISO() >= booking.startDate &&
    todayISO() <= booking.endDate &&
    hasCheckedInToday(booking)
  );
}

function canComplete(booking, verified) {
  const days = getServiceDays(
    booking.startDate,
    booking.endDate
  );

  return (
    verified &&
    booking.status === "active" &&
    booking.paymentStatus === "paid" &&
    todayISO() >= booking.endDate &&
    days.length > 0 &&
    days.every(
      (date) =>
        (booking.checkIns || []).some(
          (item) => item.date === date
        )
    )
  );
}

/* ========================================
   11. BOOKING DETAILS
======================================== */

function BookingDetails({
  booking,
  onClose,
}) {
  if (!booking) return null;

  const checkedDays =
    booking.checkIns?.length || 0;

  return (
    <Modal
      open
      title="Assignment details"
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
      <div className="ct-stack">
        <div className="badge-row">
          <Badge status={booking.status} />

          <StatusBadge
            type={badgeType(booking.paymentStatus)}
          >
            Payment: {capitalize(booking.paymentStatus)}
          </StatusBadge>
        </div>

        <Details items={[
          {
            label: "Fictional patient",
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
            value: formatDate(booking.startDate),
          },
          {
            label: "End date",
            value: formatDate(booking.endDate),
          },
          {
            label: "Service days",
            value: booking.serviceDays,
          },
          {
            label: "Working hours per day",
            value: `${booking.shiftHours} hours`,
          },
          {
            label: "Original daily charge",
            value: formatMoney(booking.dailyCharge),
          },
          {
            label: "Total assignment charge",
            value: formatMoney(booking.totalAmount),
          },
          {
            label: "Requested assistance",
            value: booking.support,
          },
          {
            label: "Authorised contact",
            value:
              booking.patient.contactName ||
              "Not shared at this stage",
          },
          {
            label: "Test contact number",
            value:
              booking.patient.contactPhone ||
              "Not shared at this stage",
          },
        ]} />

        <div className="ct-summary">
          <div className="ct-row">
            <strong>Daily check-ins</strong>

            <strong>
              {checkedDays}/{booking.serviceDays}
            </strong>
          </div>

          <progress
            value={checkedDays}
            max={booking.serviceDays}
            style={{
              width: "100%",
              marginTop: 10,
              accentColor: "var(--primary)",
            }}
          />

          {(booking.checkIns || []).map(
            (item) => (
              <p
                className="muted"
                key={item.date}
                style={{ marginTop: 8 }}
              >
                ✓ {formatDate(item.date)}
              </p>
            )
          )}

          {!checkedDays && (
            <p className="muted">
              No check-ins recorded.
            </p>
          )}
        </div>

        <div>
          <h3>Booking timeline</h3>

          <div className="ct-timeline">
            {booking.timeline.map(
              (item, index) => (
                <div
                  className="ct-timeline-item"
                  key={`${item.time}-${index}`}
                >
                  <span className="cb-activity-icon">
                    <Icon name="clock" size={18} />
                  </span>

                  <div>
                    <Badge status={item.status} />

                    <p
                      className="ct-feedback muted"
                      style={{ marginTop: 5 }}
                    >
                      {item.note}
                    </p>

                    <small className="ct-small">
                      {formatDate(item.time)}
                    </small>
                  </div>
                </div>
              )
            )}
          </div>
        </div>

        <div>
          <h3>Care activity updates</h3>

          {booking.careUpdates?.length ? (
            <div className="ct-timeline">
              {booking.careUpdates.map((item) => (
                <div
                  className="ct-summary"
                  key={item.id}
                >
                  <strong>{item.title}</strong>

                  <p className="ct-feedback muted">
                    {item.message}
                  </p>

                  <small className="ct-small">
                    {formatDate(item.createdAt)}
                  </small>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">
              No activity updates recorded yet.
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}

/* ========================================
   12. BOOKING ACTION DIALOG
======================================== */

function BookingAction({
  booking,
  type,
  onClose,
  notify,
}) {
  const action = useAction(notify);

  const [reason, setReason] = useState("");

  const [updateTitle, setUpdateTitle] =
    useState(CARE_UPDATE_TYPES[0]);

  const [message, setMessage] = useState("");

  const [confirmed, setConfirmed] =
    useState(false);

  const configuration = {
    accept: {
      title: "Accept booking request?",
      description:
        "Confirm that you are available for the requested dates and original shift.",
      button: "Accept Request",
      success:
        "Request accepted. Awaiting simulated payment.",
    },

    decline: {
      title: "Decline booking request?",
      description:
        "This will release the reserved dates.",
      button: "Decline Request",
      success: "Booking request declined.",
    },

    checkin: {
      title: "Record today's check-in",
      description:
        "Confirm that the fictional scheduled assignment has begun.",
      button: "Confirm Check-in",
      success: "Daily check-in recorded.",
    },

    update: {
      title: "Submit care activity update",
      description:
        "The update will be visible to the respective booker.",
      button: "Submit Care Update",
      success: "Care activity update submitted.",
    },

    complete: {
      title: "Complete care assignment?",
      description:
        "Confirm completion of all scheduled service days and permitted care responsibilities.",
      button: "Complete Assignment",
      success:
        "Assignment completed. Earnings and review eligibility updated.",
    },
  };

  const config = configuration[type];

  async function submit(event) {
    event.preventDefault();

    if (!confirmed) return;

    const actions = {
      accept: () =>
        service.acceptBooking(booking.id),

      decline: () =>
        service.declineBooking(
          booking.id,
          reason
        ),

      checkin: () =>
        service.checkIn(booking.id),

      update: () =>
        service.addCareUpdate(
          booking.id,
          {
            title: updateTitle,
            message,
          }
        ),

      complete: () =>
        service.completeBooking(booking.id),
    };

    const success = await action.run(
      actions[type],
      config.success
    );

    if (success) onClose();
  }

  return (
    <Modal
      open
      title={config.title}
      description={config.description}
      onClose={
        action.busy ? undefined : onClose
      }
    >
      <form
        className="ct-form"
        onSubmit={submit}
      >
        <div className="ct-summary">
          <Details items={[
            {
              label: "Hospital",
              value: booking.hospital,
            },
            {
              label: "Service dates",
              value:
                `${formatDate(booking.startDate)} – ${formatDate(booking.endDate)}`,
            },
            {
              label: "Assignment amount",
              value: formatMoney(booking.totalAmount),
            },
            {
              label: "Working shift",
              value: `${booking.shiftHours} hours`,
            },
          ]} />
        </div>

        {type === "decline" && (
          <label className="field">
            <span>Reason for declining</span>

            <textarea
              value={reason}
              onChange={(event) =>
                setReason(event.target.value)
              }
              minLength={3}
              maxLength={200}
              placeholder="Unable to work on the requested dates."
              required
            />
          </label>
        )}

        {type === "update" && (
          <>
            <Field
              label="Activity type"
              options={CARE_UPDATE_TYPES}
              value={updateTitle}
              onChange={setUpdateTitle}
            />

            <label className="field">
              <span>Non-clinical activity update</span>

              <textarea
                value={message}
                onChange={(event) =>
                  setMessage(event.target.value)
                }
                minLength={5}
                maxLength={300}
                placeholder="Provided companionship during today's scheduled support."
                required
              />

              <small className="ct-small">
                {message.length}/300 characters
              </small>
            </label>

            <div className="info-message">
              Do not include diagnoses, medical records,
              medication instructions or private patient
              information. Clinical concerns must be
              referred directly to authorised hospital staff.
            </div>
          </>
        )}

        {type === "complete" && (
          <div className="info-message">
            This will mark the fictional booking as
            completed and make it eligible for a review.
            No actual caretaker payout will be transferred.
          </div>
        )}

        <Checkbox
          checked={confirmed}
          onChange={setConfirmed}
        >
          I confirm this action for the selected
          fictional booking.
        </Checkbox>

        <ErrorMessage message={action.error} />

        <div className="ct-actions">
          <button
            type="button"
            className="btn btn-outline"
            disabled={action.busy}
            onClick={onClose}
          >
            Go Back
          </button>

          <button
            type="submit"
            className={`btn ${
              type === "decline"
                ? "cb-btn-danger"
                : "btn-primary"
            }`}
            disabled={
              action.busy ||
              !confirmed ||
              (type === "decline" &&
                reason.trim().length < 3) ||
              (type === "update" &&
                message.trim().length < 5)
            }
          >
            {action.busy
              ? "Processing..."
              : config.button}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ========================================
   13. BOOKING MANAGEMENT
======================================== */

function Bookings({
  data,
  notify,
}) {
  const verified =
    data.profile.verificationStatus === "verified";

  const [viewId, setViewId] = useState(null);

  const [selection, setSelection] =
    useState(null);

  const pending = data.bookings.filter(
    (item) => item.status === "pending"
  );

  const viewedBooking = data.bookings.find(
    (item) => item.id === viewId
  );

  const selectedBooking = data.bookings.find(
    (item) => item.id === selection?.id
  );

  const metrics = getMetrics(data);

  function openAction(type, booking) {
    setSelection({
      type,
      id: booking.id,
    });
  }

  function renderActions(booking) {
    return (
      <div className="ct-actions">
        <button
          type="button"
          className="text-button"
          onClick={() => setViewId(booking.id)}
        >
          View
        </button>

        {booking.status === "pending" && (
          <>
            <button
              type="button"
              className="btn btn-primary"
              disabled={
                !verified ||
                booking.startDate < todayISO()
              }
              onClick={() =>
                openAction("accept", booking)
              }
            >
              Accept
            </button>

            <button
              type="button"
              className="btn btn-outline"
              onClick={() =>
                openAction("decline", booking)
              }
            >
              Decline
            </button>
          </>
        )}

        {canCheckIn(booking, verified) && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              openAction("checkin", booking)
            }
          >
            Check In
          </button>
        )}

        {canUpdateCare(booking, verified) && (
          <button
            type="button"
            className="btn btn-outline"
            onClick={() =>
              openAction("update", booking)
            }
          >
            Add Update
          </button>
        )}

        {canComplete(booking, verified) && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              openAction("complete", booking)
            }
          >
            Complete
          </button>
        )}

        {booking.status === "accepted" && (
          <span className="ct-small">
            Awaiting payment
          </span>
        )}

        {booking.status === "confirmed" &&
          todayISO() < booking.startDate && (
            <span className="ct-small">
              Upcoming service
            </span>
          )}

        {booking.status === "active" &&
          hasCheckedInToday(booking) && (
            <span className="ct-small">
              ✓ Checked in today
            </span>
          )}

        {["confirmed", "active"].includes(booking.status) &&
          todayISO() > booking.endDate &&
          !canComplete(booking, verified) && (
            <span className="ct-small">
              Requires admin review
            </span>
          )}
      </div>
    );
  }

  const columns = [
    {
      key: "patient",
      label: "Patient / Hospital",
      render: (item) => (
        <div>
          <strong>{item.patient.name}</strong>

          <p className="ct-small">
            {item.hospital}
          </p>
        </div>
      ),
    },
    {
      key: "startDate",
      label: "Service dates",
      render: (item) => (
        <div>
          {formatDate(item.startDate)}

          <p className="ct-small">
            to {formatDate(item.endDate)}
          </p>
        </div>
      ),
    },
    {
      key: "totalAmount",
      label: "Assignment amount",
      render: (item) =>
        formatMoney(item.totalAmount),
    },
    {
      key: "status",
      label: "Status",
      render: (item) => (
        <Badge status={item.status} />
      ),
    },
    {
      key: "paymentStatus",
      label: "Payment",
      render: (item) => (
        <Badge status={item.paymentStatus} />
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: renderActions,
    },
  ];

  return (
    <div className="ct-stack">
      <div className="cb-stat-grid">
        <StatCard
          label="Pending requests"
          value={metrics.pending}
          icon="clock"
          tone="warning"
        />

        <StatCard
          label="Upcoming assignments"
          value={metrics.upcoming}
          icon="calendar"
          tone="info"
        />

        <StatCard
          label="Active assignments"
          value={metrics.active}
          icon="activity"
        />

        <StatCard
          label="Completed in records"
          value={metrics.completed}
          icon="check"
          tone="success"
        />
      </div>

      {!verified && (
        <div className="info-message">
          Verification is required before accepting
          requests or performing care assignments.
        </div>
      )}

      {pending.length > 0 && (
        <>
          <h3>Incoming booking requests</h3>

          <div className="ct-booking-grid">
            {pending.map((booking) => (
              <Card
                className="ct-booking-card"
                key={booking.id}
              >
                <div className="ct-row">
                  <StatusBadge type="warning">
                    New request
                  </StatusBadge>

                  <strong
                    style={{
                      color: "var(--primary-text)",
                      fontSize: 22,
                    }}
                  >
                    {formatMoney(booking.totalAmount)}
                  </strong>
                </div>

                <h3>{booking.hospital}</h3>

                <Details items={[
                  {
                    label: "Start date",
                    value: formatDate(booking.startDate),
                  },
                  {
                    label: "End date",
                    value: formatDate(booking.endDate),
                  },
                  {
                    label: "Service days",
                    value: booking.serviceDays,
                  },
                  {
                    label: "Shift duration",
                    value: `${booking.shiftHours} hours`,
                  },
                ]} />

                <p className="muted">
                  {booking.support}
                </p>

                {renderActions(booking)}
              </Card>
            ))}
          </div>
        </>
      )}

      <DataTable
        title="All assignments"
        description="Booking requests and complete assignment history."
        rows={data.bookings}
        columns={columns}
        filterKey="status"
        filterOptions={
          BOOKING_STATUSES.map((status) => ({
            value: status,
            label: capitalize(status),
          }))
        }
        getSearchText={(booking) =>
          [
            booking.id,
            booking.patient.name,
            booking.hospital,
            booking.status,
            booking.paymentStatus,
          ].join(" ")
        }
        emptyMessage="No assignments found."
      />

      <BookingDetails
        booking={viewedBooking}
        onClose={() => setViewId(null)}
      />

      {selection && selectedBooking && (
        <BookingAction
          key={`${selection.type}-${selection.id}`}
          booking={selectedBooking}
          type={selection.type}
          notify={notify}
          onClose={() => setSelection(null)}
        />
      )}
    </div>
  );
}
/* ========================================
   14. MONTHLY EARNINGS CALCULATION
======================================== */

function monthlyEarnings(bookings) {
  const today = new Date();

  return Array.from(
    { length: 6 },
    (_, index) => {
      const date = new Date(
        today.getFullYear(),
        today.getMonth() - (5 - index),
        1
      );

      const monthKey = [
        date.getFullYear(),
        String(date.getMonth() + 1)
          .padStart(2, "0"),
      ].join("-");

      const value = bookings
        .filter(
          (booking) =>
            booking.status === "completed" &&
            booking.paymentStatus === "paid" &&
            booking.completedAt?.startsWith(monthKey)
        )
        .reduce(
          (sum, booking) =>
            sum + booking.totalAmount,
          0
        );

      return {
        label: date.toLocaleDateString("en-IN", {
          month: "short",
        }),
        value,
      };
    }
  );
}

/* ========================================
   15. EARNINGS DASHBOARD
======================================== */

function Earnings({ data }) {
  const metrics = getMetrics(data);

  const earnedBookings = data.bookings.filter(
    (item) =>
      item.status === "completed" &&
      item.paymentStatus === "paid"
  );

  const upcomingValue = data.bookings
    .filter(
      (item) =>
        ["confirmed", "active"].includes(item.status) &&
        item.paymentStatus === "paid"
    )
    .reduce(
      (sum, item) => sum + item.totalAmount,
      0
    );

  const completedDays = earnedBookings.reduce(
    (sum, item) => sum + item.serviceDays,
    0
  );

  return (
    <div className="ct-stack">
      <div className="info-message">
        Earnings are calculated from completed,
        paid demonstration bookings. No actual
        bank transfer or financial payout occurs.
      </div>

      <div className="cb-stat-grid">
        <StatCard
          label="Gross completed earnings"
          value={formatMoney(metrics.earned)}
          icon="wallet"
          tone="success"
        />

        <StatCard
          label="Pending payout"
          value={formatMoney(metrics.pendingPayout)}
          icon="clock"
          tone="warning"
        />

        <StatCard
          label="Recorded payouts"
          value={formatMoney(metrics.paidOut)}
          icon="check"
        />

        <StatCard
          label="Uncompleted paid assignments"
          value={formatMoney(upcomingValue)}
          icon="calendar"
          tone="info"
        />
      </div>

      <div className="cb-two-column">
        <BarChart
          title="Monthly earnings"
          description="Gross completed assignment earnings in ₹ across the last six calendar months."
          data={monthlyEarnings(data.bookings)}
        />

        <Card>
          <h3>Earnings summary</h3>

          <Details items={[
            {
              label: "Recorded completed service days",
              value: completedDays,
            },
            {
              label: "Completed paid assignments",
              value: earnedBookings.length,
            },
            {
              label: "Average earnings per service day",
              value: completedDays
                ? formatMoney(
                    Math.round(
                      metrics.earned / completedDays
                    )
                  )
                : "—",
            },
            {
              label: "Current daily rate",
              value: formatMoney(
                data.profile.dailyCharge
              ),
            },
          ]} />
        </Card>
      </div>

      <DataTable
        title="Completed assignment earnings"
        description="Original booking charges, preserved after completion."
        rows={earnedBookings}
        columns={[
          {
            key: "id",
            label: "Assignment ID",
            render: (item) => (
              <span title={item.id}>
                {item.id.length > 18
                  ? `${item.id.slice(0, 11)}…`
                  : item.id}
              </span>
            ),
          },
          {
            key: "completedAt",
            label: "Completed date",
            render: (item) =>
              formatDate(item.completedAt),
          },
          {
            key: "serviceDays",
            label: "Service days",
          },
          {
            key: "dailyCharge",
            label: "Daily rate",
            render: (item) =>
              formatMoney(item.dailyCharge),
          },
          {
            key: "totalAmount",
            label: "Gross earnings",
            render: (item) =>
              formatMoney(item.totalAmount),
          },
        ]}
        emptyMessage="No completed paid assignments."
      />

      <DataTable
        title="Payout history"
        description="Simulated caretaker payouts will be managed through the Admin module."
        rows={data.payouts}
        searchable={false}
        columns={[
          {
            key: "id",
            label: "Payout ID",
          },
          {
            key: "amount",
            label: "Amount",
            render: (item) =>
              formatMoney(item.amount),
          },
          {
            key: "createdAt",
            label: "Date",
            render: (item) =>
              formatDate(item.createdAt),
          },
          {
            key: "status",
            label: "Status",
            render: (item) => (
              <Badge status={item.status} />
            ),
          },
        ]}
        emptyMessage="No payout records yet."
      />
    </div>
  );
}

/* ========================================
   16. REVIEWS AND PERFORMANCE
======================================== */

function Performance({ data }) {
  const profile = data.profile;

  const accepted = data.bookings.filter(
    (booking) =>
      booking.timeline.some(
        (item) => item.status === "accepted"
      )
  ).length;

  const declined = data.bookings.filter(
    (booking) =>
      booking.timeline.some(
        (item) => item.status === "declined"
      )
  ).length;

  const decisions = accepted + declined;

  const acceptanceRate = decisions
    ? `${Math.round(
        accepted / decisions * 100
      )}%`
    : "—";

  const completed = data.bookings.filter(
    (booking) => booking.status === "completed"
  );

  const ratingDistribution = [
    1, 2, 3, 4, 5,
  ].map((rating) => ({
    label: `${rating} star`,
    value: data.reviews.filter(
      (review) => review.rating === rating
    ).length,
  }));

  return (
    <div className="ct-stack">
      <div className="cb-stat-grid">
        <StatCard
          label="Average profile rating"
          value={
            profile.rating == null
              ? "New"
              : `${profile.rating}/5`
          }
          description="Includes fictional baseline"
          icon="star"
          tone="warning"
        />

        <StatCard
          label="Total profile reviews"
          value={profile.reviewCount || 0}
          description="Baseline plus session reviews"
          icon="file"
        />

        <StatCard
          label="Acceptance rate"
          value={acceptanceRate}
          description={
            `${decisions} recorded booking decision(s)`
          }
          icon="activity"
          tone="info"
        />

        <StatCard
          label="Completed assignments"
          value={profile.completedBookings || 0}
          description="Total sample profile count"
          icon="check"
          tone="success"
        />
      </div>

      <div className="cb-two-column">
        <BarChart
          title="Rating distribution"
          description="Written reviews submitted during the current demo session only."
          data={ratingDistribution}
        />

        <Card>
          <h3>Recorded service performance</h3>

          <Details items={[
            {
              label: "Requests accepted",
              value: accepted,
            },
            {
              label: "Requests declined",
              value: declined,
            },
            {
              label: "Completed booking records",
              value: completed.length,
            },
            {
              label: "Daily check-ins recorded",
              value: data.bookings.reduce(
                (sum, item) =>
                  sum + (item.checkIns?.length || 0),
                0
              ),
            },
            {
              label: "Activity updates submitted",
              value: data.bookings.reduce(
                (sum, item) =>
                  sum + (item.careUpdates?.length || 0),
                0
              ),
            },
          ]} />

          <p
            className="ct-small"
            style={{ marginTop: 16 }}
          >
            Acceptance rate is based on recorded
            accept and decline decisions. Imported
            historical totals may not include
            individual decision records.
          </p>
        </Card>
      </div>

      <Card>
        <h3>Customer feedback</h3>

        {data.reviews.length > 0 ? (
          <div className="ct-stack">
            {data.reviews.map((review) => (
              <div
                className="ct-summary"
                key={review.id}
              >
                <div className="ct-row">
                  <div
                    className="ct-rate-stars"
                    aria-label={`${review.rating} out of 5 stars`}
                  >
                    {"★".repeat(review.rating)}
                    {"☆".repeat(5 - review.rating)}
                  </div>

                  <small className="ct-small">
                    {formatDate(review.createdAt)}
                  </small>
                </div>

                <p
                  className="ct-feedback"
                  style={{ marginTop: 8 }}
                >
                  {review.comment}
                </p>

                <p
                  className="ct-small"
                  style={{ marginTop: 8 }}
                >
                  Completed booking feedback
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">
            No written customer feedback has
            been submitted during this session.
          </p>
        )}
      </Card>
    </div>
  );
}

/* ========================================
   17. MAIN CARETAKER DASHBOARD
======================================== */

export default function CaretakerDashboard({
  section = "overview",
}) {
  const data = useSyncExternalStore(
    service.subscribe,
    service.getSnapshot
  );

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

  const profile = data.profile;

  if (!profile) {
    return (
      <div className="loading-screen">
        Loading caretaker workspace...
      </div>
    );
  }

  const titles = {
    overview: "Caretaker overview",
    verification: "Identity verification",
    bookings: "Booking and assignment management",
    availability: "Availability and pricing",
    earnings: "Earnings and payouts",
    reviews: "Reviews and performance",
    profile: "My professional profile",
  };

  const descriptions = {
    overview:
      "Manage your professional care journey.",

    verification:
      "Submit simulated documents and track your verification status.",

    bookings:
      "Review requests, manage assignments and record daily care activities.",

    availability:
      "Set your working schedule, daily charges and supported hospitals.",

    earnings:
      "Monitor completed assignment earnings and simulated payout records.",

    reviews:
      "Understand customer feedback and recorded service performance.",

    profile:
      "Manage your personal and professional information.",
  };

  let content;

  switch (section) {
    case "verification":
      content = (
        <Verification
          profile={profile}
          notify={notify}
        />
      );
      break;

    case "bookings":
      content = (
        <Bookings
          data={data}
          notify={notify}
        />
      );
      break;

    case "availability":
      content = (
        <Availability
          data={data}
          notify={notify}
        />
      );
      break;

    case "earnings":
      content = (
        <Earnings data={data} />
      );
      break;

    case "reviews":
      content = (
        <Performance data={data} />
      );
      break;

    case "profile":
      content = (
        <div className="ct-stack">
          <ProfileCard
            user={profile}
            roleLabel="Caretaker"
          />

          <ProfessionalEditor
            profile={profile}
            notify={notify}
          />
        </div>
      );
      break;

    default:
      content = <Overview data={data} />;
  }

  return (
    <div className="cb-caretaker">
      <CaretakerStyles />

      <PageHeader
        eyebrow="CARETAKER WORKSPACE"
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