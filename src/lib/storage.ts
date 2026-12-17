import { del, put } from "@vercel/blob";

export const hasBlobToken = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());

export async function uploadFileObject(params: {
  bucketName: string;
  folderPath: string;
  fileName: string;
  buffer: Buffer;
  contentType: string;
}): Promise<{ storageType: "vercel-blob" | "db"; blobUrl: string | null; content: Buffer | null }> {
  if (hasBlobToken()) {
    const cleanPath = [params.bucketName, params.folderPath, params.fileName]
      .filter(Boolean)
      .join("/")
      .replace(/\/+/g, "/");

    const blob = await put(cleanPath, params.buffer, {
      access: "public",
      contentType: params.contentType,
      addRandomSuffix: true,
    });

    return {
      storageType: "vercel-blob",
      blobUrl: blob.url,
      content: null,
    };
  }

  // Fallback otomatis: simpan persisten di PostgreSQL (kolom Bytes)
  return {
    storageType: "db",
    blobUrl: null,
    content: params.buffer,
  };
}

export async function deleteFileObject(storageType: string, blobUrl: string | null) {
  if (storageType === "vercel-blob" && blobUrl && hasBlobToken()) {
    try {
      await del(blobUrl);
    } catch {
      // Abaikan jika blob sudah terhapus di cloud
    }
  }
}
