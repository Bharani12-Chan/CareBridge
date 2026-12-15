
import React, {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { useApp } from "../context/AppContext";

/* ========================================
   1. REUSABLE ICONS
======================================== */

export function Icon({
  name,
  size = 21,
  className = "",
}) {
  const icons = {
    heart: (
      <>
        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
        <path d="M3.5 12H8l2-4 3 8 2-4h5.5" />
      </>
    ),

    dashboard: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),

    shield: (
      <>
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),

    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6M21 21v-3a6 6 0 0 0-3-5" />
      </>
    ),

    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
      </>
    ),

    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
        <path d="m9 15 2 2 4-4" />
      </>
    ),

    wallet: (
      <>
        <rect x="3" y="5" width="18" height="15" rx="3" />
        <path d="M3 9h18M16 14h2" />
      </>
    ),

    star: (
      <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />
    ),

    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </>
    ),

    activity: (
      <path d="M3 12h4l3-8 4 16 3-8h4" />
    ),

    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 10h18c0-3-3-3-3-10M10 21h4" />
      </>
    ),

    menu: (
      <path d="M4 6h16M4 12h16M4 18h16" />
    ),

    close: (
      <path d="M6 6l12 12M18 6 6 18" />
    ),

    chevronDown: (
      <path d="m6 9 6 6 6-6" />
    ),

    chevronLeft: (
      <path d="m15 6-6 6 6 6" />
    ),

    chevronRight: (
      <path d="m9 6 6 6-6 6" />
    ),

    logout: (
      <>
        <path d="M10 17l5-5-5-5M15 12H3" />
        <path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5" />
      </>
    ),

    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </>
    ),

    moon: (
      <path d="M20.9 13.4A9 9 0 0 1 10.6 3.1a9 9 0 1 0 10.3 10.3Z" />
    ),

    check: (
      <path d="m5 12 4 4L19 6" />
    ),

    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 7h.01" />
      </>
    ),

    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),

    file: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
        <path d="M14 2v6h6M8 13h8M8 17h6" />
      </>
    ),

    arrow: (
      <path d="M4 12h15m-6-6 6 6-6 6" />
    ),

    home: (
      <>
        <path d="m3 10 9-8 9 8v10H3Z" />
        <path d="M9 20v-7h6v7" />
      </>
    ),

    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" />
      </>
    ),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {icons[name] || icons.info}
    </svg>
  );
}

/* ========================================
   2. BRAND AND THEME
======================================== */

export function Brand() {
  return (
    <a
      href="#/"
      className="brand"
      aria-label="CareBridge home"
    >
      <span className="brand-icon">
        <Icon name="heart" size={24} />
      </span>

      <span>CareBridge</span>
    </a>
  );
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useApp();

  const isDark = theme === "dark";

  const label = isDark
    ? "Switch to light mode"
    : "Switch to dark mode";

  return (
    <button
      type="button"
      className="icon-button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
    >
      <Icon
        name={isDark ? "sun" : "moon"}
      />
    </button>
  );
}

/* ========================================
   3. COMMON COMPONENTS
======================================== */

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}) {
  return (
    <div className="page-header">
      {eyebrow && (
        <span className="eyebrow">
          {eyebrow}
        </span>
      )}

      <div className="cb-page-heading-row">
        <div>
          <h1>{title}</h1>

          {description && (
            <p
              className="muted"
              style={{ marginTop: 8 }}
            >
              {description}
            </p>
          )}
        </div>

        {actions && (
          <div className="cb-header-actions">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}

export function Card({
  children,
  className = "",
}) {
  return (
    <section
      className={`card ${className}`.trim()}
    >
      {children}
    </section>
  );
}

export function StatusBadge({
  children,
  type = "neutral",
}) {
  return (
    <span className={`status-badge ${type}`}>
      {children}
    </span>
  );
}

export function EmptyState({
  title,
  description,
  icon = "dashboard",
  action,
}) {
  return (
    <Card className="empty-state">
      <div className="empty-icon">
        <Icon name={icon} size={28} />
      </div>

      <h2>{title}</h2>

      <p className="muted">{description}</p>

      {action}
    </Card>
  );
}

export function ComingSoon({
  title,
  description,
  icon = "clock",
}) {
  return (
    <EmptyState
      icon={icon}
      title={title}
      description={description}
      action={
        <StatusBadge type="neutral">
          Upcoming development module
        </StatusBadge>
      }
    />
  );
}

export function Avatar({
  name = "User",
  size = "normal",
}) {
  const initials = String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) =>
      word.charAt(0).toUpperCase()
    )
    .join("");

  return (
    <span
      className={`cb-avatar cb-avatar-${size}`}
      aria-hidden="true"
    >
      {initials || "U"}
    </span>
  );
}

export function formatMoney(value) {
  if (value == null) {
    return "—";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

/* ========================================
   4. KPI STAT CARDS
======================================== */

export function StatCard({
  label,
  value,
  description,
  icon = "activity",
  tone = "primary",
}) {
  return (
    <Card className="cb-stat-card">
      <div className="cb-stat-top">
        <span className="cb-stat-label">
          {label}
        </span>

        <span
          className={`cb-stat-icon tone-${tone}`}
        >
          <Icon name={icon} size={21} />
        </span>
      </div>

      <strong className="cb-stat-value">
        {value}
      </strong>

      {description && (
        <span className="cb-stat-description">
          {description}
        </span>
      )}
    </Card>
  );
}

/* ========================================
   5. REUSABLE DATA TABLE
======================================== */

export function DataTable({
  title,
  description,
  columns = [],
  rows = [],
  searchable = true,
  searchPlaceholder = "Search records...",
  getSearchText,
  filterOptions = [],
  filterKey = "status",
  pageSize = 5,
  emptyMessage = "No matching records found.",
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);

  const query = search.trim().toLowerCase();

  const filteredRows = rows.filter((row) => {
    const searchableText = getSearchText
      ? getSearchText(row)
      : columns
          .map((column) => row[column.key])
          .filter((value) => value != null)
          .join(" ");

    const matchesSearch =
      !searchable ||
      String(searchableText)
        .toLowerCase()
        .includes(query);

    const matchesFilter =
      filter === "all" ||
      String(row[filterKey]) === filter;

    return matchesSearch && matchesFilter;
  });

  const safePageSize = Math.max(
    1,
    Number(pageSize) || 5
  );

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredRows.length / safePageSize
    )
  );

  const currentPage = Math.min(
    page,
    totalPages
  );

  const start =
    (currentPage - 1) * safePageSize;

  const visibleRows = filteredRows.slice(
    start,
    start + safePageSize
  );

  return (
    <Card className="cb-table-card">
      <div className="cb-table-heading">
        <div>
          {title && <h3>{title}</h3>}

          {description && (
            <p className="muted">
              {description}
            </p>
          )}
        </div>
      </div>

      {(searchable ||
        filterOptions.length > 0) && (
        <div className="cb-table-toolbar">
          {searchable && (
            <label className="cb-table-search">
              <Icon name="search" size={18} />

              <input
                type="search"
                aria-label="Search table records"
                placeholder={searchPlaceholder}
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
              />
            </label>
          )}

          {filterOptions.length > 0 && (
            <select
              className="cb-table-select"
              aria-label="Filter table records"
              value={filter}
              onChange={(event) => {
                setFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="all">
                All statuses
              </option>

              {filterOptions.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      <div
        className="cb-table-scroll"
        tabIndex={0}
        role="region"
        aria-label={title || "Data table"}
      >
        <table className="cb-data-table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  scope="col"
                  key={column.key}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {visibleRows.length > 0 ? (
              visibleRows.map((row) => (
                <tr key={row.id}>
                  {columns.map((column) => (
                    <td key={column.key}>
                      {column.render
                        ? column.render(row)
                        : row[column.key] ?? "—"}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={columns.length || 1}
                  className="cb-table-empty"
                >
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="cb-pagination">
        <span
          className="muted"
          aria-live="polite"
        >
          Showing{" "}
          {filteredRows.length === 0
            ? 0
            : start + 1}
          {"–"}
          {Math.min(
            start + safePageSize,
            filteredRows.length
          )}
          {" of "}
          {filteredRows.length} records
        </span>

        <div className="cb-pagination-actions">
          <button
            type="button"
            className="icon-button"
            aria-label="Previous page"
            disabled={currentPage <= 1}
            onClick={() =>
              setPage(currentPage - 1)
            }
          >
            <Icon
              name="chevronLeft"
              size={17}
            />
          </button>

          <span>
            {currentPage} / {totalPages}
          </span>

          <button
            type="button"
            className="icon-button"
            aria-label="Next page"
            disabled={
              currentPage >= totalPages
            }
            onClick={() =>
              setPage(currentPage + 1)
            }
          >
            <Icon
              name="chevronRight"
              size={17}
            />
          </button>
        </div>
      </div>
    </Card>
  );
}

/* ========================================
   6. REUSABLE MODAL
======================================== */

export function Modal({
  open,
  title,
  description,
  children,
  footer,
  onClose,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog || !open) {
      return;
    }

    const previousFocus =
      document.activeElement;

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }

      if (
        previousFocus instanceof HTMLElement &&
        previousFocus.isConnected
      ) {
        previousFocus.focus();
      }
    };
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <dialog
      ref={dialogRef}
      className="cb-dialog"
      aria-labelledby={titleId}
      aria-describedby={
        description ? descriptionId : undefined
      }
      onCancel={(event) => {
        event.preventDefault();
        onClose?.();
      }}
    >
      <div className="cb-dialog-header">
        <div>
          <h2 id={titleId}>{title}</h2>

          {description && (
            <p
              id={descriptionId}
              className="muted"
            >
              {description}
            </p>
          )}
        </div>

        <button
          type="button"
          className="icon-button"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <Icon name="close" size={19} />
        </button>
      </div>

      <div className="cb-dialog-body">
        {children}
      </div>

      {footer && (
        <div className="cb-dialog-footer">
          {footer}
        </div>
      )}
    </dialog>
  );
}

/* ========================================
   7. CONFIRMATION DIALOG
======================================== */

export function ConfirmDialog({
  open,
  title = "Confirm action",
  description,
  confirmLabel = "Confirm",
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal
      open={open}
      title={title}
      description={description}
      onClose={busy ? undefined : onCancel}
      footer={
        <>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onCancel}
            disabled={busy}
          >
            Cancel
          </button>

          <button
            type="button"
            className={`btn ${
              danger
                ? "cb-btn-danger"
                : "btn-primary"
            }`}
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? "Processing..." : confirmLabel}
          </button>
        </>
      }
    >
      <span
        className={`cb-confirm-icon ${
          danger ? "danger" : ""
        }`}
      >
        <Icon name="info" size={28} />
      </span>
    </Modal>
  );
}

/* ========================================
   8. TOAST NOTIFICATION
======================================== */

export function Toast({
  message,
  type = "success",
  onDismiss,
  duration = 4000,
}) {
  useEffect(() => {
    if (!message || !onDismiss) {
      return;
    }

    const timeout = window.setTimeout(
      onDismiss,
      duration
    );

    return () => {
      window.clearTimeout(timeout);
    };
  }, [message, onDismiss, duration]);

  if (!message) {
    return null;
  }

  return (
    <div
      className={`cb-toast cb-toast-${type}`}
      role={type === "danger" ? "alert" : "status"}
    >
      <span className="cb-toast-icon">
        <Icon
          name={
            type === "success"
              ? "check"
              : "info"
          }
        />
      </span>

      <span>{message}</span>

      <button
        type="button"
        className="cb-plain-button"
        aria-label="Dismiss notification"
        onClick={onDismiss}
      >
        <Icon name="close" size={18} />
      </button>
    </div>
  );
}

/* ========================================
   9. REUSABLE SVG BAR CHART
======================================== */

export function BarChart({
  title,
  description,
  data = [],
}) {
  const chartId = useId();

  const values = data.map((item) => ({
    ...item,

    value: Math.max(
      0,
      Number(item.value) || 0
    ),
  }));

  if (values.length === 0) {
    return (
      <EmptyState
        icon="activity"
        title={title || "No chart data"}
        description="Chart data is not available."
      />
    );
  }

  const maximum = Math.max(
    1,
    ...values.map((item) => item.value)
  );

  const width = Math.max(
    320,
    values.length * 100
  );

  const chartHeight = 140;
  const baseline = 165;
  const slot = width / values.length;
  const barWidth = Math.min(44, slot * 0.5);

  return (
    <Card className="cb-chart-card">
      <h3>{title}</h3>

      {description && (
        <p className="muted">
          {description}
        </p>
      )}

      <div className="cb-chart-scroll">
        <svg
          viewBox={`0 0 ${width} 205`}
          role="img"
          aria-labelledby={chartId}
        >
          <title id={chartId}>
            {title}:{" "}
            {values
              .map(
                (item) =>
                  `${item.label}: ${item.value}`
              )
              .join(", ")}
          </title>

          {[0, 1, 2, 3].map((line) => (
            <line
              key={line}
              x1="0"
              x2={width}
              y1={baseline - line * 45}
              y2={baseline - line * 45}
              stroke="var(--border)"
              strokeDasharray="4 4"
            />
          ))}

          {values.map((item, index) => {
            const height =
              (item.value / maximum) *
              chartHeight;

            const x =
              slot * index +
              (slot - barWidth) / 2;

            return (
              <g key={`${item.label}-${index}`}>
                <rect
                  x={x}
                  y={baseline - height}
                  width={barWidth}
                  height={height}
                  rx="6"
                  fill="var(--primary)"
                  opacity="0.9"
                />

                <text
                  x={x + barWidth / 2}
                  y={baseline - height - 9}
                  textAnchor="middle"
                  fill="var(--text)"
                  fontSize="12"
                  fontWeight="600"
                >
                  {item.value}
                </text>

                <text
                  x={x + barWidth / 2}
                  y="188"
                  textAnchor="middle"
                  fill="var(--text-secondary)"
                  fontSize="11"
                >
                  {item.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </Card>
  );
}

/* ========================================
   10. ACTIVITY LIST
======================================== */

export function ActivityList({
  title = "Recent activity",
  description,
  items = [],
}) {
  return (
    <Card className="cb-activity-card">
      <h3>{title}</h3>

      {description && (
        <p className="muted">
          {description}
        </p>
      )}

      <div className="cb-activity-list">
        {items.length > 0 ? (
          items.map((item, index) => (
            <div
              key={item.id || index}
              className="cb-activity-item"
            >
              <span className="cb-activity-icon">
                <Icon
                  name={item.icon || "activity"}
                  size={19}
                />
              </span>

              <div className="cb-activity-copy">
                <strong>{item.title}</strong>

                {item.description && (
                  <p className="muted">
                    {item.description}
                  </p>
                )}

                {item.time && (
                  <small>{item.time}</small>
                )}
              </div>

              {item.href && (
                <a
                  href={item.href}
                  className="cb-activity-link"
                  aria-label={`Open ${item.title}`}
                >
                  <Icon name="arrow" size={18} />
                </a>
              )}
            </div>
          ))
        ) : (
          <p className="muted">
            No activity records available.
          </p>
        )}
      </div>
    </Card>
  );
}

/* ========================================
   11. ACCOUNT PROFILE
======================================== */

export function ProfileCard({
  user,
  roleLabel,
}) {
  const fields = [
    {
      label: "Account ID",
      value: user.id,
    },
    {
      label: "Full name",
      value: user.name,
    },
    {
      label: "Email address",
      value: user.email,
    },
    {
      label: "Mobile number",
      value: user.phone,
    },
    {
      label: "Location",
      value: user.city,
    },
    {
      label: "Account role",
      value: roleLabel || user.role,
    },
    {
      label: "Account status",
      value: user.status,
    },
  ];

  return (
    <Card>
      <div className="cb-profile-banner">
        <Avatar name={user.name} size="large" />

        <div>
          <h2>{user.name}</h2>

          <p className="muted">
            {roleLabel || user.role}
          </p>
        </div>
      </div>

      <div className="cb-detail-grid">
        {fields.map((field) => (
          <div
            className="cb-detail-item"
            key={field.label}
          >
            <span>{field.label}</span>

            <strong>
              {field.value || "Not provided"}
            </strong>
          </div>
        ))}
      </div>
    </Card>
  );
}
