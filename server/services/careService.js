import { randomUUID } from "node:crypto";

import { models, Session } from "../models/models.js";
import { writeTransaction, readTransaction } from "../config/db.js";

import {
  ensure,
  hashPassword,
  verifyPassword,
  createSession,
  revokeSession,
} from "../middleware/auth.js";

/* CONSTANTS */

export const HOSPITALS = Object.fromEntries(
  ["Coimbatore", "Chennai", "Bengaluru"].map(city => [
    city,
    [`Demo Hospital A - ${city}`, `Demo Hospital B - ${city}`],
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

export const SUPPORT_CATEGORIES = [
  "Booking dispute",
  "Payment issue",
  "Review report",
  "Account / verification",
  "Other",
];

const RESERVED = ["pending", "accepted", "confirmed", "active"];

const RELATIONSHIPS = [
  "Parent", "Spouse", "Sibling",
  "Relative", "Other authorised person",
];

/* GENERAL UTILITIES */

export const now = () => new Date().toISOString();
export const id = prefix => `${prefix}-${randomUUID()}`;

const text = value => typeof value === "string" ? value.trim() : "";
const emailOf = value => text(value).toLowerCase();
const unique = values => [...new Set(values)];

export const validEmail = value =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;

const validPhone = value =>
  /^[6-9]\d{9}$/.test(text(value));

export const validPassword = value =>
  typeof value === "string" &&
  value.length >= 8 &&
  value.length <= 128 &&
  /[A-Z]/.test(value) &&
  /[a-z]/.test(value) &&
  /\d/.test(value) &&
  /[^A-Za-z0-9\s]/.test(value);

function requiredText(value, min, max, label) {
  const result = text(value);

  ensure(
    result.length >= min && result.length <= max,
    `${label} must contain ${min}–${max} characters.`
  );

  return result;
}

function selection(values, allowed, message) {
  ensure(
    Array.isArray(values) &&
    values.length > 0 &&
    values.length <= allowed.length &&
    values.every(value => allowed.includes(value)),
    message
  );

  return unique(values);
}

function integer(value, min, max, label) {
  const number = Number(value);

  ensure(
    (typeof value === "string" || typeof value === "number") &&
    String(value).trim() !== "" &&
    Number.isInteger(number) &&
    number >= min && number <= max,
    `Enter a valid ${label}.`
  );

  return number;
}

/* DATE UTILITIES — India time zone */

export function todayISO() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map(part => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function validDate(value) {
  if (typeof value !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}

export function addDays(value, amount) {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function dayType(value) {
  const day = new Date(`${value}T00:00:00Z`).getUTCDay();
  return day === 0 || day === 6 ? "Weekends" : "Weekdays";
}

export function getServiceDays(start, end) {
  if (!validDate(start) || !validDate(end) || end < start) {
    return [];
  }

  const days = [];

  for (let date = start; date <= end; date = addDays(date, 1)) {
    days.push(date);

    if (days.length > 30) return [];
  }

  return days;
}

/* DATABASE HELPERS */

export async function listRecords(name, filter = {}, session = null) {
  return models[name]
    .find(filter)
    .select("-_id -passwordHash")
    .sort({ createdAt: -1 })
    .session(session)
    .lean();
}

export async function findRecord(name, recordId, session = null) {
  if (typeof recordId !== "string" || !recordId) return null;

  return models[name]
    .findOne({ id: recordId })
    .select("-_id -passwordHash")
    .session(session)
    .lean();
}

export async function insertRecord(name, data, session) {
  await models[name].create([data], { session });

  const { passwordHash, ...safe } = data;

  return safe;
}

async function updateRecord(name, recordId, fields, session) {
  const result = await models[name].updateOne(
    { id: recordId },
    { $set: fields },
    {
      session,
      runValidators: true,
    }
  );

  ensure(result.matchedCount === 1, "Record not found.", 404);

  return findRecord(name, recordId, session);
}

async function removeRecord(name, recordId, session) {
  await models[name].deleteOne({ id: recordId }, { session });
}

async function getUser(userId, session) {
  const account = await findRecord("users", userId, session);

  if (!account) return null;

  if (account.role !== "caretaker") return account;

  const profile = await findRecord("caretakers", userId, session);

  return {
    ...account,
    ...profile,
    id: account.id,
    role: account.role,
    email: account.email,
    status: account.status,
  };
}

async function requireUser(userId, role, session) {
  const user = await getUser(userId, session);

  ensure(user?.status === "active", "Please sign in.", 401);

  if (role) {
    ensure(user.role === role, "Access denied.", 403);
  }

  return user;
}

async function getCaretaker(caretakerId, session) {
  const profile = await findRecord("caretakers", caretakerId, session);

  ensure(profile, "Caretaker not found.", 404);

  return profile;
}

async function verifiedCaretaker(user, session) {
  ensure(user.role === "caretaker", "Access denied.", 403);

  const profile = await getCaretaker(user.id, session);

  ensure(
    profile.verificationStatus === "verified",
    "Caretaker verification is required.",
    403
  );

  return profile;
}

export async function audit(user, action, recordId, session, note = "") {
  return insertRecord("activity", {
    id: id("ACT"),
    actorId: user.id,
    actorName: user.name,
    action,
    recordId,
    note,
    createdAt: now(),
  }, session);
}

/* PROFESSIONAL VALIDATION */

function professionalFields(data) {
  const shiftHours = integer(data.shiftHours, 4, 12, "shift");

  ensure([4, 8, 12].includes(shiftHours), "Select a valid shift.");

  return {
    experienceYears: integer(data.experienceYears, 0, 60, "experience"),
    dailyCharge: integer(data.dailyCharge, 1, 100000, "daily charge"),
    shiftHours,

    languages: selection(
      data.languages, LANGUAGES, "Select valid languages."
    ),

    workingDays: selection(
      data.workingDays, WORKING_DAYS, "Select valid working days."
    ),
  };
}

function completeProfile(data) {
  ensure(
    Object.hasOwn(HOSPITALS, data.city),
    "Select a supported city."
  );

  return {
    ...professionalFields(data),
    city: data.city,
    hospitals: selection(
      data.hospitals,
      HOSPITALS[data.city],
      "Select supported hospitals."
    ),
  };
}

function documentsFrom(data) {
  ensure(
    data.adultConfirmed === true &&
    data.careScopeAccepted === true,
    "Confirm age and non-clinical care eligibility."
  );

  ensure(
    IDENTITY_TYPES.includes(data.identityType) &&
    data.identitySubmitted === true,
    "Attach a simulated identity document."
  );

  const supporting = data.supportingDocument || "";

  ensure(
    SUPPORTING_TYPES.includes(supporting),
    "Invalid supporting document."
  );

  return [data.identityType, supporting]
    .filter(Boolean)
    .map(type => ({
      id: id("DOC"),
      type,
      status: "pending",
      simulated: true,
      submittedAt: now(),
    }));
}

/* AVAILABILITY */

async function reservedDates(caretakerId, session, excludeId = null) {
  const bookings = await listRecords("bookings", {
    caretakerId,
    status: { $in: RESERVED },
  }, session);

  return unique(
    bookings
      .filter(item => item.id !== excludeId)
      .flatMap(item => getServiceDays(item.startDate, item.endDate))
  ).sort();
}

function publicFields(person, reserved = []) {
  return {
    id: person.id,
    name: person.name,
    city: person.city,
    experienceYears: person.experienceYears,
    dailyCharge: person.dailyCharge,
    shiftHours: person.shiftHours,
    rating: person.rating,
    reviewCount: person.reviewCount,
    completedBookings: person.completedBookings,
    verificationStatus: person.verificationStatus,
    availability: person.availability,
    languages: person.languages || [],
    workingDays: person.workingDays || [],
    services: person.services || [],
    hospitals: person.hospitals || [],
    blockedDates: person.blockedDates || [],
    reservedDates: reserved,
  };
}

async function publicDirectory(session) {
  const people = await listRecords("caretakers", {
    verificationStatus: "verified",
  }, session);

  const accounts = await listRecords("users", {
    role: "caretaker",
    status: "active",
  }, session);

  const openBookings = await listRecords("bookings", {
    status: { $in: RESERVED },
  }, session);

  const activeIds = new Set(accounts.map(item => item.id));

  return people
    .filter(person => activeIds.has(person.id))
    .map(person => publicFields(
      person,
      unique(
        openBookings
          .filter(item => item.caretakerId === person.id)
          .flatMap(item => getServiceDays(item.startDate, item.endDate))
      ).sort()
    ));
}

async function verifyAvailability(
  person, startDate, endDate, session, excludeId = null
) {
  ensure(
    person.verificationStatus === "verified",
    "Caretaker verification is required."
  );

  completeProfile(person);

  const days = getServiceDays(startDate, endDate);

  ensure(
    days.length && startDate >= todayISO(),
    "Select a valid future date range of 1 to 30 days."
  );

  const reserved = await reservedDates(person.id, session, excludeId);

  for (const date of days) {
    ensure(
      person.workingDays.includes(dayType(date)),
      `Caretaker does not work on ${date}.`,
      409
    );

    ensure(
      !person.blockedDates.includes(date) && !reserved.includes(date),
      `Caretaker is already reserved or unavailable on ${date}.`,
      409
    );
  }

  return days;
}
/* DASHBOARD DATA SNAPSHOTS */

async function buildSnapshot(userId, session) {
  let user = await getUser(userId, session);

  if (user?.status !== "active") user = null;

  const directory = await publicDirectory(session);

  const state = {
    auth: user,
    public: directory,
    booker: {
      caretakers: [],
      patients: [],
      bookings: [],
      transactions: [],
      reviews: [],
      publicReviews: [],
    },
    caretaker: {
      profile: null,
      bookings: [],
      transactions: [],
      reviews: [],
      payouts: [],
      reservedDates: [],
    },
    admin: {
      users: [],
      caretakers: [],
      patients: [],
      bookings: [],
      transactions: [],
      reviews: [],
      payouts: [],
      tickets: [],
      activity: [],
    },
    support: { tickets: [], bookings: [] },
  };

  if (!user) return state;

  if (user.role === "booker") {
    const own = { bookerId: user.id };

    state.booker = {
      caretakers: directory,
      patients: await listRecords("patients", own, session),
      bookings: await listRecords("bookings", own, session),
      transactions: await listRecords("transactions", own, session),
      reviews: await listRecords("reviews", own, session),

      publicReviews: (
        await listRecords("reviews", { status: "published" }, session)
      )
        .filter(item =>
          directory.some(person => person.id === item.caretakerId)
        )
        .map(({ id, caretakerId, rating, comment, createdAt }) => ({
          id, caretakerId, rating, comment, createdAt,
        })),
    };
  }

  if (user.role === "caretaker") {
    const own = { caretakerId: user.id };

    const bookings = await listRecords("bookings", own, session);

    state.caretaker = {
      profile: user,

      bookings: bookings.map(item => ({
        ...item,
        patient: {
          ...item.patient,

          contactName: ["confirmed", "active"].includes(item.status)
            ? item.patient.contactName : null,

          contactPhone: ["confirmed", "active"].includes(item.status)
            ? item.patient.contactPhone : null,
        },
      })),

      transactions: await listRecords("transactions", own, session),

      reviews: (
        await listRecords("reviews", {
          ...own,
          status: "published",
        }, session)
      ).map(({ bookerId, ...review }) => review),

      payouts: await listRecords("payouts", own, session),

      reservedDates: await reservedDates(user.id, session),
    };
  }

  if (user.role === "admin") {
    for (const name of Object.keys(state.admin)) {
      state.admin[name] = await listRecords(name, {}, session);
    }

    const people = state.admin.caretakers;
    const accounts = state.admin.users;

    state.admin.caretakers = people.map(person => ({
      ...person,
      ...accounts.find(account => account.id === person.id),
      reservedDates: unique(
        state.admin.bookings
          .filter(item =>
            item.caretakerId === person.id &&
            RESERVED.includes(item.status)
          )
          .flatMap(item => getServiceDays(item.startDate, item.endDate))
      ),
    }));
  }

  if (["booker", "caretaker"].includes(user.role)) {
    state.support = {
      tickets: await listRecords(
        "tickets", { ownerId: user.id }, session
      ),

      bookings: (
        user.role === "booker"
          ? state.booker.bookings
          : state.caretaker.bookings
      ).map(({ id, hospital, status, startDate }) => ({
        id, hospital, status, startDate,
      })),
    };
  }

  return state;
}

export function bootstrap(userId) {
  return readTransaction(
    session => buildSnapshot(userId, session)
  );
}

/* AUTHENTICATION */

export async function login(data, oldToken) {
  ensure(
    ["admin", "booker", "caretaker"].includes(data.role),
    "Select a valid role."
  );

  const email = emailOf(data.email);

  ensure(
    validEmail(email) &&
    typeof data.password === "string" &&
    data.password.length <= 128,
    "Invalid login credentials.",
    401
  );

  const account = await models.users
    .findOne({ email, role: data.role })
    .select("+passwordHash")
    .lean();

  ensure(
    account && await verifyPassword(data.password, account.passwordHash),
    "Invalid email, password or account role.",
    401
  );

  return writeTransaction(async session => {
    const current = await requireUser(account.id, null, session);

    await revokeSession(oldToken, session);

    const sessionData = await createSession(current.id, session);

    return {
      result: current,
      state: await buildSnapshot(current.id, session),
      sessionData,
    };
  });
}

export async function register(data, oldToken) {
  ensure(
    ["booker", "caretaker"].includes(data.role),
    "Select Booker or Caretaker."
  );

  const name = requiredText(data.name, 2, 80, "Name");
  const email = emailOf(data.email);

  ensure(validEmail(email), "Enter a valid email address.");
  ensure(validPhone(data.phone), "Enter a valid-format mobile number.");

  ensure(
    Object.hasOwn(HOSPITALS, data.city),
    "Select Coimbatore, Chennai or Bengaluru."
  );

  ensure(
    validPassword(data.password),
    "Use 8 or more characters, uppercase, lowercase, number and special character."
  );

  ensure(data.password === data.confirmPassword, "Passwords do not match.");
  ensure(data.consent === true, "Accept the usage conditions.");

  const professional = data.role === "caretaker"
    ? professionalFields(data)
    : null;

  const documents = data.role === "caretaker"
    ? documentsFrom(data)
    : [];

  const passwordHash = await hashPassword(data.password);

  return writeTransaction(async session => {
    const existing = await models.users.exists({ email }).session(session);

    ensure(!existing, "An account with this email already exists.", 409);

    const account = await insertRecord("users", {
      id: id(data.role === "caretaker" ? "CT" : "BK"),
      name,
      email,
      passwordHash,
      phone: text(data.phone),
      city: data.city,
      role: data.role,
      status: "active",
      createdAt: now(),
    }, session);

    if (account.role === "caretaker") {
      await insertRecord("caretakers", {
        id: account.id,
        name: account.name,
        city: account.city,
        ...professional,

        hospitals: [...HOSPITALS[account.city]],
        services: [...SUPPORT_OPTIONS],

        blockedDates: [],
        adultConfirmed: true,
        careScopeAccepted: true,

        documents,
        documentHistory: [],

        verificationStatus: "pending",
        availability: "unavailable",

        rating: null,
        reviewCount: 0,
        completedBookings: 0,
        baselineRating: null,
        baselineReviewCount: 0,

        createdAt: now(),
        updatedAt: now(),
      }, session);
    }

    await audit(account, "Account registered", account.id, session);
    await revokeSession(oldToken, session);

    const sessionData = await createSession(account.id, session);

    return {
      result: await getUser(account.id, session),
      state: await buildSnapshot(account.id, session),
      sessionData,
    };
  });
}

export async function logout(token) {
  return writeTransaction(async session => {
    await revokeSession(token, session);

    return {
      result: { success: true },
      state: await buildSnapshot(null, session),
    };
  });
}

/* PATIENT PROFILES */

function patientFields(data) {
  const name = requiredText(data.name, 2, 80, "Patient name");
  const contactName = requiredText(data.contactName, 2, 80, "Contact name");

  ensure(RELATIONSHIPS.includes(data.relationship), "Invalid relationship.");

  ensure(
    Object.hasOwn(HOSPITALS, data.city) &&
    HOSPITALS[data.city].includes(data.hospital),
    "Select a valid hospital."
  );

  ensure(validPhone(data.contactPhone), "Invalid test contact number.");
  ensure(data.authorised === true, "Confirm patient authorisation.");

  return {
    name,
    contactName,
    contactPhone: text(data.contactPhone),
    relationship: data.relationship,
    city: data.city,
    hospital: data.hospital,
    updatedAt: now(),
  };
}

async function savePatient(user, data, session) {
  const fields = patientFields(data);

  let patient;

  if (data.id) {
    const existing = await findRecord("patients", data.id, session);

    ensure(
      existing?.bookerId === user.id,
      "Patient profile not found.",
      404
    );

    patient = await updateRecord("patients", existing.id, fields, session);
  } else {
    patient = await insertRecord("patients", {
      id: id("PT"),
      bookerId: user.id,
      ...fields,
      createdAt: now(),
    }, session);
  }

  await audit(
    user,
    data.id ? "Patient updated" : "Patient created",
    patient.id,
    session
  );

  return patient;
}

async function removePatient(user, data, session) {
  const patient = await findRecord("patients", data.id, session);

  ensure(patient?.bookerId === user.id, "Patient not found.", 404);

  const existing = await models.bookings.exists({
    patientId: patient.id,
  }).session(session);

  ensure(!existing, "Patients with booking history cannot be deleted.");

  await removeRecord("patients", patient.id, session);
  await audit(user, "Patient removed", patient.id, session);

  return { success: true };
}
/* BOOKING HELPERS */

async function ownBooking(user, bookingId, session) {
  const booking = await findRecord("bookings", bookingId, session);

  ensure(booking, "Booking not found.", 404);

  const owner = user.role === "booker"
    ? booking.bookerId
    : booking.caretakerId;

  ensure(owner === user.id, "Booking not found.", 404);

  return booking;
}

async function changeBooking(booking, status, note, session, extra = {}) {
  return updateRecord("bookings", booking.id, {
    ...extra,
    status,
    updatedAt: now(),
    timeline: [
      ...(booking.timeline || []),
      { status, note, time: now() },
    ],
  }, session);
}

async function recordTransaction(booking, type, session) {
  return insertRecord("transactions", {
    id: id("TX"),
    bookingId: booking.id,
    bookerId: booking.bookerId,
    caretakerId: booking.caretakerId,
    type,
    amount: booking.totalAmount,
    currency: "INR",
    status: "success",
    method: "simulation",
    createdAt: now(),
  }, session);
}

async function cancelBookingRecord(booking, note, session) {
  let paymentStatus = booking.paymentStatus;

  if (paymentStatus === "paid") {
    await recordTransaction(booking, "refund", session);
    paymentStatus = "refunded";
  }

  return changeBooking(
    booking, "cancelled", note, session, { paymentStatus }
  );
}

async function finishBooking(booking, note, session) {
  const person = await getCaretaker(booking.caretakerId, session);

  await updateRecord("caretakers", person.id, {
    completedBookings: (person.completedBookings || 0) + 1,
    updatedAt: now(),
  }, session);

  return changeBooking(
    booking, "completed", note, session,
    { completedAt: now() }
  );
}

/* CREATE BOOKING */

async function createBooking(user, data, session) {
  const patient = await findRecord("patients", data.patientId, session);

  ensure(patient?.bookerId === user.id, "Select a valid patient.");

  const person = await getCaretaker(data.caretakerId, session);
  const account = await findRecord("users", person.id, session);

  ensure(
    account?.status === "active" &&
    person.availability === "available",
    "Caretaker is currently unavailable."
  );

  ensure(
    patient.city === person.city &&
    person.hospitals.includes(patient.hospital),
    "Caretaker does not serve this hospital."
  );

  ensure(
    SUPPORT_OPTIONS.includes(data.support) &&
    person.services.includes(data.support),
    "Select a supported care service."
  );

  ensure(
    data.permissionConfirmed === true,
    "Confirm hospital permission and non-clinical support."
  );

  const days = await verifyAvailability(
    person, data.startDate, data.endDate, session
  );

  const overlapping = await models.bookings.exists({
    patientId: patient.id,
    status: { $in: RESERVED },
    startDate: { $lte: data.endDate },
    endDate: { $gte: data.startDate },
  }).session(session);

  ensure(!overlapping, "Patient already has an overlapping booking.", 409);

  const booking = await insertRecord("bookings", {
    id: id("CB"),

    bookerId: user.id,
    caretakerId: person.id,
    caretakerName: person.name,

    patientId: patient.id,

    patient: {
      name: patient.name,
      relationship: patient.relationship,
      city: patient.city,
      hospital: patient.hospital,
      contactName: patient.contactName,
      contactPhone: patient.contactPhone,
    },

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
  }, session);

  await audit(user, "Booking requested", booking.id, session);

  return booking;
}

/* BOOKER CANCELLATION */

async function cancelBooking(user, data, session) {
  const booking = await ownBooking(user, data.id, session);

  ensure(
    ["pending", "accepted", "confirmed"].includes(booking.status) &&
    booking.startDate >= todayISO(),
    "This booking requires admin assistance to cancel."
  );

  const result = await cancelBookingRecord(
    booking, "Cancelled by the booker.", session
  );

  await audit(user, "Booking cancelled", booking.id, session);

  return result;
}

/* SIMULATED PAYMENT */

async function payBooking(user, data, session) {
  const booking = await ownBooking(user, data.id, session);

  ensure(
    booking.status === "accepted" &&
    booking.paymentStatus === "unpaid" &&
    booking.startDate >= todayISO(),
    "This booking is not eligible for payment."
  );

  const person = await getCaretaker(booking.caretakerId, session);
  const account = await findRecord("users", person.id, session);

  ensure(
    account?.status === "active" &&
    person.verificationStatus === "verified",
    "Caretaker is no longer eligible."
  );

  const transaction = await recordTransaction(booking, "payment", session);

  await changeBooking(
    booking,
    "confirmed",
    "Simulated payment recorded.",
    session,
    { paymentStatus: "paid" }
  );

  await audit(user, "Demo payment recorded", booking.id, session);

  return transaction;
}

/* REVIEW AGGREGATION */

async function recalculateRating(caretakerId, session) {
  const person = await getCaretaker(caretakerId, session);

  const published = await listRecords("reviews", {
    caretakerId,
    status: "published",
  }, session);

  const baselineCount = person.baselineReviewCount || 0;
  const count = baselineCount + published.length;

  const total =
    (person.baselineRating || 0) * baselineCount +
    published.reduce((sum, item) => sum + item.rating, 0);

  await updateRecord("caretakers", caretakerId, {
    rating: count ? Number((total / count).toFixed(1)) : null,
    reviewCount: count,
    updatedAt: now(),
  }, session);
}

async function createReview(user, data, session) {
  const booking = await ownBooking(user, data.bookingId, session);

  ensure(booking.status === "completed", "Booking is not completed.");

  const exists = await models.reviews.exists({
    bookingId: booking.id,
  }).session(session);

  ensure(!exists, "This booking has already been reviewed.", 409);

  const review = await insertRecord("reviews", {
    id: id("REV"),
    bookingId: booking.id,
    bookerId: user.id,
    caretakerId: booking.caretakerId,
    caretakerName: booking.caretakerName,

    rating: integer(data.rating, 1, 5, "rating"),
    comment: requiredText(data.comment, 5, 500, "Review"),

    status: "published",
    createdAt: now(),
  }, session);

  await recalculateRating(booking.caretakerId, session);
  await audit(user, "Review submitted", review.id, session);

  return review;
}

/* CARETAKER PROFESSIONAL PROFILE */

async function updateProfile(user, data, session) {
  const profile = await getCaretaker(user.id, session);
  const fields = completeProfile(data);

  const bookings = await listRecords("bookings", {
    caretakerId: user.id,
    status: { $in: RESERVED },
  }, session);

  for (const booking of bookings) {
    ensure(
      fields.city === booking.city &&
      fields.hospitals.includes(booking.hospital) &&
      fields.shiftHours === booking.shiftHours,
      "These changes conflict with an existing reservation."
    );

    ensure(
      getServiceDays(booking.startDate, booking.endDate)
        .every(date => fields.workingDays.includes(dayType(date))),
      "Working days conflict with an existing reservation."
    );
  }

  await updateRecord("caretakers", profile.id, {
    ...fields,
    updatedAt: now(),
  }, session);

  await updateRecord("users", user.id, {
    city: fields.city,
  }, session);

  await audit(user, "Professional profile updated", user.id, session);

  return getUser(user.id, session);
}

/* VERIFICATION DOCUMENTS */

async function submitDocuments(user, data, session) {
  const person = await getCaretaker(user.id, session);

  ensure(
    person.verificationStatus !== "verified",
    "Approved profiles do not require resubmission."
  );

  completeProfile(person);

  const documents = documentsFrom(data);

  const history = [...(person.documentHistory || [])];

  if (person.documents?.length) {
    history.push({
      archivedAt: now(),
      documents: person.documents,
      verificationStatus: person.verificationStatus,
      verificationNote: person.verificationNote || "",
    });
  }

  await updateRecord("caretakers", user.id, {
    documents,
    documentHistory: history,
    adultConfirmed: true,
    careScopeAccepted: true,
    verificationStatus: "pending",
    verificationNote: "",
    availability: "unavailable",
    updatedAt: now(),
  }, session);

  await audit(user, "Documents submitted", user.id, session);

  return getUser(user.id, session);
}

/* AVAILABILITY STATUS */

async function setAvailability(user, data, session) {
  const person = await getCaretaker(user.id, session);

  ensure(
    ["available", "unavailable"].includes(data.value),
    "Invalid availability status."
  );

  if (data.value === "available") {
    await verifiedCaretaker(user, session);
    completeProfile(person);

    ensure(
      person.adultConfirmed && person.careScopeAccepted,
      "Complete eligibility requirements first."
    );
  }

  await updateRecord("caretakers", person.id, {
    availability: data.value,
    updatedAt: now(),
  }, session);

  await audit(
    user, `Availability changed to ${data.value}`, user.id, session
  );

  return getUser(user.id, session);
}

/* DATE BLOCKING */

async function toggleBlockedDate(user, data, session) {
  const person = await getCaretaker(user.id, session);
  const date = data.date;

  ensure(
    validDate(date) && date >= todayISO(),
    "Select a valid current or future date."
  );

  const reserved = await reservedDates(user.id, session);

  ensure(!reserved.includes(date), "Reserved dates cannot be blocked.");

  const dates = person.blockedDates || [];

  if (!dates.includes(date)) {
    ensure(
      person.workingDays.includes(dayType(date)),
      "This date is outside your working schedule."
    );
  }

  const blockedDates = dates.includes(date)
    ? dates.filter(item => item !== date)
    : [...dates, date].sort();

  await updateRecord("caretakers", user.id, {
    blockedDates,
    updatedAt: now(),
  }, session);

  await audit(user, "Calendar updated", user.id, session, date);

  return blockedDates;
}

/* ACCEPT BOOKING */

async function acceptBooking(user, data, session) {
  const person = await verifiedCaretaker(user, session);
  const booking = await ownBooking(user, data.id, session);

  ensure(booking.status === "pending", "Only pending requests can be accepted.");

  await verifyAvailability(
    person, booking.startDate, booking.endDate, session, booking.id
  );

  ensure(
    person.city === booking.city &&
    person.hospitals.includes(booking.hospital) &&
    person.shiftHours === booking.shiftHours,
    "Profile settings do not match the booking."
  );

  const result = await changeBooking(
    booking,
    "accepted",
    "Caretaker accepted. Awaiting simulated payment.",
    session
  );

  await audit(user, "Booking accepted", booking.id, session);

  return result;
}

/* DECLINE BOOKING */

async function declineBooking(user, data, session) {
  const booking = await ownBooking(user, data.id, session);

  ensure(booking.status === "pending", "Only pending requests can be declined.");

  const reason = requiredText(data.reason, 3, 200, "Reason");

  const result = await changeBooking(
    booking,
    "declined",
    `Caretaker declined: ${reason}`,
    session
  );

  await audit(user, "Booking declined", booking.id, session, reason);

  return result;
}

/* DAILY CHECK-IN */

async function checkIn(user, data, session) {
  await verifiedCaretaker(user, session);

  const booking = await ownBooking(user, data.id, session);
  const today = todayISO();

  ensure(
    ["confirmed", "active"].includes(booking.status) &&
    booking.paymentStatus === "paid",
    "Check-in requires a paid, confirmed booking."
  );

  ensure(
    today >= booking.startDate && today <= booking.endDate,
    "Check-in is only available on scheduled service dates."
  );

  ensure(
    !booking.checkIns.some(item => item.date === today),
    "Today's check-in has already been recorded."
  );

  const result = await changeBooking(
    booking,
    "active",
    `Daily check-in recorded for ${today}.`,
    session,
    {
      checkIns: [
        ...booking.checkIns,
        { date: today, time: now() },
      ],
    }
  );

  await audit(user, "Daily check-in recorded", booking.id, session);

  return result;
}

/* DAILY CARE UPDATES */

async function addCareUpdate(user, data, session) {
  await verifiedCaretaker(user, session);

  const booking = await ownBooking(user, data.id, session);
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

  ensure(CARE_UPDATE_TYPES.includes(data.title), "Invalid activity type.");

  const update = {
    id: id("UPDATE"),
    title: data.title,
    message: requiredText(data.message, 5, 300, "Care update"),
    date: today,
    createdAt: now(),
  };

  await updateRecord("bookings", booking.id, {
    careUpdates: [update, ...booking.careUpdates],
    updatedAt: now(),
  }, session);

  await audit(user, "Care update submitted", booking.id, session);

  return update;
}

/* ASSIGNMENT COMPLETION */

async function completeBooking(user, data, session) {
  await verifiedCaretaker(user, session);

  const booking = await ownBooking(user, data.id, session);

  ensure(
    booking.status === "active" &&
    booking.paymentStatus === "paid" &&
    todayISO() >= booking.endDate,
    "Booking is not eligible for completion."
  );

  const days = getServiceDays(booking.startDate, booking.endDate);

  ensure(
    days.length &&
    days.every(date => booking.checkIns.some(item => item.date === date)),
    "Missing attendance requires admin review."
  );

  const result = await finishBooking(
    booking, "Caretaker completed the assignment.", session
  );

  await audit(user, "Assignment completed", booking.id, session);

  return result;
}
/* SUPPORT TICKETS */

async function createTicket(user, data, session) {
  ensure(
    ["booker", "caretaker"].includes(user.role),
    "Access denied.",
    403
  );

  ensure(SUPPORT_CATEGORIES.includes(data.category), "Invalid support category.");

  const booking = data.bookingId
    ? await ownBooking(user, data.bookingId, session)
    : null;

  const ticket = await insertRecord("tickets", {
    id: id("TKT"),
    ownerId: user.id,
    ownerName: user.name,
    ownerRole: user.role,
    bookingId: booking?.id || null,

    category: data.category,
    subject: requiredText(data.subject, 5, 100, "Subject"),
    message: requiredText(data.message, 10, 1000, "Message"),

    status: "open",
    response: "",

    history: [{
      status: "open",
      note: "Support request submitted.",
      time: now(),
    }],

    createdAt: now(),
    updatedAt: now(),
  }, session);

  await audit(user, "Support request submitted", ticket.id, session);

  return ticket;
}

/* ADMIN VERIFICATION */

async function verifyCaretaker(user, data, session) {
  const person = await getCaretaker(data.id, session);
  const account = await findRecord("users", person.id, session);

  ensure(
    ["verified", "rejected"].includes(data.decision),
    "Invalid verification decision."
  );

  ensure(
    person.verificationStatus === "pending" &&
    account?.status === "active",
    "This caretaker is not eligible for verification review."
  );

  const note = requiredText(data.reason, 5, 300, "Decision note");

  if (data.decision === "verified") {
    completeProfile(person);

    ensure(
      person.adultConfirmed && person.careScopeAccepted,
      "Eligibility requirements are incomplete."
    );

    ensure(
      person.documents.some(doc =>
        IDENTITY_TYPES.includes(doc.type) && doc.simulated
      ),
      "A simulated identity document is required."
    );
  }

  await updateRecord("caretakers", person.id, {
    verificationStatus: data.decision,
    verificationNote: note,
    verifiedAt: data.decision === "verified" ? now() : null,
    availability: "unavailable",

    documents: person.documents.map(doc => ({
      ...doc,
      status: data.decision === "verified" ? "approved" : "rejected",
      reviewedAt: now(),
      reviewedBy: user.id,
    })),

    updatedAt: now(),
  }, session);

  await audit(user, `Caretaker ${data.decision}`, person.id, session, note);

  return getUser(person.id, session);
}

/* ADMIN ACCOUNT MANAGEMENT */

async function setUserStatus(user, data, session) {
  const account = await findRecord("users", data.id, session);

  ensure(account && account.role !== "admin", "Account cannot be modified.");

  ensure(
    ["active", "suspended"].includes(data.status) &&
    account.status !== data.status,
    "Invalid account status change."
  );

  const note = requiredText(data.reason, 5, 300, "Reason");

  if (data.status === "suspended") {
    const openBooking = await models.bookings.exists({
      status: { $in: RESERVED },
      $or: [
        { bookerId: account.id },
        { caretakerId: account.id },
      ],
    }).session(session);

    ensure(
      !openBooking,
      "Resolve all open bookings before suspending this account."
    );

    if (account.role === "caretaker") {
      await updateRecord("caretakers", account.id, {
        availability: "unavailable",
        updatedAt: now(),
      }, session);
    }

    await Session.deleteMany(
      { userId: account.id },
      { session }
    );
  }

  await updateRecord("users", account.id, {
    status: data.status,
    statusNote: note,
  }, session);

  await audit(user, `Account ${data.status}`, account.id, session, note);

  return { success: true };
}

/* ADMIN BOOKING RESOLUTION */

async function resolveBooking(user, data, session) {
  const booking = await findRecord("bookings", data.id, session);

  ensure(booking, "Booking not found.", 404);

  const note = requiredText(data.reason, 10, 500, "Resolution note");

  let result;

  if (data.decision === "cancel") {
    ensure(RESERVED.includes(booking.status), "Booking is already closed.");

    result = await cancelBookingRecord(
      booking, `Admin cancellation: ${note}`, session
    );
  } else if (data.decision === "complete") {
    ensure(
      booking.status === "active" &&
      booking.paymentStatus === "paid" &&
      todayISO() >= booking.endDate,
      "Booking does not qualify for exception completion."
    );

    result = await finishBooking(
      booking, `Admin exception completion: ${note}`, session
    );
  } else {
    ensure(false, "Invalid booking decision.");
  }

  await audit(user, `Booking ${data.decision}`, booking.id, session, note);

  return result;
}

/* ADMIN CARETAKER PAYOUT */

async function recordPayout(user, data, session) {
  const booking = await findRecord("bookings", data.id, session);

  ensure(
    booking?.status === "completed" &&
    booking.paymentStatus === "paid",
    "Payout requires a completed paid assignment."
  );

  const note = requiredText(data.reason, 5, 300, "Payout note");

  const existing = await models.payouts.exists({
    bookingId: booking.id,
  }).session(session);

  ensure(!existing, "Payout has already been recorded.", 409);

  const dispute = await models.tickets.exists({
    bookingId: booking.id,
    status: { $ne: "resolved" },
    category: { $in: ["Booking dispute", "Payment issue"] },
  }).session(session);

  ensure(!dispute, "Resolve outstanding booking or payment disputes first.");

  const payout = await insertRecord("payouts", {
    id: id("PAY"),
    bookingId: booking.id,
    caretakerId: booking.caretakerId,
    caretakerName: booking.caretakerName,

    amount: booking.totalAmount,
    currency: "INR",

    status: "paid",
    method: "simulation",

    note,
    recordedBy: user.id,
    createdAt: now(),
  }, session);

  await audit(user, "Simulated payout recorded", payout.id, session, note);

  return payout;
}

/* ADMIN REVIEW MODERATION */

async function moderateReview(user, data, session) {
  const review = await findRecord("reviews", data.id, session);

  ensure(review, "Review not found.", 404);

  ensure(
    ["published", "hidden"].includes(data.status) &&
    review.status !== data.status,
    "Invalid review status change."
  );

  const note = requiredText(data.reason, 5, 300, "Moderation reason");

  await updateRecord("reviews", review.id, {
    status: data.status,
    moderationNote: note,
    moderatedBy: user.id,
    moderatedAt: now(),
  }, session);

  await recalculateRating(review.caretakerId, session);

  await audit(user, `Review ${data.status}`, review.id, session, note);

  return { success: true };
}

/* ADMIN SUPPORT RESOLUTION */

async function updateTicket(user, data, session) {
  const ticket = await findRecord("tickets", data.id, session);

  ensure(ticket, "Support request not found.", 404);

  ensure(
    ticket.status !== "resolved" &&
    ["in_progress", "resolved"].includes(data.status),
    "Invalid support status change."
  );

  const response = requiredText(data.response, 5, 1000, "Response");

  const result = await updateRecord("tickets", ticket.id, {
    status: data.status,
    response,
    updatedAt: now(),

    history: [
      ...ticket.history,
      {
        status: data.status,
        note: response,
        time: now(),
        actorId: user.id,
      },
    ],
  }, session);

  await audit(user, `Ticket ${data.status}`, ticket.id, session, response);

  return result;
}

/* AUTHORISED ACTION REGISTRY */

const actions = new Map([
  ["booker/patients/save", ["booker", savePatient]],
  ["booker/patients/remove", ["booker", removePatient]],

  ["booker/bookings/create", ["booker", createBooking]],
  ["booker/bookings/cancel", ["booker", cancelBooking]],
  ["booker/bookings/pay", ["booker", payBooking]],

  ["booker/reviews/create", ["booker", createReview]],

  ["caretaker/updateProfile", ["caretaker", updateProfile]],
  ["caretaker/submitDocuments", ["caretaker", submitDocuments]],
  ["caretaker/setAvailability", ["caretaker", setAvailability]],
  ["caretaker/toggleBlockedDate", ["caretaker", toggleBlockedDate]],

  ["caretaker/acceptBooking", ["caretaker", acceptBooking]],
  ["caretaker/declineBooking", ["caretaker", declineBooking]],
  ["caretaker/checkIn", ["caretaker", checkIn]],
  ["caretaker/addCareUpdate", ["caretaker", addCareUpdate]],
  ["caretaker/completeBooking", ["caretaker", completeBooking]],

  ["admin/verifyCaretaker", ["admin", verifyCaretaker]],
  ["admin/setUserStatus", ["admin", setUserStatus]],
  ["admin/resolveBooking", ["admin", resolveBooking]],
  ["admin/recordPayout", ["admin", recordPayout]],
  ["admin/moderateReview", ["admin", moderateReview]],
  ["admin/updateTicket", ["admin", updateTicket]],

  ["support/create", [null, createTicket]],
]);

export const actionPaths = [...actions.keys()];

export async function executeAction(
  userId, path, data, sessionTokenHash
) {
  const operation = actions.get(path);

  ensure(operation, "API action not found.", 404);

  ensure(
    data && typeof data === "object" && !Array.isArray(data),
    "Invalid request data."
  );

  const [role, handler] = operation;

  return writeTransaction(async session => {
    const user = await requireUser(userId, role, session);

    const activeSession = await Session.exists({
      userId,
      tokenHash: sessionTokenHash,
      expiresAt: { $gt: new Date() },
    }).session(session);

    ensure(activeSession, "Your session has expired.", 401);

    const result = await handler(user, data, session);

    return {
      result,
      state: await buildSnapshot(user.id, session),
    };
  });
}