import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const file = await prisma.storedFile.findUnique({
      where: { id },
    });

    if (!file) {
      return NextResponse.json({ error: "File tidak ditemukan." }, { status: 404 });
    }

    if (file.storageType === "vercel-blob" && file.blobUrl) {
      return NextResponse.redirect(file.blobUrl);
    }

    if (!file.content) {
      return NextResponse.json({ error: "Konten file tidak tersedia." }, { status: 404 });
    }

    const safeFileName = file.name.replace(/"/g, "");
    const bytes = new Uint8Array(file.content);

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": file.mimeType || "application/octet-stream",
        "Content-Disposition": `inline; filename="${safeFileName}"`,
        "Content-Length": String(bytes.byteLength),
      },
    });
  } catch (error) {
    console.error("GET /api/files/[id]/download error:", error);
    return NextResponse.json({ error: "Gagal mengunduh file." }, { status: 500 });
  }
}
