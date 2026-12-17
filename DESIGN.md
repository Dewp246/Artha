# DESIGN.md

## Identity
Nama produk: Artha
Tagline: "Artha — Financial Tracker untuk pengelolaan keuangan pribadi yang rapi, aman, dan mudah digunakan"
Persona: individukeras, orang umum yang perlu mengatur gaji dan pengeluaran harian
Tujuan landing: mengarahkan user untuk mencoba aplikasi (login/register) dari halaman landing

## Personality
Tenang, bersih, minimalis, profesional. Fokus pada kejelasan angka dan kemudahan bukan hype.

## Palette (ikuti tema aplikasi Artha yang ada)
Mengacu pada design tokens di style.css:
- Canvas/Background: #f8fafc dengan subtle radial gradient
- Card surfaces: #ffffff
- Borders: #e2e8f0 / #cbd5e1
- Text: #0f172a, #475569, #64748b
- Accent: #06b6d4 (primary-teal), #0ea5e9 (secondary-blue), #10b981 (income-green), #f59e0b (amber), #ef4444 (expense-red)
- Muted: #f1f5f9
- Shadows: subtle (0 1px 3px rgba(15,23,42,0.05) dst)

## Typography
- Font family: Inter, Outfit (serupa dengan yang digunakan index.html)
- Heading (Outfit): 500/600/700/800
- Body/UI (Inter): 400/500/600/700
- Fokus pada keterbacaan, hierarki jelas

## Visual direction
- Style: minimal fintech, Stripe/Vercel-like dengan sentuhan minimal (bukan glassmorphism berlebihan)
- Warna dominan netral + 1 aksen (#06b6d4)
- Komponen bersih, border radius konsisten, spacing terstruktur
- Hindari glow, blob, sparkle, pill berlebihan, emoji, arrow dekoratif
- Prioritas mobile-first, responsif

## Dials (liveliness)
ENERGY: 1
RHYTHM: 2
MOTION: 1

## Layout approach
Hero singkat: headline jelas, subheadline relevan, CTA "Mulai Sekarang" / "Coba Gratis" mengarah ke aplikasi.
Fitur kunci: Dashboard, Transaksi, Anggaran, Laporan PDF/PWA, Keamanan Supabase+RLS
FAQ minimal atau cukup tidak ada jika tak perlu. Footer minimal.

## Usage notes
Gunakan struktur HTML/CSS/JS vanilla (tanpa framework) konsisten dengan style.css & js/ yang ada.
Jangan ubah core app (js/modules, js/state.js) — cukup tambahkan landing.html (dan pertimbangkan menggantikan index.html sesuai pilihan user).
Perhatikan aksesibilitas: kontras cukup, keyboard navigable, focus visible.
