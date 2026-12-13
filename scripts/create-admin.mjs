// Create an administrator, or reset an existing user's password and make them an active admin.
//
//   npm run create-admin -- --email you@example.com --name "Your Name" --password "a-strong-password"
//
// Normally you don't need this: open /ar/setup (or /en/setup) on a fresh install to create the
// first admin from the browser. Use this script if you are locked out.
import bcrypt from "bcryptjs";
import { connect, disconnect, parseArgs } from "./_shared.mjs";
import User from "../src/lib/models/User.js";

const args = parseArgs();
const email = String(args.email || "").trim().toLowerCase();
const password = String(args.password || "");
const name = String(args.name || "").trim();

if (!email || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8) {
  console.error('Usage: npm run create-admin -- --email you@example.com --name "Your Name" --password "at-least-8-chars"');
  process.exit(1);
}

try {
  const dbName = await connect();
  const passwordHash = await bcrypt.hash(password, 10);
  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = "ADMIN";
    existing.isActive = true;
    existing.passwordHash = passwordHash;
    if (name) existing.name = name;
    await existing.save();
    console.log(`Updated ${email}: now an active ADMIN with the new password (database "${dbName}").`);
  } else {
    await User.create({ email, name: name || email.split("@")[0], role: "ADMIN", passwordHash, isActive: true });
    console.log(`Created ADMIN ${email} (database "${dbName}").`);
  }
} catch (err) {
  console.error("Failed:", err.message);
  process.exitCode = 1;
} finally {
  await disconnect();
}
