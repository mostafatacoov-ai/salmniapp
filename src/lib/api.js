import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import mongoose from "mongoose";
import { connectDB } from "./db";
import { getCurrentUser } from "./auth";

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message || code);
    this.status = status;
    this.code = code;
  }
}

export const notFound = () => new ApiError(404, "NOT_FOUND", "Not found");
export const forbidden = () => new ApiError(403, "FORBIDDEN", "You are not allowed to do this");

// API answers depend on who is asking: never let a shared cache (Hostinger's CDN)
// store one and hand it to someone else.
export function json(data, init) {
  const res = NextResponse.json(data, init);
  if (!res.headers.has("Cache-Control")) res.headers.set("Cache-Control", "private, no-store");
  return res;
}

// Wraps a route handler: connects to the database and turns errors into JSON responses
// of the form { error, code } that the UI can translate.
export function route(handler) {
  return async (request, context) => {
    try {
      await connectDB();
      return await handler(request, context);
    } catch (err) {
      if (err instanceof ApiError) {
        return json({ error: err.message, code: err.code }, { status: err.status });
      }
      if (err instanceof ZodError) {
        const issue = err.issues[0];
        const field = issue?.path?.join(".");
        return json(
          { error: field ? `${field}: ${issue.message}` : issue?.message || "Invalid input", code: "VALIDATION", field },
          { status: 400 }
        );
      }
      if (err?.code === 11000) {
        return json({ error: "Already exists", code: "DUPLICATE" }, { status: 409 });
      }
      if (err instanceof mongoose.Error.CastError) {
        return json({ error: "Not found", code: "NOT_FOUND" }, { status: 404 });
      }
      if (err instanceof mongoose.Error.ValidationError) {
        return json({ error: err.message, code: "VALIDATION" }, { status: 400 });
      }
      console.error("[api]", request.method, request.nextUrl?.pathname, err);
      return json({ error: "Server error", code: "SERVER" }, { status: 500 });
    }
  };
}

export async function requireApiUser(...roles) {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, "UNAUTHORIZED", "Please sign in");
  if (roles.length && !roles.includes(user.role)) throw forbidden();
  return user;
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    throw new ApiError(400, "VALIDATION", "Invalid JSON body");
  }
}

export function isObjectId(value) {
  return typeof value === "string" && mongoose.isValidObjectId(value) && /^[a-f\d]{24}$/i.test(value);
}
