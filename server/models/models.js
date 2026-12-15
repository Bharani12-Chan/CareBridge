import mongoose from "mongoose";

const { Schema } = mongoose;

const options = {
  versionKey: false,
  id: false,
  strict: "throw",
};

const recordId = {
  type: String,
  required: true,
  unique: true,
};

const timestamp = {
  type: String,
  default: () => new Date().toISOString(),
};

const documentSchema = new Schema({
  id: String,
  type: String,
  status: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending",
  },
  simulated: Boolean,
  submittedAt: String,
  reviewedAt: String,
  reviewedBy: String,
}, { _id: false });

const patientSnapshotSchema = new Schema({
  name: String,
  relationship: String,
  city: String,
  hospital: String,
  contactName: String,
  contactPhone: String,
}, { _id: false });

const timelineSchema = new Schema({
  status: String,
  note: String,
  time: String,
  actorId: String,
}, { _id: false });

const checkInSchema = new Schema({
  date: String,
  time: String,
}, { _id: false });

const updateSchema = new Schema({
  id: String,
  title: String,
  message: String,
  date: String,
  createdAt: String,
}, { _id: false });

/* USERS */

const userSchema = new Schema({
  id: recordId,
  name: { type: String, required: true },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  passwordHash: {
    type: String,
    required: true,
    select: false,
  },
  phone: String,
  city: String,
  role: {
    type: String,
    enum: ["admin", "caretaker", "booker"],
    required: true,
  },
  status: {
    type: String,
    enum: ["active", "suspended"],
    default: "active",
  },
  statusNote: String,
  createdAt: timestamp,
}, options);

/* CARETAKERS */

const caretakerSchema = new Schema({
  id: recordId,
  name: { type: String, required: true },
  city: String,

  experienceYears: { type: Number, min: 0, max: 60 },
  dailyCharge: { type: Number, min: 1, default: null },
  shiftHours: { type: Number, enum: [4, 8, 12], default: 8 },

  languages: [String],
  workingDays: [String],
  hospitals: [String],
  services: [String],
  blockedDates: [String],

  adultConfirmed: Boolean,
  careScopeAccepted: Boolean,

  documents: [documentSchema],
  documentHistory: [Schema.Types.Mixed],

  verificationStatus: {
    type: String,
    enum: ["pending", "verified", "rejected"],
    default: "pending",
  },
  verificationNote: String,
  verifiedAt: String,

  availability: {
    type: String,
    enum: ["available", "unavailable"],
    default: "unavailable",
  },

  rating: { type: Number, min: 1, max: 5, default: null },
  reviewCount: { type: Number, default: 0, min: 0 },
  completedBookings: { type: Number, default: 0, min: 0 },

  baselineRating: { type: Number, default: null },
  baselineReviewCount: { type: Number, default: 0 },

  createdAt: timestamp,
  updatedAt: timestamp,
}, options);

caretakerSchema.index({ verificationStatus: 1, city: 1 });

/* PATIENT PROFILES */

const patientSchema = new Schema({
  id: recordId,
  bookerId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  relationship: String,
  city: String,
  hospital: String,
  contactName: String,
  contactPhone: String,
  createdAt: timestamp,
  updatedAt: timestamp,
}, options);

/* BOOKINGS */

const bookingSchema = new Schema({
  id: recordId,

  bookerId: { type: String, required: true, index: true },
  caretakerId: { type: String, required: true, index: true },
  caretakerName: String,

  patientId: { type: String, required: true, index: true },
  patient: patientSnapshotSchema,

  city: String,
  hospital: String,

  startDate: { type: String, required: true },
  endDate: { type: String, required: true },
  serviceDays: { type: Number, min: 1, max: 30 },

  shiftHours: { type: Number, enum: [4, 8, 12] },
  dailyCharge: { type: Number, min: 1 },
  totalAmount: { type: Number, min: 1 },
  currency: { type: String, default: "INR" },

  support: String,

  status: {
    type: String,
    enum: [
      "pending", "accepted", "confirmed", "active",
      "completed", "cancelled", "declined",
    ],
    default: "pending",
  },

  paymentStatus: {
    type: String,
    enum: ["unpaid", "paid", "refunded"],
    default: "unpaid",
  },

  checkIns: [checkInSchema],
  careUpdates: [updateSchema],
  timeline: [timelineSchema],

  completedAt: { type: String, default: null },
  createdAt: timestamp,
  updatedAt: timestamp,
}, options);

bookingSchema.index({ caretakerId: 1, status: 1, startDate: 1 });
bookingSchema.index({ patientId: 1, status: 1 });

/* PAYMENTS AND REFUNDS */

const transactionSchema = new Schema({
  id: recordId,
  bookingId: { type: String, required: true },
  bookerId: { type: String, index: true },
  caretakerId: { type: String, index: true },

  type: { type: String, enum: ["payment", "refund"] },
  amount: { type: Number, min: 1 },
  currency: { type: String, default: "INR" },
  status: { type: String, enum: ["success"] },
  method: { type: String, default: "simulation" },

  createdAt: timestamp,
}, options);

transactionSchema.index(
  { bookingId: 1, type: 1 },
  { unique: true }
);

/* REVIEWS */

const reviewSchema = new Schema({
  id: recordId,
  bookingId: { type: String, required: true, unique: true },
  bookerId: { type: String, index: true },
  caretakerId: { type: String, index: true },
  caretakerName: String,

  rating: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String, maxlength: 500 },

  status: {
    type: String,
    enum: ["published", "hidden"],
    default: "published",
  },

  moderationNote: String,
  moderatedAt: String,
  moderatedBy: String,
  createdAt: timestamp,
}, options);

/* CARETAKER PAYOUTS */

const payoutSchema = new Schema({
  id: recordId,
  bookingId: { type: String, required: true, unique: true },
  caretakerId: { type: String, index: true },
  caretakerName: String,

  amount: { type: Number, min: 1 },
  currency: { type: String, default: "INR" },

  status: { type: String, enum: ["paid"] },
  method: { type: String, default: "simulation" },

  note: String,
  recordedBy: String,
  createdAt: timestamp,
}, options);

/* SUPPORT TICKETS */

const ticketSchema = new Schema({
  id: recordId,
  ownerId: { type: String, required: true, index: true },
  ownerName: String,
  ownerRole: String,
  bookingId: { type: String, default: null, index: true },

  category: String,
  subject: { type: String, maxlength: 100 },
  message: { type: String, maxlength: 1000 },

  status: {
    type: String,
    enum: ["open", "in_progress", "resolved"],
    default: "open",
  },

  response: String,
  history: [timelineSchema],

  createdAt: timestamp,
  updatedAt: timestamp,
}, options);

/* ACTIVITY RECORDS */

const activitySchema = new Schema({
  id: recordId,
  actorId: String,
  actorName: String,
  action: String,
  recordId: String,
  note: String,
  createdAt: timestamp,
}, options);

activitySchema.index({ createdAt: -1 });

/* AUTHENTICATION SESSIONS */

const sessionSchema = new Schema({
  tokenHash: {
    type: String,
    required: true,
    unique: true,
  },
  userId: {
    type: String,
    required: true,
    index: true,
  },
  expiresAt: {
    type: Date,
    required: true,
  },
}, options);

sessionSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

/* TRANSACTION LOCK */

const lockSchema = new Schema({
  _id: String,
  version: { type: Number, default: 0 },
}, options);

/* EXPORT MODELS */

export const models = {
  users: mongoose.model("User", userSchema),
  caretakers: mongoose.model("Caretaker", caretakerSchema),
  patients: mongoose.model("Patient", patientSchema),
  bookings: mongoose.model("Booking", bookingSchema),
  transactions: mongoose.model("Transaction", transactionSchema),
  reviews: mongoose.model("Review", reviewSchema),
  payouts: mongoose.model("Payout", payoutSchema),
  tickets: mongoose.model("Ticket", ticketSchema),
  activity: mongoose.model("Activity", activitySchema),
};

export const Session = mongoose.model("Session", sessionSchema);

export const WriteLock = mongoose.model("WriteLock", lockSchema);