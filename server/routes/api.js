import express from "express";
import { rateLimit } from "express-rate-limit";

import {
  COOKIE_NAME,
  authenticate,
  requireAuth,
  setSessionCookie,
  clearSessionCookie,
  tokenHash,
  ensure,
} from "../middleware/auth.js";

import {
  bootstrap,
  login,
  register,
  logout,
  executeAction,
  actionPaths,
} from "../services/careService.js";

const router = express.Router();

/* ========================================
   AUTHENTICATION RATE LIMITER
======================================== */

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many authentication attempts. Try again later.",
  },
});

/* ========================================
   DEFAULT API ROUTE
======================================== */

router.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    application: "CareBridge",
    message: "CareBridge API is running successfully.",
    version: "1.0.0",

    endpoints: {
      health: "/api/health",
      bootstrap: "/api/bootstrap",
      login: "/api/auth/login",
      register: "/api/auth/register",
      logout: "/api/auth/logout",
    },
  });
});

/* ========================================
   HEALTH CHECK
======================================== */

router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "CareBridge backend is running.",
    time: new Date().toISOString(),
  });
});

/* ========================================
   AUTHENTICATION MIDDLEWARE
======================================== */

router.use(authenticate);

/* ========================================
   INITIAL APPLICATION DATA
======================================== */

router.get("/bootstrap", async (req, res) => {
  const state = await bootstrap(req.user?.id);

  res.status(200).json({
    state,
  });
});

/* ========================================
   USER LOGIN
======================================== */

router.post(
  "/auth/login",
  authLimiter,
  async (req, res) => {
    const response = await login(
      req.body,
      req.cookies[COOKIE_NAME]
    );

    setSessionCookie(
      res,
      response.sessionData
    );

    res.status(200).json({
      result: response.result,
      state: response.state,
    });
  }
);

/* ========================================
   USER REGISTRATION
======================================== */

router.post(
  "/auth/register",
  authLimiter,
  async (req, res) => {
    const response = await register(
      req.body,
      req.cookies[COOKIE_NAME]
    );

    setSessionCookie(
      res,
      response.sessionData
    );

    res.status(201).json({
      result: response.result,
      state: response.state,
    });
  }
);

/* ========================================
   USER LOGOUT
======================================== */

router.post("/auth/logout", async (req, res) => {
  const response = await logout(
    req.cookies[COOKIE_NAME]
  );

  clearSessionCookie(res);

  res.status(200).json(response);
});

/* ========================================
   BOOKER, CARETAKER, ADMIN AND SUPPORT APIs
======================================== */

for (const actionPath of actionPaths) {
  router.post(
    `/${actionPath}`,
    requireAuth,
    async (req, res) => {
      const token = req.cookies[COOKIE_NAME];

      ensure(
        typeof token === "string",
        "Please sign in.",
        401
      );

      const response = await executeAction(
        req.user.id,
        actionPath,
        req.body,
        tokenHash(token)
      );

      res.status(200).json(response);
    }
  );
}

/* ========================================
   EXPORT ROUTER
======================================== */

export default router;