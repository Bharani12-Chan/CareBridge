
import React, { useState } from "react";

import { useApp } from "../context/AppContext";

import {
  DEMO_USERS,
  DASHBOARD_ROUTES,
} from "../data/mockData";

import {
  DEMO_PASSWORD,
  validateLogin,
  validateRegistration,
} from "../services/api";

import {
  Card,
  PageHeader,
  StatusBadge,
} from "../components/UI";

const roleOptions = [
  {
    value: "booker",
    title: "Booker",
    icon: "users",
    description: "Find care for your loved ones",
  },
  {
    value: "caretaker",
    title: "Caretaker",
    icon: "heart",
    description: "Find flexible work",
  },
  {
    value: "admin",
    title: "Admin",
    icon: "shield",
    description: "Manage the platform",
  },
];

const languageOptions = [
  "Tamil",
  "English",
  "Hindi",
  "Telugu",
  "Malayalam",
  "Kannada",
];

const workingDayOptions = [
  "Weekdays",
  "Weekends",
];

function createInitialForm(role) {
  return {
    role,
    name: "",
    email: "",
    phone: "",
    city: "",
    password: "",
    confirmPassword: "",

    adultConfirmed: false,

    experienceYears: "0",
    dailyCharge: "",
    shiftHours: "8",

    languages: [],
    workingDays: ["Weekdays"],

    identityType: "",
    identitySubmitted: false,
    supportingDocument: "",

    careScopeAccepted: false,
    consent: false,
  };
}

function Icon({ name, size = 22 }) {
  const icons = {
    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6M21 21v-3a6 6 0 0 0-3-5" />
      </>
    ),

    heart: (
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
    ),

    shield: (
      <>
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),

    eye: (
      <>
        <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),

    eyeOff: (
      <>
        <path d="m3 3 18 18M10.6 10.7a2 2 0 0 0 2.7 2.7M9.5 5.3A11 11 0 0 1 12 5c6 0 10 7 10 7a15 15 0 0 1-3.1 3.8M6.3 6.3C3.5 8.4 2 12 2 12s4 7 10 7a10 10 0 0 0 4.1-.8" />
      </>
    ),

    file: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
        <path d="M14 2v6h6M8 13h8M8 17h6" />
      </>
    ),

    check: (
      <path d="m5 12 4 4L19 6" />
    ),

    arrow: (
      <path d="M4 12h15m-6-6 6 6-6 6" />
    ),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[name] || icons.heart}
    </svg>
  );
}

function FieldError({ name, message }) {
  if (!message) {
    return null;
  }

  return (
    <small
      id={`error-${name}`}
      className="cb-field-error"
    >
      {message}
    </small>
  );
}

function InputField({
  name,
  label,
  value,
  onChange,
  error,
  type = "text",
  required = true,
  ...props
}) {
  return (
    <div className="field cb-field">
      <label htmlFor={`field-${name}`}>
        {label}

        {required && (
          <span className="cb-required">
            {" "}*
          </span>
        )}
      </label>

      <input
        {...props}
        id={`field-${name}`}
        name={name}
        type={type}
        value={value}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error ? `error-${name}` : undefined
        }
        onChange={(event) =>
          onChange(name, event.target.value)
        }
      />

      <FieldError
        name={name}
        message={error}
      />
    </div>
  );
}

function SelectField({
  name,
  label,
  value,
  onChange,
  options,
  error,
  required = true,
}) {
  return (
    <div className="field cb-field">
      <label htmlFor={`field-${name}`}>
        {label}

        {required && (
          <span className="cb-required">
            {" "}*
          </span>
        )}
      </label>

      <select
        id={`field-${name}`}
        name={name}
        value={value}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error ? `error-${name}` : undefined
        }
        onChange={(event) =>
          onChange(name, event.target.value)
        }
      >
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
          >
            {option.label}
          </option>
        ))}
      </select>

      <FieldError
        name={name}
        message={error}
      />
    </div>
  );
}

function PasswordField({
  name,
  label,
  value,
  onChange,
  error,
  autoComplete,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="field cb-field">
      <label htmlFor={`field-${name}`}>
        {label}

        <span className="cb-required">
          {" "}*
        </span>
      </label>

      <div className="cb-password-wrapper">
        <input
          id={`field-${name}`}
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          placeholder="Enter password"
          autoComplete={autoComplete}
          required
          maxLength={128}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `error-${name}` : undefined
          }
          onChange={(event) =>
            onChange(name, event.target.value)
          }
        />

        <button
          type="button"
          className="cb-password-toggle"
          aria-label={
            visible
              ? `Hide ${label.toLowerCase()}`
              : `Show ${label.toLowerCase()}`
          }
          aria-pressed={visible}
          onClick={() =>
            setVisible((previous) => !previous)
          }
        >
          <Icon
            name={visible ? "eyeOff" : "eye"}
            size={19}
          />
        </button>
      </div>

      <FieldError
        name={name}
        message={error}
      />
    </div>
  );
}

function PasswordRequirements({ password }) {
  const requirements = [
    {
      label: "At least 8 characters",
      valid: password.length >= 8,
    },
    {
      label: "Uppercase and lowercase",
      valid:
        /[A-Z]/.test(password) &&
        /[a-z]/.test(password),
    },
    {
      label: "At least one number",
      valid: /[0-9]/.test(password),
    },
    {
      label: "One special character",
      valid: /[^A-Za-z0-9\s]/.test(password),
    },
  ];

  return (
    <div className="cb-password-rules">
      {requirements.map((rule) => (
        <span
          key={rule.label}
          className={rule.valid ? "valid" : ""}
        >
          <span aria-hidden="true">
            {rule.valid ? "✓" : "○"}
          </span>

          {rule.label}
        </span>
      ))}
    </div>
  );
}

function CheckboxField({
  name,
  checked,
  onChange,
  children,
  error,
}) {
  return (
    <div className="cb-checkbox-field">
      <label className="cb-checkbox">
        <input
          type="checkbox"
          name={name}
          checked={checked}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `error-${name}` : undefined
          }
          onChange={(event) =>
            onChange(name, event.target.checked)
          }
        />

        <span>{children}</span>
      </label>

      <FieldError
        name={name}
        message={error}
      />
    </div>
  );
}

function ChoiceGroup({
  name,
  label,
  options,
  selected,
  onChange,
  error,
}) {
  function toggleOption(option) {
    const updated = selected.includes(option)
      ? selected.filter(
          (item) => item !== option
        )
      : [...selected, option];

    onChange(name, updated);
  }

  return (
    <fieldset className="cb-choice-fieldset">
      <legend>{label}</legend>

      <div className="cb-choice-grid">
        {options.map((option) => (
          <label
            key={option}
            className={`cb-choice ${
              selected.includes(option)
                ? "selected"
                : ""
            }`}
          >
            <input
              type="checkbox"
              name={name}
              value={option}
              checked={selected.includes(option)}
              onChange={() => toggleOption(option)}
            />

            {option}
          </label>
        ))}
      </div>

      <FieldError
        name={name}
        message={error}
      />
    </fieldset>
  );
}

function FormSection({
  number,
  title,
  description,
  children,
}) {
  return (
    <section className="cb-form-section">
      <div className="cb-section-heading">
        <span className="cb-section-number">
          {number}
        </span>

        <div>
          <h3>{title}</h3>

          {description && (
            <p>{description}</p>
          )}
        </div>
      </div>

      {children}
    </section>
  );
}

function AuthStyles() {
  return (
    <style>{`
      .cb-auth.auth-card {
        max-width: 540px;
        padding: 32px;
      }

      .cb-auth.cb-register {
        max-width: 850px;
      }

      .cb-auth .page-header {
        text-align: center;
        align-items: center;
      }

      .cb-auth .page-header h1 {
        font-size: clamp(28px, 4vw, 36px);
      }

      .cb-auth-symbol {
        display: grid;
        place-items: center;
        width: 56px;
        height: 56px;
        margin: 0 auto 20px;
        border-radius: 18px;
        background: var(--primary-soft);
        color: var(--primary-text);
      }

      .cb-auth .info-message {
        margin-bottom: 22px;
      }

      .cb-form {
        display: flex;
        flex-direction: column;
        gap: 20px;
      }

      .cb-form-fieldset {
        display: flex;
        flex-direction: column;
        gap: 20px;
        min-width: 0;
        margin: 0;
        padding: 0;
        border: 0;
      }

      .cb-role-grid {
        display: grid;
        grid-template-columns:
          repeat(3, minmax(0, 1fr));
        gap: 10px;
      }

      .cb-role-grid.two-roles {
        grid-template-columns:
          repeat(2, minmax(0, 1fr));
      }

      .cb-role-card {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        min-height: 115px;
        padding: 13px 9px;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--radius-md);
        text-align: center;
        cursor: pointer;
      }

      .cb-role-card:hover,
      .cb-role-card.selected {
        border-color: var(--primary);
      }

      .cb-role-card.selected {
        background: var(--primary-soft);
      }

      .cb-role-card input {
        position: absolute;
        top: 9px;
        right: 9px;
        accent-color: var(--primary);
      }

      .cb-role-card svg {
        color: var(--primary-text);
      }

      .cb-role-card strong {
        font-size: 13px;
      }

      .cb-role-card small {
        color: var(--text-secondary);
        font-size: 10px;
        line-height: 1.5;
      }

      .cb-form-section {
        display: flex;
        flex-direction: column;
        gap: 18px;
        padding-top: 22px;
        border-top: 1px solid var(--border);
      }

      .cb-section-heading {
        display: flex;
        align-items: flex-start;
        gap: 12px;
      }

      .cb-section-number {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 36px;
        height: 36px;
        background: var(--primary-soft);
        color: var(--primary-text);
        border-radius: 10px;
        font-weight: 750;
        font-size: 12px;
      }

      .cb-section-heading h3 {
        margin: 0 0 4px;
        font-size: 17px;
      }

      .cb-section-heading p {
        color: var(--text-muted);
        font-size: 12px;
      }

      .cb-field-grid {
        display: grid;
        grid-template-columns:
          repeat(2, minmax(0, 1fr));
        gap: 18px;
      }

      .cb-field label,
      .cb-choice-fieldset legend {
        font-size: 13px;
        font-weight: 650;
        color: var(--text-secondary);
      }

      .cb-required {
        color: var(--danger);
      }

      .cb-field-error {
        display: block;
        color: var(--danger);
        font-size: 11px;
        line-height: 1.5;
      }

      .cb-field input[aria-invalid="true"],
      .cb-field select[aria-invalid="true"] {
        border-color: var(--danger);
      }

      .cb-password-wrapper {
        position: relative;
      }

      .cb-password-wrapper input {
        padding-right: 48px;
      }

      .cb-password-toggle {
        position: absolute;
        top: 50%;
        right: 8px;
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        padding: 0;
        transform: translateY(-50%);
        border: 0;
        border-radius: 8px;
        background: transparent;
        color: var(--text-secondary);
      }

      .cb-password-toggle:hover {
        background: var(--surface-alt);
        color: var(--primary-text);
      }

      .cb-password-rules {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        padding: 13px;
        background: var(--surface-alt);
        border-radius: 10px;
      }

      .cb-password-rules > span {
        display: flex;
        gap: 7px;
        color: var(--text-muted);
        font-size: 11px;
      }

      .cb-password-rules > span.valid {
        color: var(--success);
      }

      .cb-choice-fieldset {
        min-width: 0;
        margin: 0;
        padding: 0;
        border: 0;
      }

      .cb-choice-fieldset legend {
        margin-bottom: 10px;
        padding: 0;
      }

      .cb-choice-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .cb-choice {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 9px 13px;
        border: 1px solid var(--border);
        border-radius: 9px;
        background: var(--surface);
        font-size: 12px;
        cursor: pointer;
      }

      .cb-choice.selected {
        border-color: var(--primary);
        color: var(--primary-text);
        background: var(--primary-soft);
      }

      .cb-checkbox {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        color: var(--text-secondary);
        font-size: 12px;
        line-height: 1.7;
        cursor: pointer;
      }

      .cb-choice input,
      .cb-checkbox input {
        flex-shrink: 0;
        width: 16px;
        height: 16px;
        margin: 2px 0 0;
        accent-color: var(--primary);
      }

      .cb-checkbox-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .cb-document-box {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        padding: 24px 16px;
        background: var(--surface-alt);
        border: 1px dashed var(--border);
        border-radius: var(--radius-md);
        text-align: center;
      }

      .cb-document-box svg {
        color: var(--primary-text);
      }

      .cb-document-box strong {
        font-size: 14px;
      }

      .cb-document-box p {
        max-width: 430px;
        color: var(--text-muted);
        font-size: 12px;
      }

      .cb-consent-box {
        padding: 16px;
        background: var(--surface-alt);
        border: 1px solid var(--border);
        border-radius: var(--radius-md);
      }

      .cb-consent-box details {
        margin-bottom: 12px;
        font-size: 12px;
      }

      .cb-consent-box summary {
        cursor: pointer;
        font-weight: 650;
        color: var(--primary-text);
      }

      .cb-consent-box details p {
        padding-top: 10px;
        color: var(--text-secondary);
        font-size: 12px;
      }

      .cb-demo-box {
        display: flex;
        flex-direction: column;
        gap: 9px;
        padding: 16px;
        background: var(--surface-alt);
        border: 1px solid var(--border);
        border-radius: var(--radius-md);
      }

      .cb-demo-box strong {
        font-size: 13px;
      }

      .cb-demo-box p {
        color: var(--text-secondary);
        font-size: 11px;
        overflow-wrap: anywhere;
      }

      .cb-demo-box .btn {
        align-self: flex-start;
        min-height: 36px;
        padding: 8px 12px;
        font-size: 12px;
      }

      .cb-auth .error-message {
        margin-bottom: 0;
      }

      .cb-auth .role-fieldset {
        margin: 0;
      }

      .cb-auth button[type="submit"] {
        min-height: 50px;
      }

      @media (max-width: 600px) {
        .cb-auth.auth-card {
          padding: 21px;
        }

        .cb-field-grid {
          grid-template-columns: 1fr;
          gap: 15px;
        }

        .cb-role-card {
          min-height: 105px;
          padding: 14px 5px 9px;
        }

        .cb-role-card small {
          display: none;
        }

        .cb-role-card input {
          top: 6px;
          right: 6px;
        }

        .cb-password-rules {
          grid-template-columns: 1fr;
        }

        .cb-document-box .btn {
          width: 100%;
        }

        .cb-form-section {
          padding-top: 18px;
        }
      }
    `}</style>
  );
}

export default function Auth({
  mode = "login",
  initialRole,
}) {
  const {
    login,
    register,
    loading,
  } = useApp();

  const isRegister = mode === "register";

  const availableRoles = roleOptions.filter(
    (role) =>
      !isRegister || role.value !== "admin"
  );

  const [form, setForm] = useState(() =>
    createInitialForm(
      availableRoles.some(
        (role) => role.value === initialRole
      )
        ? initialRole
        : "booker"
    )
  );

  const [errors, setErrors] = useState({});

  const [serverError, setServerError] =
    useState("");

  const isCaretaker =
    form.role === "caretaker";

  function updateField(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,

      ...(name === "identityType"
        ? { identitySubmitted: false }
        : {}),
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: undefined,

      ...(name === "identityType"
        ? { identitySubmitted: undefined }
        : {}),
    }));

    setServerError("");
  }

  function selectRole(role) {
    if (
      !availableRoles.some(
        (option) => option.value === role
      )
    ) {
      return;
    }

    setForm((previous) => ({
      ...previous,
      role,
      email: "",
      password: "",
      confirmPassword: "",
    }));

    setErrors({});
    setServerError("");
  }

  function fillDemoCredentials() {
    const demoUser = DEMO_USERS[form.role];

    if (!demoUser) {
      return;
    }

    setForm((previous) => ({
      ...previous,
      email: demoUser.email,
      password: DEMO_PASSWORD,
    }));

    setErrors({});
    setServerError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) {
      return;
    }

    setServerError("");

    const validationErrors = isRegister
      ? validateRegistration(form)
      : validateLogin(form);

    setErrors(validationErrors);

    if (
      Object.keys(validationErrors).length > 0
    ) {
      return;
    }

    try {
      const user = isRegister
        ? await register(form)
        : await login({
            role: form.role,
            email: form.email,
            password: form.password,
          });

      window.location.hash =
        DASHBOARD_ROUTES[user.role];
    } catch (error) {
      setServerError(
        error.message ||
          "Unable to complete your request."
      );
    }
  }

  const fieldProps = (name) => ({
    name,
    value: form[name],
    onChange: updateField,
    error: errors[name],
  });

  const hasErrors =
    Object.values(errors).some(Boolean);

  return (
    <div className="container auth-container">
      <AuthStyles />

      <Card
        className={`auth-card cb-auth ${
          isRegister ? "cb-register" : ""
        }`}
      >
        <div className="cb-auth-symbol">
          <Icon
            name={isRegister ? "heart" : "shield"}
            size={28}
          />
        </div>

        <PageHeader
          eyebrow="WELCOME TO CAREBRIDGE"
          title={
            isRegister
              ? "Start your CareBridge journey"
              : "Welcome back"
          }
          description={
            isRegister
              ? "Create your account and choose the support or work that suits you."
              : "Sign in to your CareBridge workspace."
          }
        />

        <div className="info-message">
          Frontend demonstration only.
          Use fictional information and a test
          password. Do not enter real patient
          information or identity documents.
          New demo accounts reset on browser refresh.
        </div>

        <form
          className="cb-form"
          onSubmit={handleSubmit}
          noValidate
        >
          <fieldset
            className="cb-form-fieldset"
            disabled={loading}
          >
            {/* ROLE SELECTION */}

            <fieldset className="role-fieldset">
              <legend>
                {isRegister
                  ? "I want to join as"
                  : "Sign in as"}
              </legend>

              <div
                className={`cb-role-grid ${
                  isRegister ? "two-roles" : ""
                }`}
              >
                {availableRoles.map((role) => (
                  <label
                    key={role.value}
                    className={`cb-role-card ${
                      form.role === role.value
                        ? "selected"
                        : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={role.value}
                      checked={
                        form.role === role.value
                      }
                      onChange={() =>
                        selectRole(role.value)
                      }
                    />

                    <Icon name={role.icon} />

                    <strong>{role.title}</strong>

                    <small>
                      {role.description}
                    </small>
                  </label>
                ))}
              </div>

              <FieldError
                name="role"
                message={errors.role}
              />
            </fieldset>

            {/* LOGIN FORM */}

            {!isRegister && (
              <>
                <InputField
                  {...fieldProps("email")}
                  label="Email address"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  maxLength={254}
                />

                <PasswordField
                  {...fieldProps("password")}
                  label="Password"
                  autoComplete="current-password"
                />

                <div className="cb-demo-box">
                  <strong>
                    Test with a demo account
                  </strong>

                  <p>
                    Email: {
                      DEMO_USERS[form.role]?.email
                    }
                  </p>

                  <p>
                    Password: {DEMO_PASSWORD}
                  </p>

                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={fillDemoCredentials}
                  >
                    Use Demo Credentials
                  </button>
                </div>
              </>
            )}

            {/* REGISTRATION FORM */}

            {isRegister && (
              <>
                {/* PERSONAL INFORMATION */}

                <FormSection
                  number="01"
                  title="Personal information"
                  description="Tell us a little about yourself."
                >
                  <div className="cb-field-grid">
                    <InputField
                      {...fieldProps("name")}
                      label="Full name"
                      placeholder="Enter your name"
                      autoComplete="name"
                      maxLength={80}
                    />

                    <InputField
                      {...fieldProps("email")}
                      label="Email address"
                      type="email"
                      placeholder="you@example.com"
                      autoComplete="email"
                      maxLength={254}
                    />

                    <InputField
                      {...fieldProps("phone")}
                      label="Mobile number"
                      type="tel"
                      inputMode="numeric"
                      placeholder="10-digit mobile number"
                      autoComplete="tel-national"
                      maxLength={10}
                    />

                    <InputField
                      {...fieldProps("city")}
                      label="City"
                      placeholder="e.g. Coimbatore"
                      autoComplete="address-level2"
                      maxLength={80}
                    />
                  </div>
                </FormSection>

                {/* ACCOUNT SECURITY */}

                <FormSection
                  number="02"
                  title="Account security"
                  description="Create a password for your account."
                >
                  <div className="cb-field-grid">
                    <PasswordField
                      {...fieldProps("password")}
                      label="Password"
                      autoComplete="new-password"
                    />

                    <PasswordField
                      {...fieldProps(
                        "confirmPassword"
                      )}
                      label="Confirm password"
                      autoComplete="new-password"
                    />
                  </div>

                  <PasswordRequirements
                    password={form.password}
                  />
                </FormSection>

                {/* CARETAKER PROFESSIONAL DETAILS */}

                {isCaretaker && (
                  <>
                    <FormSection
                      number="03"
                      title="Professional information"
                      description="Help families understand your experience and service availability."
                    >
                      <CheckboxField
                        name="adultConfirmed"
                        checked={
                          form.adultConfirmed
                        }
                        onChange={updateField}
                        error={
                          errors.adultConfirmed
                        }
                      >
                        I confirm that I am at
                        least 18 years old.
                      </CheckboxField>

                      <div className="cb-field-grid">
                        <InputField
                          {...fieldProps(
                            "experienceYears"
                          )}
                          label="Experience in years"
                          type="number"
                          min="0"
                          max="60"
                          step="1"
                          placeholder="0 for a beginner"
                        />

                        <InputField
                          {...fieldProps(
                            "dailyCharge"
                          )}
                          label="Daily charge (₹)"
                          type="number"
                          min="1"
                          max="100000"
                          step="1"
                          placeholder="e.g. 800"
                        />

                        <SelectField
                          {...fieldProps(
                            "shiftHours"
                          )}
                          label="Working shift"
                          options={[
                            {
                              value: "4",
                              label: "4 hours",
                            },
                            {
                              value: "8",
                              label: "8 hours",
                            },
                            {
                              value: "12",
                              label: "12 hours",
                            },
                          ]}
                        />
                      </div>

                      <ChoiceGroup
                        name="languages"
                        label="Languages known *"
                        options={languageOptions}
                        selected={form.languages}
                        onChange={updateField}
                        error={errors.languages}
                      />

                      <ChoiceGroup
                        name="workingDays"
                        label="Preferred working days *"
                        options={workingDayOptions}
                        selected={form.workingDays}
                        onChange={updateField}
                        error={errors.workingDays}
                      />
                    </FormSection>

                    {/* DOCUMENT VERIFICATION */}

                    <FormSection
                      number="04"
                      title="Identity verification"
                      description="Your profile must be reviewed before you can receive bookings."
                    >
                      <StatusBadge type="warning">
                        Verification required
                      </StatusBadge>

                      <SelectField
                        {...fieldProps(
                          "identityType"
                        )}
                        label="Identity document type"
                        options={[
                          {
                            value: "",
                            label: "Select document",
                          },
                          {
                            value: "Government ID",
                            label: "Government ID",
                          },
                          {
                            value: "Driving licence",
                            label: "Driving licence",
                          },
                          {
                            value: "Passport",
                            label: "Passport",
                          },
                        ]}
                      />

                      <div className="cb-document-box">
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
                            ? "Demo document attached"
                            : "Simulate document submission"}
                        </strong>

                        <p>
                          No actual file is required.
                          This button creates a
                          fictional document record
                          for frontend testing.
                        </p>

                        <button
                          type="button"
                          className="btn btn-outline"
                          disabled={!form.identityType}
                          onClick={() =>
                            updateField(
                              "identitySubmitted",
                              !form.identitySubmitted
                            )
                          }
                        >
                          {form.identitySubmitted
                            ? "Remove Demo Document"
                            : "Attach Demo Document"}
                        </button>

                        <FieldError
                          name="identitySubmitted"
                          message={
                            errors.identitySubmitted
                          }
                        />
                      </div>

                      <SelectField
                        {...fieldProps(
                          "supportingDocument"
                        )}
                        label="Simulated supporting document"
                        required={false}
                        options={[
                          {
                            value: "",
                            label: "None / Not applicable",
                          },
                          {
                            value:
                              "Experience certificate",
                            label:
                              "Experience certificate",
                          },
                          {
                            value:
                              "Training certificate",
                            label:
                              "Training certificate",
                          },
                          {
                            value: "Reference letter",
                            label: "Reference letter",
                          },
                        ]}
                      />

                      <CheckboxField
                        name="careScopeAccepted"
                        checked={
                          form.careScopeAccepted
                        }
                        onChange={updateField}
                        error={
                          errors.careScopeAccepted
                        }
                      >
                        I understand that caretaker
                        services are limited to
                        permitted non-clinical support
                        and must follow hospital rules.
                      </CheckboxField>
                    </FormSection>
                  </>
                )}

                {/* DEMO CONDITIONS AND CONSENT */}

                <FormSection
                  number={isCaretaker ? "05" : "03"}
                  title="Confirmation and consent"
                >
                  <div className="cb-consent-box">
                    <details>
                      <summary>
                        Read demo usage conditions
                      </summary>

                      <p>
                        This application is a
                        development prototype.
                        No real service booking,
                        payment or identity
                        verification is performed.
                        Use fictional information only.
                      </p>

                      <p>
                        Caretaker services must remain
                        within hospital-approved
                        non-clinical responsibilities.
                        These demo conditions are not
                        final production terms.
                      </p>
                    </details>

                    <CheckboxField
                      name="consent"
                      checked={form.consent}
                      onChange={updateField}
                      error={errors.consent}
                    >
                      I understand and accept the
                      demo usage conditions.
                    </CheckboxField>
                  </div>
                </FormSection>
              </>
            )}

            {/* VALIDATION MESSAGES */}

            {hasErrors && (
              <div
                className="error-message"
                role="alert"
              >
                Please correct the highlighted
                fields before continuing.
              </div>
            )}

            {serverError && (
              <div
                className="error-message"
                role="alert"
              >
                {serverError}
              </div>
            )}

            {/* SUBMIT BUTTON */}

            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={loading}
            >
              {loading
                ? "Processing..."
                : isRegister
                  ? "Create Account"
                  : "Sign In"}

              {!loading && (
                <Icon name="arrow" size={18} />
              )}
            </button>
          </fieldset>
        </form>

        <p className="auth-switch">
          {isRegister
            ? "Already have an account?"
            : "New to CareBridge?"}

          {" "}

          <a
            href={
              isRegister
                ? `#/login?role=${form.role}`
                : `#/register?role=${
                    form.role === "admin"
                      ? "booker"
                      : form.role
                  }`
            }
          >
            {isRegister
              ? "Sign in"
              : "Create an account"}
          </a>
        </p>

        <a href="#/" className="back-link">
          ← Back to Home
        </a>
      </Card>
    </div>
  );
}
