import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { deleteFileObject } from "@/lib/storage";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const file = await prisma.storedFile.findUnique({
      where: { id },
      select: { id: true, name: true, storageType: true, blobUrl: true },
    });

    if (!file) {
      return NextResponse.json({ error: "File tidak ditemukan." }, { status: 404 });
    }

    await deleteFileObject(file.storageType, file.blobUrl);
    await prisma.storedFile.delete({ where: { id } });

    return NextResponse.json({ message: `File "${file.name}" berhasil dihapus.` });
  } catch (error) {
    console.error("DELETE /api/files/[id] error:", error);
    return NextResponse.json({ error: "Gagal menghapus file." }, { status: 500 });
  }
}
