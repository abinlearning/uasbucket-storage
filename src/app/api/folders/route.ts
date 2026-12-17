import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sanitizeFolderName } from "@/lib/format";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const bucketId = String(body?.bucketId ?? "");
    const parentId = body?.parentId ? String(body.parentId) : null;
    const name = sanitizeFolderName(String(body?.name ?? ""));

    if (!bucketId || !name) {
      return NextResponse.json(
        { error: "Bucket dan nama folder wajib diisi." },
        { status: 400 }
      );
    }

    const bucket = await prisma.bucket.findUnique({ where: { id: bucketId } });
    if (!bucket) {
      return NextResponse.json({ error: "Bucket tidak ditemukan." }, { status: 404 });
    }

    if (parentId) {
      const parent = await prisma.folder.findFirst({
        where: { id: parentId, bucketId },
      });
      if (!parent) {
        return NextResponse.json({ error: "Folder induk tidak ditemukan." }, { status: 404 });
      }
    }

    const duplicate = await prisma.folder.findFirst({
      where: { bucketId, parentId, name },
    });
    if (duplicate) {
      return NextResponse.json(
        { error: `Folder "${name}" sudah ada di lokasi ini.` },
        { status: 409 }
      );
    }

    const folder = await prisma.folder.create({
      data: { name, bucketId, parentId },
    });

    return NextResponse.json({ folder }, { status: 201 });
  } catch (error) {
    console.error("POST /api/folders error:", error);
    return NextResponse.json({ error: "Gagal membuat folder baru." }, { status: 500 });
  }
}
