import "dotenv/config";

import {
  connectDB,
  disconnectDB,
  writeTransaction,
} from "./config/db.js";

import { models } from "./models/models.js";

import {
  hashPassword,
  ensure,
} from "./middleware/auth.js";

import {
  HOSPITALS,
  SUPPORT_OPTIONS,
  validPassword,
  validEmail,
  todayISO,
  addDays,
  dayType,
  insertRecord,
  now,
} from "./services/careService.js";

const demo = process.env.SEED_DEMO === "true";

const demoPassword =
  process.env.DEMO_PASSWORD || "CareBridge@123";

const adminEmail =
  String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();

const adminPassword = process.env.ADMIN_PASSWORD;

const people = [
  {
    id: "CT002",
    name: "Priya K.",
    email: "priya.verified@example.com",
    city: "Coimbatore",
    experienceYears: 3,
    dailyCharge: 800,
    shiftHours: 8,
    languages: ["Tamil", "English"],
    workingDays: ["Weekdays", "Weekends"],
    rating: 4.9,
    reviewCount: 35,
    completedBookings: 64,
    verificationStatus: "verified",
    availability: "available",
  },
  {
    id: "CT003",
    name: "Karthik R.",
    email: "karthik.verified@example.com",
    city: "Coimbatore",
    experienceYears: 4,
    dailyCharge: 950,
    shiftHours: 8,
    languages: ["Tamil", "English"],
    workingDays: ["Weekdays"],
    rating: 4.7,
    reviewCount: 22,
    completedBookings: 41,
    verificationStatus: "verified",
    availability: "available",
  },
  {
    id: "CT004",
    name: "Meena S.",
    email: "meena.verified@example.com",
    city: "Chennai",
    experienceYears: 2,
    dailyCharge: 750,
    shiftHours: 8,
    languages: ["Tamil", "English"],
    workingDays: ["Weekdays", "Weekends"],
    rating: 4.8,
    reviewCount: 18,
    completedBookings: 30,
    verificationStatus: "verified",
    availability: "available",
  },
  {
    id: "CT005",
    name: "Anjali M.",
    email: "anjali.verified@example.com",
    city: "Bengaluru",
    experienceYears: 5,
    dailyCharge: 1000,
    shiftHours: 8,
    languages: ["English", "Kannada", "Hindi"],
    workingDays: ["Weekdays"],
    rating: 4.9,
    reviewCount: 25,
    completedBookings: 48,
    verificationStatus: "verified",
    availability: "unavailable",
  },
  {
    id: "CT006",
    name: "Rahul S.",
    email: "rahul.pending@example.com",
    city: "Coimbatore",
    experienceYears: 1,
    dailyCharge: 700,
    shiftHours: 8,
    languages: ["Tamil", "English"],
    workingDays: ["Weekdays"],
    rating: null,
    reviewCount: 0,
    completedBookings: 0,
    verificationStatus: "pending",
    availability: "unavailable",
  },
  {
    id: "CT001",
    name: "Priya Kumar",
    email: "caretaker@example.com",
    city: "",
    experienceYears: 0,
    dailyCharge: null,
    shiftHours: 8,
    languages: [],
    workingDays: [],
    rating: null,
    reviewCount: 0,
    completedBookings: 0,
    verificationStatus: "pending",
    availability: "unavailable",
  },
];

function nextWeekday(date) {
  while (dayType(date) === "Weekends") {
    date = addDays(date, 1);
  }

  return date;
}

async function seed() {
  ensure(validEmail(adminEmail), "Configure ADMIN_EMAIL.");
  ensure(validPassword(adminPassword), "Configure a strong ADMIN_PASSWORD.");

  ensure(
    process.env.NODE_ENV !== "production" || !demo,
    "Demonstration accounts are not allowed in production."
  );

  if (!demo) {
    ensure(
      adminPassword !== "CareBridge@123",
      "Use a unique admin password outside demo mode."
    );
  } else {
    ensure(validPassword(demoPassword), "Configure a valid DEMO_PASSWORD.");
  }

  await connectDB();

  const accounts = [{
    id: "ADM001",
    name: "Admin User",
    email: adminEmail,
    role: "admin",
    status: "active",
    passwordHash: await hashPassword(adminPassword),
    createdAt: now(),
  }];

  if (demo) {
    accounts.push({
      id: "BK001",
      name: "Arun Kumar",
      email: "booker@example.com",
      role: "booker",
      status: "active",
      city: "Coimbatore",
      phone: "9000000000",
      passwordHash: await hashPassword(demoPassword),
      createdAt: now(),
    });

    for (const person of people) {
      accounts.push({
        id: person.id,
        name: person.name,
        email: person.email,
        role: "caretaker",
        status: "active",
        city: person.city,
        passwordHash: await hashPassword(demoPassword),
        createdAt: now(),
      });
    }
  }

  await writeTransaction(async session => {
    const existing = await models.users.exists({}).session(session);

    ensure(
      !existing,
      "Database already contains users. Seeding stopped without overwriting data."
    );

    for (const account of accounts) {
      await insertRecord("users", account, session);
    }

    if (!demo) return;

    for (const person of people) {
      const { email, ...profile } = person;

      const complete = Boolean(profile.city);

      await insertRecord("caretakers", {
        ...profile,

        hospitals: HOSPITALS[profile.city] || [],
        services: [...SUPPORT_OPTIONS],
        blockedDates: [],

        adultConfirmed: complete,
        careScopeAccepted: complete,

        documents: complete ? [{
          id: `DOC-${profile.id}`,
          type: "Government ID",
          simulated: true,
          status: profile.verificationStatus === "verified"
            ? "approved" : "pending",
          submittedAt: now(),
        }] : [],

        documentHistory: [],

        baselineRating: profile.rating,
        baselineReviewCount: profile.reviewCount,

        createdAt: now(),
        updatedAt: now(),
      }, session);
    }

    const patient = {
      id: "PT-DEMO001",
      bookerId: "BK001",
      name: "Sample Patient A",
      relationship: "Parent",
      city: "Coimbatore",
      hospital: HOSPITALS.Coimbatore[0],
      contactName: "Sample Contact",
      contactPhone: "9000000000",
      createdAt: now(),
      updatedAt: now(),
    };

    await insertRecord("patients", patient, session);

    const seeds = [
      {
        id: "CB-DEMO001",
        caretakerId: "CT002",
        date: addDays(todayISO(), -7),
        status: "completed",
        paymentStatus: "paid",
      },
      {
        id: "CB-DEMO002",
        caretakerId: "CT003",
        date: nextWeekday(addDays(todayISO(), 2)),
        status: "accepted",
        paymentStatus: "unpaid",
      },
    ];

    for (const seed of seeds) {
      const person = people.find(item => item.id === seed.caretakerId);

      const completed = seed.status === "completed";

      const time = completed
        ? `${seed.date}T12:00:00.000Z`
        : now();

      await insertRecord("bookings", {
        id: seed.id,

        bookerId: "BK001",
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

        startDate: seed.date,
        endDate: seed.date,
        serviceDays: 1,

        shiftHours: person.shiftHours,
        dailyCharge: person.dailyCharge,
        totalAmount: person.dailyCharge,
        currency: "INR",

        support: SUPPORT_OPTIONS[0],
        status: seed.status,
        paymentStatus: seed.paymentStatus,

        checkIns: completed ? [{
          date: seed.date,
          time,
        }] : [],

        careUpdates: [],
        completedAt: completed ? time : null,

        timeline: [{
          status: seed.status,
          note: "Imported fictional demo record.",
          time,
        }],

        createdAt: time,
        updatedAt: time,
      }, session);

      if (seed.paymentStatus === "paid") {
        await insertRecord("transactions", {
          id: `TX-${seed.id}`,
          bookingId: seed.id,
          bookerId: "BK001",
          caretakerId: person.id,
          type: "payment",
          amount: person.dailyCharge,
          currency: "INR",
          status: "success",
          method: "simulation",
          createdAt: time,
        }, session);
      }
    }

    await insertRecord("activity", {
      id: "ACT-SEED001",
      actorId: "ADM001",
      actorName: "Admin User",
      action: "Demo database initialised",
      recordId: "database",
      note: "Fictional records created for development.",
      createdAt: now(),
    }, session);
  });

  console.log("Database initialised successfully.");
  console.log(`Admin email: ${adminEmail}`);

  if (demo) {
    console.log("Booker and caretaker demonstration accounts created.");
  }
}

try {
  await seed();
} catch (error) {
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await disconnectDB().catch(() => {});
}