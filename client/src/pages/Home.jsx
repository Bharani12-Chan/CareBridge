import React, {
  useState,
  useSyncExternalStore,
} from "react";

import { useApp } from "../context/AppContext";

import api, {
  HOSPITALS,
  availabilityError,
  todayISO,
  addDays,
} from "../services/api";

import { dashboardHref } from "../components/Layout";

import {
  Icon,
  Avatar,
  StatusBadge,
  formatMoney,
} from "../components/UI";

const initialFilters = {
  search: "",
  city: "",
  budget: "",
  start: "",
  end: "",
  availableOnly: true,
};

function HomeStyles() {
  return (
    <style>{`
      .cb-home section[id] {
        scroll-margin-top: 100px;
      }

      .cb-home .hp-section {
        padding: 65px 0;
      }

      .cb-home .hp-heading {
        max-width: 650px;
        margin-bottom: 28px;
      }

      .cb-home .hp-heading h2 {
        margin: 9px 0;
        font-size: clamp(25px, 4vw, 39px);
        letter-spacing: -.035em;
        line-height: 1.2;
      }

      .cb-home .hp-heading p {
        color: var(--text-secondary);
      }

      .cb-home .hp-hero {
        background:
          radial-gradient(ellipse at 85% 25%,
            var(--primary-soft), transparent 50%);
        padding: 74px 0;
      }

      .cb-home .hp-hero-grid {
        display: grid;
        grid-template-columns: minmax(0, 1.15fr) minmax(0, .85fr);
        align-items: center;
        gap: 50px;
      }

      .cb-home .hp-hero h1 {
        font-size: clamp(40px, 6vw, 68px);
        line-height: 1.08;
        letter-spacing: -.055em;
        margin: 18px 0;
      }

      .cb-home .hp-accent {
        color: var(--primary-text);
      }

      .cb-home .hp-hero p {
        max-width: 560px;
        color: var(--text-secondary);
        font-size: 17px;
        line-height: 1.8;
      }

      .cb-home .hp-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        margin-top: 25px;
      }

      .cb-home .hp-hero-note {
        display: flex;
        align-items: flex-start;
        gap: 9px;
        margin-top: 22px;
        color: var(--text-muted);
        font-size: 12px;
      }

      .cb-home .hp-visual {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 28px;
        padding: 24px;
        box-shadow: var(--shadow-md);
      }

      .cb-home .hp-visual-top,
      .cb-home .hp-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
      }

      .cb-home .hp-feature-icon {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 46px;
        height: 46px;
        background: var(--primary-soft);
        color: var(--primary-text);
        border-radius: 14px;
      }

      .cb-home .hp-visual-banner {
        margin: 20px 0;
        padding: 27px 20px;
        background: var(--primary-soft);
        color: var(--primary-text);
        border-radius: 19px;
      }

      .cb-home .hp-visual-banner h3 {
        font-size: 25px;
        margin: 12px 0 6px;
      }

      .cb-home .hp-visual-banner p {
        font-size: 13px;
        color: inherit;
      }

      .cb-home .hp-visual-item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 15px 0;
        border-bottom: 1px solid var(--border);
      }

      .cb-home .hp-visual-item:last-child {
        border-bottom: 0;
      }

      .cb-home .hp-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 18px;
      }

      .cb-home .hp-two {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 24px;
        align-items: start;
      }

      .cb-home .hp-card {
        display: flex;
        flex-direction: column;
        gap: 14px;
        min-width: 0;
        padding: 24px;
        border: 1px solid var(--border);
        border-radius: 18px;
        background: var(--surface);
        box-shadow: var(--shadow-sm);
      }

      .cb-home .hp-card p {
        font-size: 13px;
        color: var(--text-secondary);
      }

      .cb-home .hp-alt {
        background: var(--surface-alt);
      }

      .cb-home .hp-filters {
        margin-bottom: 22px;
      }

      .cb-home .hp-filter-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 15px;
      }

      .cb-home .hp-field {
        display: flex;
        flex-direction: column;
        gap: 7px;
        color: var(--text-secondary);
        font-size: 12px;
        font-weight: 600;
      }

      .cb-home .hp-field input,
      .cb-home .hp-field select {
        width: 100%;
        min-width: 0;
        min-height: 44px;
        padding: 10px 12px;
        background: var(--surface);
        color: var(--text);
        border: 1px solid var(--border);
        border-radius: 10px;
        font-size: 14px;
      }

      .cb-home .hp-profile {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
      }

      .cb-home .hp-avatar {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 50px;
        height: 50px;
        background: var(--primary-soft);
        color: var(--primary-text);
        border-radius: 15px;
        font-weight: 750;
      }

      .cb-home .hp-price {
        padding-top: 13px;
        border-top: 1px solid var(--border);
        margin-top: auto;
      }

      .cb-home .hp-price strong {
        font-size: 27px;
        color: var(--primary-text);
      }

      .cb-home .hp-tags {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
      }

      .cb-home .hp-tag {
        padding: 6px 9px;
        background: var(--surface-alt);
        border-radius: 7px;
        color: var(--text-secondary);
        font-size: 11px;
      }

      .cb-home .hp-faq {
        max-width: 850px;
        margin-inline: auto;
      }

      .cb-home .hp-faq details {
        padding: 19px 21px;
        margin-bottom: 12px;
        border: 1px solid var(--border);
        border-radius: 13px;
        background: var(--surface);
      }

      .cb-home .hp-faq summary {
        font-weight: 650;
        cursor: pointer;
      }

      .cb-home .hp-faq details p {
        margin-top: 12px;
        color: var(--text-secondary);
        line-height: 1.7;
      }

      .cb-home .hp-cta {
        padding: 38px;
        border: 1px solid var(--border);
        border-radius: 24px;
        background: var(--primary-soft);
        color: var(--primary-text);
      }

      .cb-home .hp-cta h2 {
        font-size: clamp(25px, 4vw, 36px);
      }

      @media (max-width: 1000px) {
        .cb-home .hp-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .cb-home .hp-hero-grid {
          gap: 25px;
        }
      }

      @media (max-width: 760px) {
        .cb-home .hp-hero-grid,
        .cb-home .hp-two {
          grid-template-columns: 1fr;
        }

        .cb-home .hp-filter-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .cb-home .hp-hero,
        .cb-home .hp-section {
          padding: 42px 0;
        }
      }

      @media (max-width: 500px) {
        .cb-home .hp-grid,
        .cb-home .hp-filter-grid {
          grid-template-columns: 1fr;
        }

        .cb-home .hp-card,
        .cb-home .hp-visual,
        .cb-home .hp-cta {
          padding: 20px;
        }

        .cb-home .hp-actions > * {
          width: 100%;
        }

        .cb-home .hp-hero p {
          font-size: 15px;
        }
      }
    `}</style>
  );
}

function Heading({ eyebrow, title, description }) {
  return (
    <div className="hp-heading">
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  );
}

function Feature({ icon, title, description }) {
  return (
    <article className="hp-card">
      <span className="hp-feature-icon">
        <Icon name={icon} size={23} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
    </article>
  );
}

function CaretakerDirectory({ profiles, user }) {
  const [filter, setFilter] = useState(initialFilters);

  function update(name, value) {
    setFilter(previous => ({
      ...previous,
      [name]: value,
      ...(name === "start" && previous.end && previous.end < value
        ? { end: value }
        : {}),
    }));
  }

  const partialDates = Boolean(filter.start) !== Boolean(filter.end);

  const results = profiles.filter(person => {
    const searchable = [
      person.name,
      person.city,
      ...(person.languages || []),
    ].join(" ").toLowerCase();

    return searchable.includes(filter.search.trim().toLowerCase()) &&
      (!filter.city || person.city === filter.city) &&
      (!filter.budget || person.dailyCharge <= Number(filter.budget)) &&
      (!filter.availableOnly || person.availability === "available") &&
      !partialDates &&
      (!(filter.start && filter.end) ||
        !availabilityError(person, filter.start, filter.end));
  });

  const directoryHref = !user
    ? "#/register?role=booker"
    : dashboardHref(
        user.role,
        user.role === "booker" ? "find-care" : "overview"
      );

  return (
    <section id="caretakers" className="hp-section hp-alt">
      <div className="container">
        <Heading
          eyebrow="FIND CARE"
          title="Find support that fits your needs."
          description="Compare fictional caretaker profiles, experience, daily charges and availability."
        />

        <div className="hp-card hp-filters">
          <div className="hp-filter-grid">
            <label className="hp-field">
              Search caretakers
              <input
                type="search"
                placeholder="Name, city or language"
                value={filter.search}
                onChange={event => update("search", event.target.value)}
              />
            </label>

            <label className="hp-field">
              Location
              <select value={filter.city}
                onChange={event => update("city", event.target.value)}>
                <option value="">All cities</option>
                {Object.keys(HOSPITALS).map(city => (
                  <option key={city}>{city}</option>
                ))}
              </select>
            </label>

            <label className="hp-field">
              Daily budget
              <select value={filter.budget}
                onChange={event => update("budget", event.target.value)}>
                <option value="">Any budget</option>
                <option value="800">Up to ₹800</option>
                <option value="1000">Up to ₹1,000</option>
                <option value="1500">Up to ₹1,500</option>
              </select>
            </label>

            <label className="hp-field">
              Start date
              <input
                type="date"
                min={todayISO()}
                value={filter.start}
                onChange={event => update("start", event.target.value)}
              />
            </label>

            <label className="hp-field">
              End date
              <input
                type="date"
                min={filter.start || todayISO()}
                max={filter.start ? addDays(filter.start, 29) : undefined}
                value={filter.end}
                onChange={event => update("end", event.target.value)}
              />
            </label>
          </div>

          <div className="hp-row">
            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="checkbox"
                checked={filter.availableOnly}
                onChange={event =>
                  update("availableOnly", event.target.checked)
                }
              />
              Available profiles only
            </label>

            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setFilter(initialFilters)}
            >
              Clear Filters
            </button>
          </div>
        </div>

        {partialDates && (
          <div className="info-message">
            Select both dates to check date-specific availability.
          </div>
        )}

        <p className="muted" style={{ marginBottom: 18 }} aria-live="polite">
          {results.length} matching demo profiles
        </p>

        <div className="hp-grid">
          {results.map(person => (
            <article className="hp-card" key={person.id}>
              <div className="hp-profile">
                <span className="hp-avatar">
                  {person.name.split(/\s+/).slice(0, 2)
                    .map(word => word[0]).join("").toUpperCase()}
                </span>

                <div>
                  <h3>{person.name}</h3>
                  <p>{person.city}</p>
                </div>
              </div>

              <div className="hp-tags">
                <StatusBadge type="success">Demo verified</StatusBadge>

                <StatusBadge type={
                  person.availability === "available" ? "success" : "warning"
                }>
                  {person.availability}
                </StatusBadge>
              </div>

              <p>
                ★ {person.rating ?? "New"} · {person.reviewCount || 0} reviews
              </p>

              <p>{person.experienceYears} years experience</p>

              <div className="hp-tags">
                {(person.languages || []).map(language => (
                  <span className="hp-tag" key={language}>{language}</span>
                ))}
              </div>

              <p>{person.workingDays?.join(" · ")}</p>

              <div className="hp-price">
                <strong>{formatMoney(person.dailyCharge)}</strong>
                <p>Per {person.shiftHours}-hour day</p>
              </div>

              <a className="btn btn-outline btn-block" href={directoryHref}>
                {user && user.role !== "booker"
                  ? "Open Workspace"
                  : "Explore in Booker Dashboard"}
              </a>
            </article>
          ))}
        </div>

        {!results.length && (
          <div className="hp-card">
            <h3>No matching caretakers</h3>
            <p>
              Try changing your filters or selecting different
              service dates.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

const faqs = [
  [
    "What does a CareBridge caretaker do?",
    "Caretakers provide companionship, family coordination and permitted non-clinical assistance. They do not replace doctors or nurses.",
  ],
  [
    "How are caretakers verified?",
    "Caretakers submit identity and supporting records for administrative review. This frontend uses simulated records only.",
  ],
  [
    "Can I book a caretaker for multiple days?",
    "The demo supports 1 to 30 consecutive days, subject to working schedules and existing reservations.",
  ],
  [
    "How are charges calculated?",
    "The total is the caretaker's daily rate multiplied by the number of booked service days.",
  ],
  [
    "Can I become a part-time caretaker?",
    "Eligible adults can register, select their working days and daily rates, and submit verification records.",
  ],
  [
    "Does CareBridge collect real payments?",
    "No. This development prototype uses simulated payments, refunds and payouts.",
  ],
];

export default function Home() {
  const { user } = useApp();

  const profiles = useSyncExternalStore(
    api.public.subscribe,
    api.public.getSnapshot
  );

  const caretakerHref = user
    ? dashboardHref(user.role)
    : "#/register?role=caretaker";

  return (
    <div className="cb-home">
      <HomeStyles />

      <section className="hp-hero">
        <div className="container hp-hero-grid">
          <div>
            <span className="eyebrow">CARE · CONNECTION · PEACE OF MIND</span>

            <h1>
              Care when you
              <span className="hp-accent"> can't be there.</span>
            </h1>

            <p>
              Connect families with responsible caretakers for
              everyday hospital support, flexible schedules and
              meaningful part-time work opportunities.
            </p>

            <div className="hp-actions">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => document.getElementById("caretakers")
                  ?.scrollIntoView({ block: "start" })}
              >
                <Icon name="search" size={19} />
                Find a Caretaker
              </button>

              <a
                className="btn btn-outline btn-lg"
                href={caretakerHref}
              >
                {user ? "My Dashboard" : "Become a Caretaker"}
              </a>
            </div>

            <div className="hp-hero-note">
              <Icon name="shield" size={18} />
              Non-clinical support only · Hospital permission required
            </div>
          </div>

          <div className="hp-visual">
            <div className="hp-visual-top">
              <strong>CareBridge</strong>
              <StatusBadge>Demo workspace</StatusBadge>
            </div>

            <div className="hp-visual-banner">
              <Icon name="heart" size={40} />
              <h3>Care that brings families closer.</h3>
              <p>
                Plan support, stay informed and manage your
                family's care requirements.
              </p>
            </div>

            {[
              ["shield", "Reviewed profiles", "Caretaker eligibility workflow"],
              ["calendar", "Flexible scheduling", "Choose suitable service dates"],
              ["wallet", "Clear pricing", "Know the cost before requesting care"],
            ].map(([icon, title, description]) => (
              <div className="hp-visual-item" key={title}>
                <span className="hp-feature-icon">
                  <Icon name={icon} />
                </span>

                <div>
                  <strong>{title}</strong>
                  <p style={{ fontSize: 12 }}>{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CaretakerDirectory profiles={profiles} user={user} />

      <section className="hp-section" id="how-it-works">
        <div className="container">
          <Heading
            eyebrow="HOW IT WORKS"
            title="Arrange care in three simple steps."
          />

          <div className="hp-grid">
            <Feature
              icon="search"
              title="01. Find a caretaker"
              description="Compare reviewed profiles, location, languages, experience and available dates."
            />
            <Feature
              icon="calendar"
              title="02. Request support"
              description="Choose a patient profile, hospital, care requirement and service dates."
            />
            <Feature
              icon="heart"
              title="03. Stay connected"
              description="Track the booking, recorded daily activities and completed care."
            />
          </div>
        </div>
      </section>

      <section id="trust" className="hp-section hp-alt">
        <div className="container">
          <Heading
            eyebrow="TRUST AND RESPONSIBILITY"
            title="Designed around dignity and responsible support."
          />

          <div className="hp-grid">
            <Feature
              icon="shield"
              title="Verification workflow"
              description="Administrative review of caretaker eligibility and identity records."
            />
            <Feature
              icon="file"
              title="Clear service boundaries"
              description="Everyday non-clinical support within hospital permissions."
            />
            <Feature
              icon="star"
              title="Accountable feedback"
              description="Completed-booking reviews and support request resolution."
            />
          </div>
        </div>
      </section>

      <section id="earn-with-us" className="hp-section">
        <div className="container hp-two">
          <div>
            <Heading
              eyebrow="WORK WITH CAREBRIDGE"
              title="Make your available time meaningful."
              description="Register as a caretaker, set your own service schedule and daily rate, and manage eligible care assignments."
            />

            <a className="btn btn-primary" href={caretakerHref}>
              {user ? "Open Workspace" : "Register as a Caretaker"}
            </a>
          </div>

          <div className="hp-card">
            {[
              "Choose weekdays or weekends",
              "Manage date-specific availability",
              "Set daily charges and working hours",
              "Track assignments and gross earnings",
              "Receive reviews after completed bookings",
            ].map(item => (
              <div className="hp-visual-item" key={item}>
                <Icon name="check" size={20} />
                <strong>{item}</strong>
              </div>
            ))}

            <p>Booking opportunities and earnings are not guaranteed.</p>
          </div>
        </div>
      </section>

      <section id="faq" className="hp-section hp-alt">
        <div className="container">
          <div className="hp-faq">
            <Heading
              eyebrow="FAQs"
              title="Frequently asked questions."
            />

            {faqs.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="hp-section">
        <div className="container">
          <div className="hp-cta">
            <h2>Make care easier to arrange.</h2>

            <p style={{ marginTop: 10 }}>
              Explore the CareBridge demonstration today.
            </p>

            <div className="hp-actions">
              <a
                className="btn btn-primary"
                href={user
                  ? dashboardHref(user.role)
                  : "#/register?role=booker"}
              >
                {user ? "Go to Dashboard" : "Get Started"}
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}