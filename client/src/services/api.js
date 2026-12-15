import {
  DEMO_USERS,
  MOCK_CARETAKERS,
  ROLES,
} from "../data/mockData";

/* ========== CONFIGURATION ========== */

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "/api";

export const DEMO_PASSWORD = "CareBridge@123";

export const HOSPITALS = Object.fromEntries(
  ["Coimbatore", "Chennai", "Bengaluru"].map(city => [
    city,
    [
      `Demo Hospital A - ${city}`,
      `Demo Hospital B - ${city}`,
    ],
  ])
);

export const LANGUAGES = [
  "Tamil", "English", "Hindi",
  "Telugu", "Malayalam", "Kannada",
];

export const WORKING_DAYS = ["Weekdays", "Weekends"];

export const IDENTITY_TYPES = [
  "Government ID", "Driving licence", "Passport",
];

export const SUPPORTING_TYPES = [
  "",
  "Experience certificate",
  "Training certificate",
  "Reference letter",
];

export const SUPPORT_OPTIONS = [
  "Patient companionship",
  "Everyday non-clinical assistance",
  "Family coordination",
];

export const CARE_UPDATE_TYPES = [
  "Companionship provided",
  "Family coordination completed",
  "Permitted everyday assistance provided",
  "Hospital staff contacted",
  "General care update",
];

export const BOOKING_STATUSES = [
  "pending", "accepted", "confirmed", "active",
  "completed", "cancelled", "declined",
];

export const SUPPORT_CATEGORIES = [
  "Booking dispute",
  "Payment issue",
  "Review report",
  "Account / verification",
  "Other",
];

const RESERVED = [
  "pending", "accepted", "confirmed", "active",
];

const CANCELLABLE = [
  "pending", "accepted", "confirmed",
];

const RELATIONSHIPS = [
  "Parent", "Spouse", "Sibling",
  "Relative", "Other authorised person",
];

const subscribers = new Set();
const credentialsStore = new Map();

let currentUserId = null;

/* ========== COMMON UTILITIES ========== */

const clone = value => structuredClone(value);
const now = () => new Date().toISOString();
const id = prefix => `${prefix}-${crypto.randomUUID()}`;
const text = value => String(value ?? "").trim();
const emailOf = value => text(value).toLowerCase();
const unique = values => [...new Set(values)];

const validEmail = value =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const validPhone = value =>
  /^[6-9]\d{9}$/.test(text(value));

const validPassword = value =>
  typeof value === "string" &&
  value.length >= 8 &&
  value.length <= 128 &&
  /[A-Z]/.test(value) &&
  /[a-z]/.test(value) &&
  /\d/.test(value) &&
  /[^A-Za-z0-9\s]/.test(value);

function ensure(condition, message) {
  if (!condition) throw new Error(message);
}

function selection(values, allowed) {
  return Array.isArray(values) &&
    values.length > 0 &&
    values.every(value => allowed.includes(value));
}

function validate(errors) {
  const messages = Object.values(errors);
  if (messages.length) throw new Error(messages[0]);
}

function requiredNote(value, min = 3, max = 300) {
  const message = text(value);

  ensure(
    message.length >= min && message.length <= max,
    `Enter a reason or note of ${min}–${max} characters.`
  );

  return message;
}

/* ========== DATE UTILITIES ========== */

export function todayISO() {
  const d = new Date();

  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) {
    return false;
  }

  const d = new Date(`${value}T00:00:00Z`);

  return Number.isFinite(d.getTime()) &&
    d.toISOString().slice(0, 10) === value;
}

export function addDays(value, amount) {
  if (!validDate(value)) return "";

  const d = new Date(`${value}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + amount);

  return d.toISOString().slice(0, 10);
}

export function dayType(value) {
  const day = new Date(
    `${value}T00:00:00Z`
  ).getUTCDay();

  return day === 0 || day === 6
    ? "Weekends"
    : "Weekdays";
}

export function getServiceDays(start, end) {
  if (!validDate(start) || !validDate(end) || end < start) {
    return [];
  }

  const result = [];

  for (let day = start; day <= end; day = addDays(day, 1)) {
    result.push(day);
    if (result.length > 30) return [];
  }

  return result;
}

function nextWeekday(date) {
  while (dayType(date) === "Weekends") {
    date = addDays(date, 1);
  }

  return date;
}

export function availabilityError(person, start, end) {
  if (!person) return "Caretaker not found.";

  if (person.verificationStatus !== "verified") {
    return "Caretaker verification is required.";
  }

  if (person.availability !== "available") {
    return "Caretaker is currently unavailable.";
  }

  if (
    !Number.isInteger(person.dailyCharge) ||
    person.dailyCharge <= 0 ||
    ![4, 8, 12].includes(person.shiftHours)
  ) {
    return "Caretaker pricing or shift is incomplete.";
  }

  const days = getServiceDays(start, end);

  if (!days.length) {
    return "Choose a valid range of 1 to 30 days.";
  }

  if (start < todayISO()) {
    return "Past dates cannot be booked.";
  }

  for (const day of days) {
    if (!person.workingDays?.includes(dayType(day))) {
      return `Caretaker does not work on ${day}.`;
    }

    if (person.blockedDates?.includes(day)) {
      return `Caretaker has blocked ${day}.`;
    }

    if (person.reservedDates?.includes(day)) {
      return `Caretaker already has a reservation on ${day}.`;
    }
  }

  return "";
}

/* ========== SHARED DEMO DATABASE ========== */

const store = {
  users: clone(Object.values(DEMO_USERS)),

  caretakers: MOCK_CARETAKERS
    .filter(person => person.id !== DEMO_USERS.caretaker.id)
    .map(person => ({
      ...clone(person),

      hospitals: [...(HOSPITALS[person.city] || [])],
      languages: person.languages || [],
      workingDays: person.workingDays || [],
      services: person.services || [...SUPPORT_OPTIONS],

      blockedDates: [],
      documentHistory: [],
      adultConfirmed: true,
      careScopeAccepted: true,

      baselineRating: person.rating,
      baselineReviewCount: person.reviewCount || 0,

      documents: [{
        id: `DOC-${person.id}`,
        type: "Government ID",
        status: person.verificationStatus === "verified"
          ? "approved"
          : "pending",
        simulated: true,
      }],
    })),

  patients: [],
  bookings: [],
  transactions: [],
  reviews: [],
  payouts: [],
  tickets: [],
  activity: [],
};

const sampleEmails = {
  CT002: "priya.verified@example.com",
  CT003: "karthik.verified@example.com",
  CT004: "meena.verified@example.com",
  CT005: "anjali.verified@example.com",
  CT006: "rahul.pending@example.com",
};

for (const person of store.caretakers) {
  store.users.push({
    id: person.id,
    name: person.name,
    email: sampleEmails[person.id] ||
      `${person.id.toLowerCase()}@example.com`,
    city: person.city,
    role: "caretaker",
    status: "active",
  });
}

store.caretakers.push({
  id: DEMO_USERS.caretaker.id,
  name: DEMO_USERS.caretaker.name,

  city: "",
  experienceYears: 0,
  dailyCharge: null,
  shiftHours: 8,

  languages: [],
  workingDays: [],
  hospitals: [],
  services: [...SUPPORT_OPTIONS],

  adultConfirmed: false,
  careScopeAccepted: false,

  blockedDates: [],
  documents: [],
  documentHistory: [],

  verificationStatus: "pending",
  availability: "unavailable",

  rating: null,
  reviewCount: 0,
  completedBookings: 0,
  baselineRating: null,
  baselineReviewCount: 0,
});

/* ========== SAMPLE PATIENT AND BOOKINGS ========== */

const demoPatient = {
  id: "PT-DEMO001",
  bookerId: DEMO_USERS.booker.id,
  name: "Sample Patient A",
  relationship: "Parent",
  city: "Coimbatore",
  hospital: HOSPITALS.Coimbatore[0],
  contactName: "Sample Contact",
  contactPhone: "9000000000",
  createdAt: now(),
  updatedAt: now(),
};

store.patients.push(demoPatient);

function patientSnapshot(patient) {
  const {
    name, relationship, city, hospital,
    contactName, contactPhone,
  } = patient;

  return {
    name, relationship, city, hospital,
    contactName, contactPhone,
  };
}

function seedBooking(
  bookingId, caretakerId, date, status, paymentStatus
) {
  const person = store.caretakers.find(
    item => item.id === caretakerId
  );

  if (!person) return;

  const timestamp = status === "completed"
    ? `${date}T12:00:00Z`
    : now();

  const booking = {
    id: bookingId,
    bookerId: DEMO_USERS.booker.id,
    caretakerId: person.id,
    caretakerName: person.name,

    patientId: demoPatient.id,
    patient: patientSnapshot(demoPatient),

    city: demoPatient.city,
    hospital: demoPatient.hospital,
    startDate: date,
    endDate: date,
    serviceDays: 1,

    shiftHours: person.shiftHours,
    dailyCharge: person.dailyCharge,
    totalAmount: person.dailyCharge,
    currency: "INR",

    support: SUPPORT_OPTIONS[0],
    status,
    paymentStatus,

    checkIns: status === "completed"
      ? [{ date, time: timestamp }]
      : [],

    careUpdates: [],
    completedAt: status === "completed" ? timestamp : null,
    createdAt: timestamp,
    updatedAt: timestamp,

    timeline: [{
      status,
      time: timestamp,
      note: "Imported fictional demo record.",
    }],
  };

  store.bookings.push(booking);

  if (paymentStatus === "paid") {
    store.transactions.push({
      id: `TX-${bookingId}`,
      bookingId,
      bookerId: booking.bookerId,
      caretakerId,
      type: "payment",
      amount: booking.totalAmount,
      currency: "INR",
      method: "simulation",
      status: "success",
      createdAt: timestamp,
    });
  }
}

seedBooking(
  "CB-DEMO001", "CT002",
  nextWeekday(addDays(todayISO(), -7)),
  "completed", "paid"
);

seedBooking(
  "CB-DEMO002", "CT003",
  nextWeekday(addDays(todayISO(), 2)),
  "accepted", "unpaid"
);

/* ========== USER ACCESS AND DIRECTORY ========== */

function getUser(userId) {
  const account = store.users.find(
    user => user.id === userId
  );

  if (!account) return null;

  const profile = account.role === "caretaker"
    ? store.caretakers.find(item => item.id === userId)
    : null;

  return clone({
    ...account,
    ...profile,

    id: account.id,
    role: account.role,
    status: account.status,
    email: account.email,
  });
}

function requireRole(role) {
  const user = getUser(currentUserId);

  ensure(
    user?.role === role && user.status === "active",
    "You are not authorised to perform this action."
  );

  return user;
}

function getProfile(userId) {
  const profile = store.caretakers.find(
    item => item.id === userId
  );

  ensure(profile, "Caretaker profile not found.");

  return profile;
}

function requireCaretaker(verified = false) {
  const user = requireRole("caretaker");
  const profile = getProfile(user.id);

  if (verified) {
    ensure(
      profile.verificationStatus === "verified",
      "Caretaker verification is required."
    );
  }

  return profile;
}

function reservedDates(caretakerId, excludeId = null) {
  return unique(
    store.bookings
      .filter(item =>
        item.caretakerId === caretakerId &&
        item.id !== excludeId &&
        RESERVED.includes(item.status)
      )
      .flatMap(item =>
        getServiceDays(item.startDate, item.endDate)
      )
  ).sort();
}

function publicProfile(person, excludeId = null) {
  const {
    id, name, city, experienceYears,
    dailyCharge, shiftHours, rating,
    reviewCount, completedBookings,
    verificationStatus, availability,
  } = person;

  return {
    id, name, city, experienceYears,
    dailyCharge, shiftHours, rating,
    reviewCount, completedBookings,
    verificationStatus, availability,

    languages: person.languages || [],
    workingDays: person.workingDays || [],
    services: person.services || [],
    hospitals: person.hospitals || [],
    blockedDates: person.blockedDates || [],

    reservedDates: reservedDates(id, excludeId),
  };
}

function directory() {
  return store.caretakers
    .filter(person =>
      person.verificationStatus === "verified" &&
      store.users.some(user =>
        user.id === person.id && user.status === "active"
      )
    )
    .map(person => publicProfile(person));
}

function audit(actorId, action, recordId, note = "") {
  store.activity.unshift({
    id: id("ACT"),
    actorId,
    actorName: getUser(actorId)?.name || "System",
    action,
    recordId,
    note,
    createdAt: now(),
  });
}

/* ========== REACTIVE SNAPSHOTS ========== */

const EMPTY_BOOKER = {
  caretakers: [],
  patients: [],
  bookings: [],
  transactions: [],
  reviews: [],
  publicReviews: [],
};

const EMPTY_CARETAKER = {
  profile: null,
  bookings: [],
  transactions: [],
  reviews: [],
  payouts: [],
  reservedDates: [],
};

const EMPTY_ADMIN = {
  users: [],
  caretakers: [],
  patients: [],
  bookings: [],
  transactions: [],
  reviews: [],
  payouts: [],
  tickets: [],
  activity: [],
};

let authSnapshot = null;
let publicSnapshot = [];
let bookerSnapshot = EMPTY_BOOKER;
let caretakerSnapshot = EMPTY_CARETAKER;
let adminSnapshot = EMPTY_ADMIN;
let supportSnapshot = { tickets: [], bookings: [] };

function publish() {
  const user = getUser(currentUserId);

  authSnapshot = user?.status === "active" ? user : null;
  publicSnapshot = clone(directory());

  bookerSnapshot = EMPTY_BOOKER;
  caretakerSnapshot = EMPTY_CARETAKER;
  adminSnapshot = EMPTY_ADMIN;
  supportSnapshot = { tickets: [], bookings: [] };

  if (authSnapshot) {
    const userId = user.id;

    if (user.role === "booker") {
      const publicIds = new Set(
        publicSnapshot.map(item => item.id)
      );

      bookerSnapshot = clone({
        caretakers: publicSnapshot,

        patients: store.patients.filter(
          item => item.bookerId === userId
        ),

        bookings: store.bookings.filter(
          item => item.bookerId === userId
        ),

        transactions: store.transactions.filter(
          item => item.bookerId === userId
        ),

        reviews: store.reviews.filter(
          item => item.bookerId === userId
        ),

        publicReviews: store.reviews
          .filter(item =>
            publicIds.has(item.caretakerId) &&
            item.status === "published"
          )
          .map(({ id, caretakerId, rating, comment, createdAt }) => ({
            id, caretakerId, rating, comment, createdAt,
          })),
      });
    }

    if (user.role === "caretaker") {
      caretakerSnapshot = clone({
        profile: user,

        bookings: store.bookings
          .filter(item => item.caretakerId === userId)
          .map(item => {
            const showContact = [
              "confirmed", "active",
            ].includes(item.status);

            return {
              ...item,
              patient: {
                ...item.patient,
                contactName: showContact
                  ? item.patient.contactName : null,
                contactPhone: showContact
                  ? item.patient.contactPhone : null,
              },
            };
          }),

        transactions: store.transactions.filter(
          item => item.caretakerId === userId
        ),

        reviews: store.reviews.filter(item =>
          item.caretakerId === userId &&
          item.status === "published"
        ),

        payouts: store.payouts.filter(
          item => item.caretakerId === userId
        ),

        reservedDates: reservedDates(userId),
      });
    }

    if (user.role === "admin") {
      adminSnapshot = clone({
        ...store,

        users: store.users.map(item => getUser(item.id)),

        caretakers: store.caretakers.map(item => ({
          ...getUser(item.id),
          reservedDates: reservedDates(item.id),
        })),
      });
    }

    if (["booker", "caretaker"].includes(user.role)) {
      supportSnapshot = clone({
        tickets: store.tickets.filter(
          item => item.ownerId === userId
        ),

        bookings: store.bookings
          .filter(item =>
            user.role === "booker"
              ? item.bookerId === userId
              : item.caretakerId === userId
          )
          .map(({ id, hospital, status, startDate }) => ({
            id, hospital, status, startDate,
          })),
      });
    }
  }

  subscribers.forEach(callback => callback());
}

export function subscribe(callback) {
  subscribers.add(callback);
  return () => subscribers.delete(callback);
}

/* ========== FUTURE REST API HELPER ========== */

export async function request(endpoint, options = {}) {
  const headers = new Headers(options.headers || {});

  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    {
      ...options,
      credentials: "include",
      headers,
    }
  );

  const data = await response.json().catch(() => null);

  ensure(
    response.ok,
    data?.message || "Unable to complete the request."
  );

  return data;
}

/* ========== AUTHENTICATION VALIDATION ========== */

export function validateLogin(data) {
  const errors = {};

  if (!Object.values(ROLES).includes(data.role)) {
    errors.role = "Select a valid role.";
  }

  if (!validEmail(emailOf(data.email))) {
    errors.email = "Enter a valid email.";
  }

  if (!data.password) {
    errors.password = "Enter your password.";
  }

  return errors;
}

function validateProfessional(data) {
  const errors = {};
  const experience = Number(data.experienceYears);
  const rate = Number(data.dailyCharge);

  if (
    text(data.experienceYears) === "" ||
    !Number.isInteger(experience) ||
    experience < 0 || experience > 60
  ) {
    errors.experienceYears = "Enter experience from 0 to 60 years.";
  }

  if (
    text(data.dailyCharge) === "" ||
    !Number.isInteger(rate) ||
    rate < 1 || rate > 100000
  ) {
    errors.dailyCharge = "Enter a valid daily charge.";
  }

  if (![4, 8, 12].includes(Number(data.shiftHours))) {
    errors.shiftHours = "Select a valid shift.";
  }

  if (!selection(data.languages, LANGUAGES)) {
    errors.languages = "Select at least one language.";
  }

  if (!selection(data.workingDays, WORKING_DAYS)) {
    errors.workingDays = "Select working days.";
  }

  return errors;
}

function validateProfile(data) {
  const errors = validateProfessional(data);

  if (!Object.hasOwn(HOSPITALS, data.city)) {
    errors.city = "Select a supported service city.";
  }

  if (!selection(data.hospitals, HOSPITALS[data.city] || [])) {
    errors.hospitals = "Select supported hospitals.";
  }

  return errors;
}

export function validateRegistration(data) {
  const errors = {};

  if (!["booker", "caretaker"].includes(data.role)) {
    errors.role = "Select Booker or Caretaker.";
  }

  if (text(data.name).length < 2 || text(data.name).length > 80) {
    errors.name = "Enter a valid name.";
  }

  if (!validEmail(emailOf(data.email))) {
    errors.email = "Enter a valid email.";
  }

  if (!validPhone(data.phone)) {
    errors.phone = "Enter a valid-format Indian mobile number.";
  }

  if (!text(data.city)) {
    errors.city = "Enter your city.";
  }

  if (!validPassword(data.password)) {
    errors.password =
      "Use 8 or more characters, uppercase, lowercase, number and special character.";
  }

  if (!data.confirmPassword || data.password !== data.confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }

  if (!data.consent) {
    errors.consent = "Accept the demo usage conditions.";
  }

  if (data.role === "caretaker") {
    Object.assign(errors, validateProfessional(data));

    if (!data.adultConfirmed) {
      errors.adultConfirmed = "Confirm age eligibility.";
    }

    if (!IDENTITY_TYPES.includes(data.identityType)) {
      errors.identityType = "Select an identity document.";
    }

    if (!data.identitySubmitted) {
      errors.identitySubmitted = "Attach a simulated document.";
    }

    if (!SUPPORTING_TYPES.includes(data.supportingDocument)) {
      errors.supportingDocument = "Select a valid supporting document.";
    }

    if (!data.careScopeAccepted) {
      errors.careScopeAccepted = "Accept the non-clinical care conditions.";
    }
  }

  return errors;
}

async function passwordVerifier(password, salt) {
  ensure(
    window.crypto?.subtle,
    "Use localhost or HTTPS for this demonstration."
  );

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits({
    name: "PBKDF2",
    hash: "SHA-256",
    salt,
    iterations: 100000,
  }, key, 256);

  return Array.from(new Uint8Array(bits))
    .map(value => value.toString(16).padStart(2, "0"))
    .join("");
}

function createDocuments(identityType, supportingType) {
  return [identityType, supportingType]
    .filter(Boolean)
    .map(type => ({
      id: id("DOC"),
      type,
      status: "pending",
      simulated: true,
      submittedAt: now(),
    }));
}

const auth = {
  subscribe,
  getSnapshot: () => authSnapshot,

  async login(data) {
    validate(validateLogin(data));

    const email = emailOf(data.email);

    const account = store.users.find(item =>
      emailOf(item.email) === email &&
      item.role === data.role
    );

    const invalid = "Invalid email, password or account role.";

    ensure(account, invalid);

    const saved = credentialsStore.get(email);

    const correct = saved
      ? await passwordVerifier(data.password, saved.salt) === saved.verifier
      : data.password === DEMO_PASSWORD;

    ensure(correct, invalid);
    ensure(account.status === "active", "Your account is suspended.");

    currentUserId = account.id;
    publish();

    return getUser(account.id);
  },

  async register(data) {
    validate(validateRegistration(data));

    const email = emailOf(data.email);
    const exists = () =>
      store.users.some(item => emailOf(item.email) === email);

    ensure(!exists(), "An account with this email already exists.");

    const salt = crypto.getRandomValues(new Uint8Array(16));
    const verifier = await passwordVerifier(data.password, salt);

    ensure(!exists(), "An account with this email already exists.");

    const account = {
      id: id(data.role === "caretaker" ? "CT" : "BK"),
      name: text(data.name),
      email,
      phone: text(data.phone),
      city: text(data.city),
      role: data.role,
      status: "active",
      createdAt: now(),
    };

    if (account.role === "caretaker") {
      store.caretakers.push({
        id: account.id,
        name: account.name,
        city: account.city,
        experienceYears: Number(data.experienceYears),
        dailyCharge: Number(data.dailyCharge),
        shiftHours: Number(data.shiftHours),

        languages: unique(data.languages),
        workingDays: unique(data.workingDays),
        hospitals: [...(HOSPITALS[account.city] || [])],
        services: [...SUPPORT_OPTIONS],

        adultConfirmed: true,
        careScopeAccepted: true,

        blockedDates: [],
        documentHistory: [],
        documents: createDocuments(
          data.identityType, data.supportingDocument
        ),

        verificationStatus: "pending",
        availability: "unavailable",

        rating: null,
        reviewCount: 0,
        completedBookings: 0,
        baselineRating: null,
        baselineReviewCount: 0,
      });
    }

    store.users.push(account);
    credentialsStore.set(email, { salt, verifier });

    currentUserId = account.id;

    audit(account.id, "Account registered", account.id);
    publish();

    return getUser(account.id);
  },

  async logout() {
    currentUserId = null;
    publish();
    return { success: true };
  },
};
/* ========== PATIENT MANAGEMENT ========== */

export function validatePatient(data) {
  const errors = {};

  if (text(data.name).length < 2 || text(data.name).length > 80) {
    errors.name = "Enter a valid fictional patient name.";
  }

  if (!RELATIONSHIPS.includes(data.relationship)) {
    errors.relationship = "Select a relationship.";
  }

  if (!Object.hasOwn(HOSPITALS, data.city)) {
    errors.city = "Select a supported city.";
  }

  if (!HOSPITALS[data.city]?.includes(data.hospital)) {
    errors.hospital = "Select a valid hospital.";
  }

  if (
    text(data.contactName).length < 2 ||
    text(data.contactName).length > 80
  ) {
    errors.contactName = "Enter a fictional contact name.";
  }

  if (!validPhone(data.contactPhone)) {
    errors.contactPhone = "Enter a valid-format test number.";
  }

  if (!data.authorised) {
    errors.authorised = "Confirm authorised representation.";
  }

  return errors;
}

const patients = {
  async save(data) {
    const user = requireRole("booker");
    validate(validatePatient(data));

    const fields = {
      name: text(data.name),
      relationship: data.relationship,
      city: data.city,
      hospital: data.hospital,
      contactName: text(data.contactName),
      contactPhone: text(data.contactPhone),
      updatedAt: now(),
    };

    let patient;

    if (data.id) {
      patient = store.patients.find(item =>
        item.id === data.id && item.bookerId === user.id
      );

      ensure(patient, "Patient profile not found.");

      Object.assign(patient, fields);
    } else {
      patient = {
        id: id("PT"),
        bookerId: user.id,
        ...fields,
        createdAt: now(),
      };

      store.patients.push(patient);
    }

    audit(
      user.id,
      data.id ? "Patient updated" : "Patient created",
      patient.id
    );

    publish();

    return clone(patient);
  },

  async remove(patientId) {
    const user = requireRole("booker");

    ensure(
      store.patients.some(item =>
        item.id === patientId && item.bookerId === user.id
      ),
      "Patient profile not found."
    );

    ensure(
      !store.bookings.some(item => item.patientId === patientId),
      "Profiles with booking history cannot be deleted."
    );

    store.patients = store.patients.filter(
      item => item.id !== patientId
    );

    audit(user.id, "Patient removed", patientId);
    publish();

    return { success: true };
  },
};

/* ========== BOOKING HELPERS ========== */

function findBooking(bookingId) {
  const booking = store.bookings.find(
    item => item.id === bookingId
  );

  ensure(booking, "Booking record not found.");

  return booking;
}

function ownBooking(bookingId, role) {
  const user = requireRole(role);
  const booking = findBooking(bookingId);

  ensure(
    role === "booker"
      ? booking.bookerId === user.id
      : booking.caretakerId === user.id,
    "You cannot access this booking."
  );

  return booking;
}

function changeStatus(booking, status, note) {
  booking.status = status;
  booking.updatedAt = now();

  booking.timeline.push({
    status,
    note,
    time: now(),
  });
}

function transaction(booking, type) {
  const record = {
    id: id("TX"),
    bookingId: booking.id,
    bookerId: booking.bookerId,
    caretakerId: booking.caretakerId,
    amount: booking.totalAmount,
    type,
    currency: "INR",
    method: "simulation",
    status: "success",
    createdAt: now(),
  };

  store.transactions.unshift(record);

  return record;
}

function refundIfPaid(booking) {
  if (booking.paymentStatus === "paid") {
    transaction(booking, "refund");
    booking.paymentStatus = "refunded";
  }
}

function finishBooking(booking, note) {
  booking.completedAt = now();

  changeStatus(booking, "completed", note);

  const profile = getProfile(booking.caretakerId);

  profile.completedBookings =
    (profile.completedBookings || 0) + 1;
}

/* ========== BOOKER BOOKING SERVICE ========== */

const bookings = {
  async create(data) {
    const user = requireRole("booker");

    const patient = store.patients.find(item =>
      item.id === data.patientId &&
      item.bookerId === user.id
    );

    ensure(patient, "Select a valid patient.");

    const person = directory().find(
      item => item.id === data.caretakerId
    );

    const error = availabilityError(
      person, data.startDate, data.endDate
    );

    ensure(!error, error);

    ensure(
      patient.city === person.city &&
      person.hospitals.includes(patient.hospital),
      "This caretaker does not serve the selected hospital."
    );

    ensure(
      SUPPORT_OPTIONS.includes(data.support),
      "Select a valid support service."
    );

    ensure(
      data.permissionConfirmed === true,
      "Confirm hospital permission and non-clinical support."
    );

    const days = getServiceDays(data.startDate, data.endDate);

    const overlap = store.bookings.some(item =>
      item.patientId === patient.id &&
      RESERVED.includes(item.status) &&
      days.some(day =>
        day >= item.startDate && day <= item.endDate
      )
    );

    ensure(!overlap, "Patient already has an overlapping booking.");

    const booking = {
      id: id("CB"),
      bookerId: user.id,
      caretakerId: person.id,
      caretakerName: person.name,

      patientId: patient.id,
      patient: patientSnapshot(patient),

      hospital: patient.hospital,
      city: patient.city,

      startDate: data.startDate,
      endDate: data.endDate,
      serviceDays: days.length,

      shiftHours: person.shiftHours,
      dailyCharge: person.dailyCharge,
      totalAmount: person.dailyCharge * days.length,
      currency: "INR",

      support: data.support,
      status: "pending",
      paymentStatus: "unpaid",

      checkIns: [],
      careUpdates: [],
      completedAt: null,

      createdAt: now(),
      updatedAt: now(),

      timeline: [{
        status: "pending",
        note: "Booking request submitted.",
        time: now(),
      }],
    };

    store.bookings.unshift(booking);

    audit(user.id, "Booking requested", booking.id);
    publish();

    return clone(booking);
  },

  async cancel(bookingId) {
    const booking = ownBooking(bookingId, "booker");

    ensure(
      CANCELLABLE.includes(booking.status) &&
      booking.startDate >= todayISO(),
      "This booking requires admin assistance to cancel."
    );

    refundIfPaid(booking);

    changeStatus(
      booking, "cancelled", "Cancelled by the booker."
    );

    audit(currentUserId, "Booking cancelled", booking.id);
    publish();

    return clone(booking);
  },

  async pay(bookingId) {
    const booking = ownBooking(bookingId, "booker");

    ensure(
      booking.status === "accepted" &&
      booking.paymentStatus === "unpaid" &&
      booking.startDate >= todayISO(),
      "This booking is not eligible for payment."
    );

    ensure(
      directory().some(item => item.id === booking.caretakerId),
      "The selected caretaker is no longer eligible."
    );

    const record = transaction(booking, "payment");

    booking.paymentStatus = "paid";

    changeStatus(
      booking, "confirmed", "Simulated payment recorded."
    );

    audit(currentUserId, "Demo payment recorded", booking.id);
    publish();

    return clone(record);
  },
};

/* ========== REVIEWS ========== */

function recalculateRating(caretakerId) {
  const person = getProfile(caretakerId);

  const published = store.reviews.filter(item =>
    item.caretakerId === caretakerId &&
    item.status === "published"
  );

  const baselineCount = person.baselineReviewCount || 0;

  const total =
    (person.baselineRating || 0) * baselineCount +
    published.reduce((sum, item) => sum + item.rating, 0);

  person.reviewCount = baselineCount + published.length;

  person.rating = person.reviewCount
    ? Number((total / person.reviewCount).toFixed(1))
    : null;
}

const reviews = {
  async create(data) {
    const booking = ownBooking(data.bookingId, "booker");

    ensure(
      booking.status === "completed",
      "Only completed bookings can be reviewed."
    );

    ensure(
      !store.reviews.some(item => item.bookingId === booking.id),
      "This booking has already been reviewed."
    );

    const rating = Number(data.rating);
    const comment = requiredNote(data.comment, 5, 500);

    ensure(
      Number.isInteger(rating) && rating >= 1 && rating <= 5,
      "Select a rating from 1 to 5."
    );

    const review = {
      id: id("REV"),
      bookingId: booking.id,
      bookerId: booking.bookerId,
      caretakerId: booking.caretakerId,
      caretakerName: booking.caretakerName,
      rating,
      comment,
      status: "published",
      createdAt: now(),
    };

    store.reviews.unshift(review);

    recalculateRating(booking.caretakerId);
    audit(currentUserId, "Review submitted", review.id);
    publish();

    return clone(review);
  },
};

/* ========== CARETAKER SERVICE ========== */

const caretaker = {
  subscribe,
  getSnapshot: () => caretakerSnapshot,

  async updateProfile(data) {
    const person = requireCaretaker();

    validate(validateProfile(data));

    const reservations = store.bookings.filter(item =>
      item.caretakerId === person.id &&
      RESERVED.includes(item.status)
    );

    for (const booking of reservations) {
      ensure(
        data.city === booking.city &&
        data.hospitals.includes(booking.hospital) &&
        Number(data.shiftHours) === booking.shiftHours,
        "These changes conflict with an existing reservation."
      );

      ensure(
        getServiceDays(booking.startDate, booking.endDate)
          .every(day => data.workingDays.includes(dayType(day))),
        "Working days conflict with an existing reservation."
      );
    }

    Object.assign(person, {
      city: data.city,
      experienceYears: Number(data.experienceYears),
      dailyCharge: Number(data.dailyCharge),
      shiftHours: Number(data.shiftHours),

      languages: unique(data.languages),
      workingDays: unique(data.workingDays),
      hospitals: unique(data.hospitals),
      updatedAt: now(),
    });

    store.users.find(
      item => item.id === person.id
    ).city = person.city;

    audit(person.id, "Professional profile updated", person.id);
    publish();

    return getUser(person.id);
  },

  async submitDocuments(data) {
    const person = requireCaretaker();

    ensure(
      person.verificationStatus !== "verified",
      "An approved profile does not require resubmission."
    );

    validate(validateProfile(person));

    ensure(
      data.adultConfirmed && data.careScopeAccepted,
      "Confirm age eligibility and care conditions."
    );

    ensure(
      IDENTITY_TYPES.includes(data.identityType) &&
      data.identitySubmitted,
      "Attach a simulated identity document."
    );

    ensure(
      SUPPORTING_TYPES.includes(data.supportingDocument),
      "Select a valid supporting document."
    );

    if (person.documents?.length) {
      person.documentHistory ||= [];

      person.documentHistory.push({
        archivedAt: now(),
        documents: clone(person.documents),
        verificationStatus: person.verificationStatus,
        verificationNote: person.verificationNote || "",
      });
    }

    person.documents = createDocuments(
      data.identityType,
      data.supportingDocument
    );

    person.adultConfirmed = true;
    person.careScopeAccepted = true;
    person.verificationStatus = "pending";
    person.availability = "unavailable";
    person.verificationNote = "";

    audit(person.id, "Documents submitted", person.id);
    publish();

    return getUser(person.id);
  },

  async setAvailability(value) {
    const person = requireCaretaker();

    ensure(
      ["available", "unavailable"].includes(value),
      "Invalid availability status."
    );

    if (value === "available") {
      requireCaretaker(true);
      validate(validateProfile(person));

      ensure(
        person.adultConfirmed && person.careScopeAccepted,
        "Complete eligibility requirements first."
      );
    }

    person.availability = value;

    audit(
      person.id,
      `Availability changed to ${value}`,
      person.id
    );

    publish();

    return getUser(person.id);
  },

  async toggleBlockedDate(date) {
    const person = requireCaretaker();

    ensure(
      validDate(date) && date >= todayISO(),
      "Select a current or future date."
    );

    ensure(
      !reservedDates(person.id).includes(date),
      "Reserved dates cannot be blocked."
    );

    const blocked = person.blockedDates || [];

    if (blocked.includes(date)) {
      person.blockedDates = blocked.filter(item => item !== date);
    } else {
      ensure(
        person.workingDays.includes(dayType(date)),
        "This date is outside your working schedule."
      );

      person.blockedDates = [...blocked, date].sort();
    }

    audit(person.id, "Availability calendar updated", person.id, date);
    publish();

    return clone(person.blockedDates);
  },

  async acceptBooking(bookingId) {
    const person = requireCaretaker(true);
    const booking = ownBooking(bookingId, "caretaker");

    ensure(
      booking.status === "pending",
      "Only pending requests can be accepted."
    );

    const candidate = {
      ...publicProfile(person, booking.id),
      availability: "available",
    };

    const error = availabilityError(
      candidate, booking.startDate, booking.endDate
    );

    ensure(!error, error);

    ensure(
      person.city === booking.city &&
      person.hospitals.includes(booking.hospital) &&
      person.shiftHours === booking.shiftHours,
      "Profile settings do not match the booking."
    );

    changeStatus(
      booking, "accepted",
      "Caretaker accepted. Awaiting simulated payment."
    );

    audit(person.id, "Booking accepted", booking.id);
    publish();

    return { success: true };
  },

  async declineBooking(bookingId, reason) {
    const person = requireCaretaker();
    const booking = ownBooking(bookingId, "caretaker");

    ensure(
      booking.status === "pending",
      "Only pending requests can be declined."
    );

    const note = requiredNote(reason, 3, 200);

    changeStatus(booking, "declined", `Caretaker declined: ${note}`);

    audit(person.id, "Booking declined", booking.id, note);
    publish();

    return { success: true };
  },

  async checkIn(bookingId) {
    const person = requireCaretaker(true);
    const booking = ownBooking(bookingId, "caretaker");
    const today = todayISO();

    ensure(
      ["confirmed", "active"].includes(booking.status) &&
      booking.paymentStatus === "paid",
      "Check-in requires a paid, confirmed assignment."
    );

    ensure(
      today >= booking.startDate && today <= booking.endDate,
      "Check-in is only allowed on a scheduled service day."
    );

    ensure(
      !booking.checkIns.some(item => item.date === today),
      "Today's check-in has already been recorded."
    );

    booking.checkIns.push({ date: today, time: now() });

    changeStatus(
      booking, "active", `Daily check-in recorded for ${today}.`
    );

    audit(person.id, "Daily check-in recorded", booking.id);
    publish();

    return { success: true };
  },

  async addCareUpdate(bookingId, data) {
    const person = requireCaretaker(true);
    const booking = ownBooking(bookingId, "caretaker");
    const today = todayISO();

    ensure(
      booking.status === "active" &&
      booking.paymentStatus === "paid" &&
      today >= booking.startDate &&
      today <= booking.endDate,
      "Care updates require an active scheduled assignment."
    );

    ensure(
      booking.checkIns.some(item => item.date === today),
      "Record today's check-in first."
    );

    ensure(
      CARE_UPDATE_TYPES.includes(data.title),
      "Select a valid activity type."
    );

    const message = requiredNote(data.message, 5, 300);

    booking.careUpdates.unshift({
      id: id("UPDATE"),
      title: data.title,
      message,
      date: today,
      createdAt: now(),
    });

    booking.updatedAt = now();

    audit(person.id, "Care update submitted", booking.id);
    publish();

    return { success: true };
  },

  async completeBooking(bookingId) {
    const person = requireCaretaker(true);
    const booking = ownBooking(bookingId, "caretaker");

    ensure(
      booking.status === "active" &&
      booking.paymentStatus === "paid",
      "Only active paid assignments can be completed."
    );

    ensure(
      todayISO() >= booking.endDate,
      "The final service date has not been reached."
    );

    const days = getServiceDays(booking.startDate, booking.endDate);

    ensure(
      days.length &&
      days.every(day =>
        booking.checkIns.some(item => item.date === day)
      ),
      "Missing check-ins require admin review."
    );

    finishBooking(booking, "Caretaker completed the assignment.");

    audit(person.id, "Assignment completed", booking.id);
    publish();

    return { success: true };
  },
};
/* ========== SUPPORT AND DISPUTE MANAGEMENT ========== */

const support = {
  subscribe,
  getSnapshot: () => supportSnapshot,

  async create(data) {
    const user = getUser(currentUserId);

    ensure(
      user?.status === "active" &&
      ["booker", "caretaker"].includes(user.role),
      "Sign in to submit a support request."
    );

    ensure(
      SUPPORT_CATEGORIES.includes(data.category),
      "Select a valid support category."
    );

    const subject = requiredNote(data.subject, 5, 100);
    const message = requiredNote(data.message, 10, 1000);

    let bookingId = null;

    if (data.bookingId) {
      bookingId = ownBooking(data.bookingId, user.role).id;
    }

    const ticket = {
      id: id("TKT"),
      ownerId: user.id,
      ownerName: user.name,
      ownerRole: user.role,
      bookingId,

      category: data.category,
      subject,
      message,

      status: "open",
      response: "",

      history: [{
        status: "open",
        note: "Support request submitted.",
        time: now(),
      }],

      createdAt: now(),
      updatedAt: now(),
    };

    store.tickets.unshift(ticket);

    audit(user.id, "Support request submitted", ticket.id);
    publish();

    return clone(ticket);
  },
};

/* ========== ADMIN SERVICE ========== */

const admin = {
  subscribe,
  getSnapshot: () => adminSnapshot,

  /* Approve or reject caretaker verification */

  async verifyCaretaker(caretakerId, decision, reason) {
    const actor = requireRole("admin");
    const person = getProfile(caretakerId);

    ensure(
      ["verified", "rejected"].includes(decision),
      "Invalid verification decision."
    );

    ensure(
      person.verificationStatus === "pending",
      "Only pending profiles can be reviewed."
    );

    ensure(
      getUser(caretakerId)?.status === "active",
      "Activate the account before reviewing verification."
    );

    const note = requiredNote(reason, 5, 300);

    if (decision === "verified") {
      validate(validateProfile(person));

      ensure(
        person.adultConfirmed && person.careScopeAccepted,
        "Caretaker eligibility is incomplete."
      );

      ensure(
        person.documents?.some(item =>
          IDENTITY_TYPES.includes(item.type) && item.simulated
        ),
        "A simulated identity document is required."
      );
    }

    person.verificationStatus = decision;
    person.verificationNote = note;
    person.verifiedAt = decision === "verified" ? now() : null;
    person.availability = "unavailable";

    person.documents = (person.documents || []).map(item => ({
      ...item,
      status: decision === "verified" ? "approved" : "rejected",
      reviewedAt: now(),
      reviewedBy: actor.id,
    }));

    audit(
      actor.id,
      `Caretaker ${decision}`,
      caretakerId,
      note
    );

    publish();

    return getUser(caretakerId);
  },

  /* Account activation and suspension */

  async setUserStatus(userId, status, reason) {
    const actor = requireRole("admin");

    ensure(
      ["active", "suspended"].includes(status),
      "Invalid account status."
    );

    const user = store.users.find(item => item.id === userId);

    ensure(user && user.role !== "admin", "Account cannot be modified.");
    ensure(user.status !== status, "Account already has this status.");

    const note = requiredNote(reason, 5, 300);

    if (status === "suspended") {
      const hasReservations = store.bookings.some(item =>
        RESERVED.includes(item.status) &&
        (item.bookerId === userId || item.caretakerId === userId)
      );

      ensure(
        !hasReservations,
        "Resolve all open bookings before suspending this account."
      );
    }

    user.status = status;
    user.statusNote = note;

    if (user.role === "caretaker" && status === "suspended") {
      getProfile(userId).availability = "unavailable";
    }

    audit(actor.id, `Account ${status}`, userId, note);
    publish();

    return { success: true };
  },

  /* Resolve booking exceptions */

  async resolveBooking(bookingId, decision, reason) {
    const actor = requireRole("admin");
    const booking = findBooking(bookingId);
    const note = requiredNote(reason, 10, 500);

    if (decision === "cancel") {
      ensure(
        RESERVED.includes(booking.status),
        "This booking is already closed."
      );

      refundIfPaid(booking);

      changeStatus(
        booking,
        "cancelled",
        `Admin cancellation: ${note}`
      );
    } else if (decision === "complete") {
      ensure(
        booking.status === "active" &&
        booking.paymentStatus === "paid" &&
        todayISO() >= booking.endDate,
        "Exception completion requires an active paid booking whose final date has been reached."
      );

      // Admin exception: preserves existing check-in records.
      // Does not create fictional attendance entries.

      finishBooking(
        booking,
        `Admin exception completion: ${note}`
      );
    } else {
      throw new Error("Invalid booking resolution.");
    }

    audit(
      actor.id,
      `Admin booking resolution: ${decision}`,
      booking.id,
      note
    );

    publish();

    return clone(booking);
  },

  /* Record caretaker payout */

  async recordPayout(bookingId, reason) {
    const actor = requireRole("admin");
    const booking = findBooking(bookingId);
    const note = requiredNote(reason, 5, 300);

    ensure(
      booking.status === "completed" &&
      booking.paymentStatus === "paid",
      "Payout requires a completed paid assignment."
    );

    ensure(
      !store.payouts.some(item =>
        item.bookingId === booking.id && item.status === "paid"
      ),
      "Payout has already been recorded."
    );

    ensure(
      !store.tickets.some(item =>
        item.bookingId === booking.id &&
        item.status !== "resolved" &&
        ["Booking dispute", "Payment issue"].includes(item.category)
      ),
      "Resolve outstanding booking or payment disputes first."
    );

    const payout = {
      id: id("PAY"),
      bookingId: booking.id,
      caretakerId: booking.caretakerId,
      caretakerName: booking.caretakerName,

      amount: booking.totalAmount,
      currency: "INR",
      status: "paid",
      method: "simulation",

      note,
      recordedBy: actor.id,
      createdAt: now(),
    };

    store.payouts.unshift(payout);

    audit(actor.id, "Simulated payout recorded", payout.id, note);
    publish();

    return clone(payout);
  },

  /* Hide or restore inappropriate reviews */

  async moderateReview(reviewId, status, reason) {
    const actor = requireRole("admin");

    const review = store.reviews.find(
      item => item.id === reviewId
    );

    ensure(review, "Review not found.");
    ensure(
      ["published", "hidden"].includes(status),
      "Invalid moderation status."
    );
    ensure(review.status !== status, "Review already has this status.");

    const note = requiredNote(reason, 5, 300);

    review.status = status;
    review.moderationNote = note;
    review.moderatedAt = now();
    review.moderatedBy = actor.id;

    recalculateRating(review.caretakerId);

    audit(actor.id, `Review ${status}`, reviewId, note);
    publish();

    return { success: true };
  },

  /* Respond to and resolve complaints */

  async updateTicket(ticketId, status, response) {
    const actor = requireRole("admin");

    const ticket = store.tickets.find(
      item => item.id === ticketId
    );

    ensure(ticket, "Support ticket not found.");

    ensure(
      ["in_progress", "resolved"].includes(status),
      "Invalid support ticket status."
    );

    ensure(
      ticket.status !== "resolved",
      "This support request has already been resolved."
    );

    const note = requiredNote(response, 5, 1000);

    ticket.status = status;
    ticket.response = note;
    ticket.updatedAt = now();

    ticket.history.push({
      status,
      note,
      time: now(),
      actorId: actor.id,
    });

    audit(actor.id, `Ticket ${status}`, ticket.id, note);
    publish();

    return clone(ticket);
  },
};

/* ========== PUBLIC API INTERFACE ========== */

const api = {
  auth,

  public: {
    subscribe,
    getSnapshot: () => publicSnapshot,
  },

  booker: {
    subscribe,
    getSnapshot: () => bookerSnapshot,
    patients,
    bookings,
    reviews,
  },

  caretaker,
  admin,
  support,
};

// Initialise the public caretaker directory.

publish();

export default api;