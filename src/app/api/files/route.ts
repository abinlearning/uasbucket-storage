import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getExtension,
  getMimeType,
  isAllowedExtension,
  MAX_FILE_SIZE_BYTES,
} from "@/lib/format";
import { uploadFileObject } from "@/lib/storage";

async function buildFolderPath(folderId: string | null): Promise<string> {
  const segments: string[] = [];
  let currentId = folderId;
  while (currentId) {
    const folder = await prisma.folder.findUnique({
      where: { id: currentId },
      select: { name: true, parentId: true },
    });
    if (!folder) break;
    segments.unshift(folder.name);
    currentId = folder.parentId;
  }
  return segments.join("/");
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const bucketId = String(formData.get("bucketId") ?? "");
    const folderIdRaw = formData.get("folderId");
    const folderId = folderIdRaw && String(folderIdRaw).trim() !== "" ? String(folderIdRaw) : null;
    const files = formData.getAll("files") as File[];

    if (!bucketId) {
      return NextResponse.json({ error: "Bucket wajib dipilih." }, { status: 400 });
    }
    if (!files || files.length === 0) {
      return NextResponse.json({ error: "Pilih minimal 1 file untuk diunggah." }, { status: 400 });
    }

    const bucket = await prisma.bucket.findUnique({ where: { id: bucketId } });
    if (!bucket) {
      return NextResponse.json({ error: "Bucket tidak ditemukan." }, { status: 404 });
    }

    if (folderId) {
      const folder = await prisma.folder.findFirst({ where: { id: folderId, bucketId } });
      if (!folder) {
        return NextResponse.json({ error: "Folder tujuan tidak ditemukan." }, { status: 404 });
      }
    }

    const folderPath = await buildFolderPath(folderId);
    const uploaded = [];
    const errors: string[] = [];

    for (const file of files) {
      if (!(file instanceof File)) continue;
      const ext = getExtension(file.name);

      if (!isAllowedExtension(ext)) {
        errors.push(`"${file.name}" ditolak (hanya PDF, DOCX, XLSX, atau JPG).`);
        continue;
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        errors.push(`"${file.name}" melebihi batas ukuran 4 MB.`);
        continue;
      }

      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const mimeType = getMimeType(ext, file.type);

      const stored = await uploadFileObject({
        bucketName: bucket.name,
        folderPath,
        fileName: file.name,
        buffer,
        contentType: mimeType,
      });

      const created = await prisma.storedFile.create({
        data: {
          name: file.name,
          extension: ext,
          mimeType,
          sizeBytes: file.size,
          bucketId,
          folderId,
          storageType: stored.storageType,
          blobUrl: stored.blobUrl,
          content: stored.content ? new Uint8Array(stored.content) : null,
        },
        select: {
          id: true,
          name: true,
          extension: true,
          mimeType: true,
          sizeBytes: true,
          bucketId: true,
          folderId: true,
          storageType: true,
          blobUrl: true,
          createdAt: true,
        },
      });

      uploaded.push(created);
    }

    if (uploaded.length === 0 && errors.length > 0) {
      return NextResponse.json({ error: errors.join(" ") }, { status: 400 });
    }

    return NextResponse.json({ uploaded, errors }, { status: 201 });
  } catch (error) {
    console.error("POST /api/files error:", error);
    return NextResponse.json({ error: "Gagal mengunggah file." }, { status: 500 });
  }
}
