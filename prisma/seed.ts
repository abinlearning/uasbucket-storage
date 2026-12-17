import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const DEFAULT_BUCKETS = [
  {
    name: "bucket-akademik",
    description: "Penyimpanan data mahasiswa",
    folders: ["Data_Mahasiswa", "Data_Nilai", "Kartu_Rencana_Studi", "Transkrip_Nilai"],
  },
  {
    name: "bucket-dosen",
    description: "Penyimpanan data dosen",
    folders: ["Data_Dosen", "RPS", "Materi_Pengajaran"],
  },
  {
    name: "bucket-materi",
    description: "Penyimpanan materi perkuliahan",
    folders: ["Cloud_Computing", "Basis_Data", "Pemrograman_Web"],
  },
  {
    name: "bucket-administrasi",
    description: "Dokumen administrasi",
    folders: ["Surat_Resmi", "Keuangan", "Jadwal_Akademik"],
  },
  {
    name: "bucket-arsip",
    description: "Penyimpanan arsip akademik",
    folders: ["Arsip_2024", "Arsip_2025", "Arsip_2026"],
  },
];

async function main() {
  for (const item of DEFAULT_BUCKETS) {
    const bucket = await prisma.bucket.upsert({
      where: { name: item.name },
      update: { description: item.description },
      create: {
        name: item.name,
        description: item.description,
      },
    });

    for (const folderName of item.folders) {
      const existing = await prisma.folder.findFirst({
        where: {
          bucketId: bucket.id,
          parentId: null,
          name: folderName,
        },
      });
      if (!existing) {
        await prisma.folder.create({
          data: {
            name: folderName,
            bucketId: bucket.id,
            parentId: null,
          },
        });
      }
    }
  }

  console.log("Seed selesai: 5 bucket wajib & struktur folder awal berhasil dibuat.");
}

main()
  .catch((err) => {
    console.error("Gagal menjalankan seed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
