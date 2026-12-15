import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";

import path from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";

import {
  connectDB,
  disconnectDB,
} from "./config/db.js";

import { HttpError } from "./middleware/auth.js";
import apiRoutes from "./routes/api.js";

const app = express();

/* SERVER CONFIGURATION */

const PORT = Number(process.env.PORT || 5000);

const production = process.env.NODE_ENV === "production";

const onRender = process.env.RENDER === "true";

const HOST = onRender || production
  ? "0.0.0.0"
  : "127.0.0.1";

const CLIENT_ORIGIN = new URL(
  process.env.CLIENT_ORIGIN ||
  process.env.RENDER_EXTERNAL_URL ||
  `http://localhost:${PORT}`
).origin;

app.disable("x-powered-by");

if (onRender) {
  app.set("trust proxy", 1);
}

/* PRODUCTION SAFEGUARDS */

if (production && !CLIENT_ORIGIN.startsWith("https://")) {
  throw new Error("Production requires an HTTPS origin.");
}

if (production && process.env.SEED_DEMO === "true") {
  throw new Error("Disable demo seeding in production.");
}

/* FRONTEND BUILD LOCATION */

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const clientDist = path.resolve(__dirname, "../client/dist");

const clientIndex = path.join(clientDist, "index.html");

/* SECURITY HEADERS */

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      styleSrc: ["'self'", "'unsafe-inline'"],
      upgradeInsecureRequests: production ? [] : null,
    },
  },

  strictTransportSecurity: production ? undefined : false,
}));

/* CORS */

app.use(cors({
  origin(origin, callback) {
    if (!origin || origin === CLIENT_ORIGIN) {
      return callback(null, true);
    }

    return callback(
      new HttpError("Origin not allowed.", 403)
    );
  },

  credentials: true,
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type"],
}));

/* REQUEST PARSING */

app.use(express.json({ limit: "64kb" }));

app.use(cookieParser());

/* REQUEST LOGGER */

if (!production) {
  app.use((req, res, next) => {
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.path}`
    );

    next();
  });
}

/* API SECURITY */

app.use("/api", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");

  const safeMethods = ["GET", "HEAD", "OPTIONS"];

  if (!safeMethods.includes(req.method)) {
    if (req.get("Origin") !== CLIENT_ORIGIN) {
      return next(
        new HttpError("Invalid request origin.", 403)
      );
    }

    if (!req.is("application/json")) {
      return next(
        new HttpError("JSON request body required.", 415)
      );
    }

    if (
      !req.body ||
      typeof req.body !== "object" ||
      Array.isArray(req.body)
    ) {
      return next(
        new HttpError("Invalid JSON request body.", 400)
      );
    }
  }

  next();
});

/* API RATE LIMIT */

app.use("/api", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: true,
  legacyHeaders: false,

  message: {
    message: "Too many requests. Try again later.",
  },
}));

/* BACKEND ROUTES */

app.use("/api", apiRoutes);

/* API FALLBACK */

app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found.",
    method: req.method,
    endpoint: req.originalUrl,
  });
});

/* SERVE REACT FRONTEND */

app.use(express.static(clientDist, {
  index: "index.html",

  setHeaders(res, filePath) {
    if (filePath.endsWith(".html")) {
      res.setHeader("Cache-Control", "no-cache");
    }
  },
}));

/* FRONTEND NAVIGATION FALLBACK */

app.use((req, res, next) => {
  const isPageRequest =
    ["GET", "HEAD"].includes(req.method) &&
    req.accepts("html") &&
    !path.extname(req.path);

  if (!isPageRequest) {
    return next();
  }

  res.setHeader("Cache-Control", "no-cache");

  return res.sendFile(clientIndex);
});

/* GENERAL 404 */

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Resource not found.",
    method: req.method,
    endpoint: req.originalUrl,
  });
});

/* GLOBAL ERROR HANDLER */

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "A conflicting record already exists.",
    });
  }

  if (
    err.name === "ValidationError" ||
    err.name === "CastError"
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid record data.",
    });
  }

  const requestedStatus = Number(
    err.status || err.statusCode || 500
  );

  const status =
    requestedStatus >= 400 && requestedStatus <= 599
      ? requestedStatus
      : 500;

  if (status >= 500) {
    console.error(
      "Server error:",
      err.name,
      err.code || ""
    );
  }

  res.status(status).json({
    success: false,
    message: status < 500
      ? err.message
      : "Unable to complete the request. Please try again.",
  });
});

/* START APPLICATION */

let server;

async function startServer() {
  if (!existsSync(clientIndex)) {
    throw new Error(
      "React build not found. Build the client application first."
    );
  }

  await connectDB();

  server = app.listen(PORT, HOST, () => {
    console.log("====================================");
    console.log("CAREBRIDGE MERN APPLICATION");
    console.log("====================================");
    console.log(`Website  : ${CLIENT_ORIGIN}`);
    console.log(`API      : ${CLIENT_ORIGIN}/api`);
    console.log(`Health   : ${CLIENT_ORIGIN}/api/health`);
    console.log(`Port     : ${PORT}`);
    console.log(`Host     : ${HOST}`);
    console.log("Frontend : React connected");
    console.log("Backend  : Express connected");
    console.log("Database : MongoDB connected");
    console.log("====================================");
  });

  server.on("error", async error => {
    console.error("Server error:", error.message);
    await disconnectDB().catch(() => {});
    process.exit(1);
  });
}

/* GRACEFUL SHUTDOWN */

async function shutdown() {
  console.log("Closing CareBridge...");

  if (server) {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

startServer().catch(async error => {
  console.error(
    "Application startup failed:",
    error.message
  );

  await disconnectDB().catch(() => {});
  process.exit(1);
});