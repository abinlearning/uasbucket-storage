import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { deleteFileObject } from "@/lib/storage";

async function collectDescendantFolderIds(rootFolderId: string): Promise<string[]> {
  const ids = [rootFolderId];
  let frontier = [rootFolderId];
  while (frontier.length > 0) {
    const children = await prisma.folder.findMany({
      where: { parentId: { in: frontier } },
      select: { id: true },
    });
    frontier = children.map((c) => c.id);
    ids.push(...frontier);
  }
  return ids;
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const folder = await prisma.folder.findUnique({ where: { id } });

    if (!folder) {
      return NextResponse.json({ error: "Folder tidak ditemukan." }, { status: 404 });
    }

    const allIds = await collectDescendantFolderIds(id);
    const files = await prisma.storedFile.findMany({
      where: { folderId: { in: allIds } },
      select: { storageType: true, blobUrl: true },
    });

    for (const file of files) {
      await deleteFileObject(file.storageType, file.blobUrl);
    }

    await prisma.folder.delete({ where: { id } });

    return NextResponse.json({ message: `Folder "${folder.name}" berhasil dihapus.` });
  } catch (error) {
    console.error("DELETE /api/folders/[id] error:", error);
    return NextResponse.json({ error: "Gagal menghapus folder." }, { status: 500 });
  }
}
