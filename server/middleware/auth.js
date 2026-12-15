import "dotenv/config";

import {
  randomBytes,
  createHash,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";

import { promisify } from "node:util";
import { models, Session } from "../models/models.js";

const scrypt = promisify(scryptCallback);

export const COOKIE_NAME = "carebridge_session";

export class HttpError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

export function ensure(condition, message, status = 400) {
  if (!condition) {
    throw new HttpError(message, status);
  }
}

export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");

  const derivedKey = await scrypt(
    password,
    salt,
    64,
    { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }
  );

  return `${salt}:${derivedKey.toString("hex")}`;
}

export async function verifyPassword(password, savedHash) {
  if (typeof password !== "string" || password.length > 128) {
    return false;
  }

  const [salt, savedKey] = String(savedHash || "").split(":");

  if (!salt || !savedKey) return false;

  const expected = Buffer.from(savedKey, "hex");

  if (expected.length !== 64) return false;

  const actual = await scrypt(
    password,
    salt,
    64,
    { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }
  );

  return timingSafeEqual(expected, actual);
}

export function tokenHash(token) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId, session) {
  const token = randomBytes(32).toString("hex");

  const hours = Number(process.env.SESSION_HOURS || 24);

  ensure(
    Number.isFinite(hours) && hours > 0 && hours <= 168,
    "Invalid session configuration.",
    500
  );

  const expiresAt = new Date(
    Date.now() + hours * 60 * 60 * 1000
  );

  await Session.create([{
    tokenHash: tokenHash(token),
    userId,
    expiresAt,
  }], { session });

  return { token, expiresAt };
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure:
      process.env.NODE_ENV === "production" ||
      process.env.COOKIE_SECURE === "true",
    sameSite: "lax",
    path: "/",
  };
}

export function setSessionCookie(res, sessionData) {
  res.cookie(COOKIE_NAME, sessionData.token, {
    ...cookieOptions(),
    expires: sessionData.expiresAt,
  });
}

export function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
}

export async function revokeSession(token, session = null) {
  if (typeof token !== "string" || !token) return;

  await Session.deleteOne(
    { tokenHash: tokenHash(token) },
    { session }
  );
}

export async function authenticate(req, res, next) {
  req.user = null;

  const token = req.cookies?.[COOKIE_NAME];

  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
    return next();
  }

  const session = await Session.findOne({
    tokenHash: tokenHash(token),
    expiresAt: { $gt: new Date() },
  }).lean();

  if (!session) {
    clearSessionCookie(res);
    return next();
  }

  const user = await models.users.findOne({
    id: session.userId,
    status: "active",
  }).select("-_id -passwordHash").lean();

  if (!user) {
    clearSessionCookie(res);
    return next();
  }

  req.user = user;

  next();
}

export function requireAuth(req, res, next) {
  ensure(req.user, "Please sign in.", 401);
  next();
}