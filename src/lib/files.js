import "server-only";
import { Readable } from "node:stream";
import mongoose from "mongoose";
import { ApiError } from "./api";

// Files (contracts, inspection photos) are stored inside MongoDB with GridFS.
// They survive redeploys and need no extra storage service.
function bucket() {
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: "files" });
}

function cleanName(name) {
  const base = String(name || "file").split(/[\\/]/).pop();
  return base.replace(/[^\p{L}\p{N}._ -]+/gu, "_").slice(0, 120) || "file";
}

export function checkFile(file, { types, maxBytes }) {
  if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") {
    throw new ApiError(400, "VALIDATION", "No file uploaded");
  }
  if (!types.includes(file.type)) throw new ApiError(400, "FILE_TYPE", "This file type is not allowed");
  if (file.size > maxBytes) throw new ApiError(400, "FILE_TOO_LARGE", "File is too large");
  if (file.size === 0) throw new ApiError(400, "VALIDATION", "File is empty");
}

function hasValidSignature(buffer, type) {
  if (!buffer || buffer.length < 12) return false;
  switch (type) {
    case "application/pdf":
      return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
    case "image/jpeg":
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case "image/png":
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );
    case "image/webp":
      return buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP";
    case "image/heic":
    case "image/heif":
      return buffer.subarray(4, 8).toString("ascii") === "ftyp";
    default:
      return false;
  }
}

export async function saveFile(file, metadata = {}) {
  const buffer = Buffer.from(await file.arrayBuffer());
  if (!hasValidSignature(buffer, file.type)) {
    throw new ApiError(400, "FILE_TYPE", "File contents do not match the declared file type");
  }
  const name = cleanName(file.name);
  const upload = bucket().openUploadStream(name, {
    metadata: { ...metadata, contentType: file.type, size: buffer.length },
  });
  await new Promise((resolve, reject) => {
    upload.once("error", reject);
    upload.once("finish", resolve);
    upload.end(buffer);
  });
  return { fileId: upload.id, name, contentType: file.type };
}

export async function findFile(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  const files = await bucket()
    .find({ _id: new mongoose.Types.ObjectId(String(id)) })
    .limit(1)
    .toArray();
  return files[0] || null;
}

export function fileStream(id) {
  const stream = bucket().openDownloadStream(new mongoose.Types.ObjectId(String(id)));
  return Readable.toWeb(stream);
}

// Hands a project request's contract over to the project created from it.
export async function moveFileToProject(fileId, projectId) {
  await mongoose.connection.db.collection("files.files").updateOne(
    { _id: new mongoose.Types.ObjectId(String(fileId)) },
    { $set: { "metadata.projectId": projectId, "metadata.kind": "contract" }, $unset: { "metadata.requestId": 1 } }
  );
}

export async function deleteFiles(ids) {
  const b = bucket();
  for (const id of ids.filter(Boolean)) {
    try {
      await b.delete(new mongoose.Types.ObjectId(String(id)));
    } catch {
      // already gone
    }
  }
}
