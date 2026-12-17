import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const bucketId = searchParams.get("bucketId") || "";
    const folderId = searchParams.get("folderId") || null;
    const query = (searchParams.get("q") || "").trim();
    const scope = searchParams.get("scope") || "bucket"; // "bucket" | "all"

    // Mode pencarian
    if (query.length > 0) {
      const fileWhere =
        scope === "all" || !bucketId
          ? { name: { contains: query, mode: "insensitive" as const } }
          : { bucketId, name: { contains: query, mode: "insensitive" as const } };

      const folderWhere =
        scope === "all" || !bucketId
          ? { name: { contains: query, mode: "insensitive" as const } }
          : { bucketId, name: { contains: query, mode: "insensitive" as const } };

      const [files, folders] = await Promise.all([
        prisma.storedFile.findMany({
          where: fileWhere,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            name: true,
            extension: true,
            mimeType: true,
            sizeBytes: true,
            bucketId: true,
            folderId: true,
            storageType: true,
            createdAt: true,
            bucket: { select: { name: true } },
            folder: { select: { name: true } },
          },
        }),
        prisma.folder.findMany({
          where: folderWhere,
          orderBy: { name: "asc" },
          include: {
            bucket: { select: { name: true } },
            _count: { select: { files: true, children: true } },
          },
        }),
      ]);

      return NextResponse.json({
        mode: "search",
        query,
        scope,
        folders: folders.map((f) => ({
          id: f.id,
          name: f.name,
          bucketId: f.bucketId,
          bucketName: f.bucket.name,
          parentId: f.parentId,
          fileCount: f._count.files,
          subfolderCount: f._count.children,
          createdAt: f.createdAt,
        })),
        files: files.map((f) => ({
          id: f.id,
          name: f.name,
          extension: f.extension,
          mimeType: f.mimeType,
          sizeBytes: f.sizeBytes,
          bucketId: f.bucketId,
          bucketName: f.bucket.name,
          folderId: f.folderId,
          folderName: f.folder?.name ?? null,
          storageType: f.storageType,
          createdAt: f.createdAt,
        })),
        breadcrumbs: [],
      });
    }

    if (!bucketId) {
      return NextResponse.json({ folders: [], files: [], breadcrumbs: [] });
    }

    const [folders, files] = await Promise.all([
      prisma.folder.findMany({
        where: { bucketId, parentId: folderId },
        orderBy: { name: "asc" },
        include: {
          _count: { select: { files: true, children: true } },
        },
      }),
      prisma.storedFile.findMany({
        where: { bucketId, folderId },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          extension: true,
          mimeType: true,
          sizeBytes: true,
          bucketId: true,
          folderId: true,
          storageType: true,
          createdAt: true,
          bucket: { select: { name: true } },
          folder: { select: { name: true } },
        },
      }),
    ]);

    // Bangun breadcrumb folder
    const breadcrumbs: { id: string; name: string }[] = [];
    let currentId = folderId;
    while (currentId) {
      const f = await prisma.folder.findUnique({
        where: { id: currentId },
        select: { id: true, name: true, parentId: true },
      });
      if (!f) break;
      breadcrumbs.unshift({ id: f.id, name: f.name });
      currentId = f.parentId;
    }

    return NextResponse.json({
      mode: "browse",
      query: "",
      scope,
      folders: folders.map((f) => ({
        id: f.id,
        name: f.name,
        bucketId: f.bucketId,
        parentId: f.parentId,
        fileCount: f._count.files,
        subfolderCount: f._count.children,
        createdAt: f.createdAt,
      })),
      files: files.map((f) => ({
        id: f.id,
        name: f.name,
        extension: f.extension,
        mimeType: f.mimeType,
        sizeBytes: f.sizeBytes,
        bucketId: f.bucketId,
        bucketName: f.bucket.name,
        folderId: f.folderId,
        folderName: f.folder?.name ?? null,
        storageType: f.storageType,
        createdAt: f.createdAt,
      })),
      breadcrumbs,
    });
  } catch (error) {
    console.error("GET /api/items error:", error);
    return NextResponse.json({ error: "Gagal memuat isi bucket." }, { status: 500 });
  }
}
