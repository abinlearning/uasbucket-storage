import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { slugifyBucketName } from "@/lib/format";

export async function GET() {
  try {
    const buckets = await prisma.bucket.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        _count: {
          select: { files: true, folders: true },
        },
        files: {
          select: { sizeBytes: true },
        },
      },
    });

    let totalBytes = 0;
    const data = buckets.map((b) => {
      const usedBytes = b.files.reduce((sum, f) => sum + f.sizeBytes, 0);
      totalBytes += usedBytes;
      return {
        id: b.id,
        name: b.name,
        description: b.description,
        createdAt: b.createdAt,
        fileCount: b._count.files,
        folderCount: b._count.folders,
        usedBytes,
      };
    });

    return NextResponse.json({
      buckets: data,
      totalBytes,
      bucketCount: data.length,
    });
  } catch (error) {
    console.error("GET /api/buckets error:", error);
    return NextResponse.json({ error: "Gagal memuat daftar bucket." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const rawName = String(body?.name ?? "");
    const description = body?.description ? String(body.description).trim() : null;
    const name = slugifyBucketName(rawName);

    if (!name || name.length < 3) {
      return NextResponse.json(
        { error: "Nama bucket minimal 3 karakter (huruf kecil, angka, dan tanda hubung)." },
        { status: 400 }
      );
    }

    const exists = await prisma.bucket.findUnique({ where: { name } });
    if (exists) {
      return NextResponse.json({ error: `Bucket "${name}" sudah ada.` }, { status: 409 });
    }

    const bucket = await prisma.bucket.create({
      data: { name, description },
    });

    return NextResponse.json({ bucket }, { status: 201 });
  } catch (error) {
    console.error("POST /api/buckets error:", error);
    return NextResponse.json({ error: "Gagal membuat bucket baru." }, { status: 500 });
  }
}
