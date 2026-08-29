const { createClient } = require("@supabase/supabase-js");
const WebSocket = require("ws");
const path = require("path");
const crypto = require("crypto");
require("dotenv").config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
const bucketName = process.env.SUPABASE_BUCKET || "channel-assets";

if (!supabaseUrl || !supabaseKey) {
  console.warn("[supabaseStorage] Warning: SUPABASE_URL or SUPABASE_SERVICE_KEY is missing");
}

const supabase = createClient(supabaseUrl || "", supabaseKey || "", {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  },
  realtime: {
    transport: WebSocket
  }
});


/**
 * Uploads a file buffer to Supabase storage.
 * Path pattern: <clientId>/<assetType>/<uniqueFilename>
 */
async function uploadFileBuffer({ clientId, assetType, originalName, buffer, mimeType }) {
  const uniqueSuffix = crypto.randomBytes(6).toString("hex");
  const ext = path.extname(originalName || "");
  const base = path.basename(originalName || "file", ext).replace(/[^a-zA-Z0-9_-]/g, "_");
  const filename = `${base}_${uniqueSuffix}${ext}`;
  const filePath = `${clientId}/${assetType}/${filename}`;

  const { data, error } = await supabase.storage
    .from(bucketName)
    .upload(filePath, buffer, {
      contentType: mimeType || "application/octet-stream",
      upsert: true
    });

  if (error) {
    throw new Error(`Failed to upload to Supabase Storage: ${error.message}`);
  }

  return { filePath, filename };
}

/**
 * Deletes a file from Supabase storage by path.
 */
async function deleteFile(filePath) {
  if (!filePath) return;
  const { data, error } = await supabase.storage
    .from(bucketName)
    .remove([filePath]);

  if (error) {
    console.error(`[supabaseStorage] Failed to delete file ${filePath}:`, error.message);
  }
  return data;
}

/**
 * Generates a signed URL for reading a file back (defaults to 1 hour / 3600 seconds).
 */
async function getSignedUrl(filePath, expiresIn = 3600) {
  if (!filePath) return null;
  const { data, error } = await supabase.storage
    .from(bucketName)
    .createSignedUrl(filePath, expiresIn);

  if (error) {
    console.error(`[supabaseStorage] Failed to create signed URL for ${filePath}:`, error.message);
    return null;
  }

  return data?.signedUrl || null;
}

/**
 * Downloads file bytes from Supabase storage, returning a Buffer.
 */
async function downloadFileBuffer(filePath) {
  if (!filePath) return null;
  const { data, error } = await supabase.storage
    .from(bucketName)
    .download(filePath);

  if (error) {
    throw new Error(`Failed to download ${filePath} from Supabase Storage: ${error.message}`);
  }

  const arrayBuffer = await data.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

module.exports = {
  supabase,
  uploadFileBuffer,
  deleteFile,
  getSignedUrl,
  downloadFileBuffer,
  bucketName
};
