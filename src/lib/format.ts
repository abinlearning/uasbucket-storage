export const ALLOWED_EXTENSIONS = ["pdf", "docx", "xlsx", "jpg"] as const;

export const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB aman untuk serverless Vercel

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, index);
  return `${value % 1 === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[index]}`;
}

export function slugifyBucketName(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function sanitizeFolderName(input: string): string {
  return input.trim().replace(/[\/\\:*?"<>|]+/g, "_");
}

export function getExtension(filename: string): string {
  const parts = filename.split(".");
  if (parts.length < 2) return "";
  const ext = parts.pop()!.toLowerCase();
  if (ext === "jpeg") return "jpg";
  return ext;
}

export function isAllowedExtension(ext: string): boolean {
  return (ALLOWED_EXTENSIONS as readonly string[]).includes(ext.toLowerCase());
}

export function getMimeType(ext: string, fallback?: string): string {
  switch (ext.toLowerCase()) {
    case "pdf":
      return "application/pdf";
    case "docx":
      return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    case "xlsx":
      return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    case "jpg":
      return "image/jpeg";
    default:
      return fallback || "application/octet-stream";
  }
}
