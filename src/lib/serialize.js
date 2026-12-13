// Turns Mongoose documents / lean objects (ObjectIds, Dates) into plain JSON-safe objects,
// so they can be passed from Server Components to Client Components.
export function toPlain(value) {
  if (value == null) return value;
  return JSON.parse(JSON.stringify(value));
}

export function idOf(value) {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (value._id) return String(value._id);
  return String(value);
}

export function sameId(a, b) {
  const x = idOf(a);
  const y = idOf(b);
  return Boolean(x && y && x === y);
}
