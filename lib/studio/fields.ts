// Field filter on /studio-proyek.
// ponytail: slug map in code; move to a studio_defs column if admins need to set it.
const GROUPS: Record<string, [label: string, slugs: string]> = {
  web: ["Web", "portofolio kuis-interaktif-web landing-page-umkm blog-pribadi-astro aplikasi-cuaca aplikasi-daftar-tugas ekstensi-browser-fokus api-catatan absensi-qr-code aplikasi-resep-vue dasbor-admin-react sistem-login-aman toko-online-laravel paket-npm-typescript aplikasi-chat-realtime mesin-pencari-dokumen platform-eksperimen-ab platform-saas-multi-tenant sistem-pesanan-terdistribusi booking-lapangan-nextjs inventaris-toko-angular pemendek-tautan-go toko-kopi-woocommerce game-fisika-dua-dimensi perencana-rute-antarkota"],
  mobile: ["Mobile dan desain", "catatan-keuangan-mobile studi-kasus-desain-aplikasi jurnal-kebiasaan-flutter pelacak-pengeluaran-dart"],
  data: ["Python dan data", "tebak-angka-python analisis-penjualan scraper-harga-buku prediksi-harga-rumah"],
  jaringan: ["Jaringan dan server", "rakit-pc-lab-sekolah rancang-ftth-perumahan hotspot-wifi-kafe jaringan-kantor-kecil lab-virtualisasi-proxmox pbx-kantor-asterisk vpn-kantor-cabang deploy-aplikasi-docker server-sekolah-debian monitoring-layanan"],
  keamanan: ["Keamanan siber", "audit-keamanan-aplikasi-web mini-siem-deteksi-serangan"],
  webgis: ["WebGIS", "peta-umkm-desa api-puskesmas-terdekat pelacakan-armada-realtime navigasi-ambulans-kota pipeline-peta-tematik-nasional"],
  ai: ["Kecerdasan artifisial", "chatbot-dokumen-rag asisten-agent-mcp"],
};
export const FIELDS = [...Object.entries(GROUPS).map(([key, [label]]) => ({ key, label })), { key: "lainnya", label: "Lainnya" }];
export const fieldOf = (slug: string) => Object.keys(GROUPS).find((k) => GROUPS[k][1].split(" ").includes(slug)) ?? "lainnya";
