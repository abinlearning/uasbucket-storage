import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { deleteFileObject } from "@/lib/storage";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const bucket = await prisma.bucket.findUnique({
      where: { id },
      include: {
        files: {
          select: { id: true, storageType: true, blobUrl: true },
        },
      },
    });

    if (!bucket) {
      return NextResponse.json({ error: "Bucket tidak ditemukan." }, { status: 404 });
    }

    for (const file of bucket.files) {
      await deleteFileObject(file.storageType, file.blobUrl);
    }

    await prisma.bucket.delete({ where: { id } });

    return NextResponse.json({ message: `Bucket "${bucket.name}" berhasil dihapus.` });
  } catch (error) {
    console.error("DELETE /api/buckets/[id] error:", error);
    return NextResponse.json({ error: "Gagal menghapus bucket." }, { status: 500 });
  }
}
