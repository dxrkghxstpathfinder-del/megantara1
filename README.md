# LensaAudiens — Sistem Perencanaan dan Evaluasi Kampanye Digital Berbasis Segmentasi Audiens

Aplikasi web full-stack untuk merencanakan kampanye digital, mengumpulkan dan memvalidasi data audiens, melakukan segmentasi dan profiling audiens, menyusun serta mengonfirmasi strategi pesan & media, memantau Engagement Rate (ER), melakukan optimasi, dan mengekspor laporan evaluasi dalam format PDF.

## Teknologi yang Digunakan
- **Frontend**: React 19 + TypeScript + Tailwind CSS v4 + Recharts + Lucide React + jsPDF
- **Backend Server**: Express (`server.ts`) dengan dukungan opsional `@google/genai` (`gemini-4-hydrogen`)
- **Database & Autentikasi**: Firebase Cloud Firestore & Firebase Authentication

## Cara Instalasi dan Menjalankan Aplikasi
1. Pasang seluruh dependensi:
   ```bash
   npm install
   ```
2. Jalankan server pengembangan (Express + Vite pada port 3000):
   ```bash
   npm run dev
   ```
3. Untuk build produksi:
   ```bash
   npm run build
   npm start
   ```

## Konfigurasi Firebase & Aturan Keamanan
1. Konfigurasi proyek Firebase disimpan pada `firebase-applet-config.json`.
2. Aturan keamanan database berada di `firestore.rules` (mengisolasi akses setiap koleksi hanya untuk `ownerId == request.auth.uid` serta memvalidasi kepemilikan `campaignId`).
3. **Catatan Login Email & Password**: Secara bawaan, Google Sign-In aktif otomatis. Untuk mengaktifkan pendaftaran dan login Email/Password pada Firebase Auth, buka **Firebase Console → Authentication → Sign-in method** lalu aktifkan provider **Email/Password**. Anda juga dapat langsung menggunakan **Masuk dengan Akun Google** atau **Mode Demo Lokal**.

## Konfigurasi API AI (Opsional)
- Modul analisis AI berjalan di sisi server (`/api/ai/analyze-audience` dan `/api/ai/recommend-strategy`) dan menggunakan variabel lingkungan `GEMINI_API_KEY`.
- Jika `GEMINI_API_KEY` belum diisi pada Secrets/Environment, sistem secara jujur menampilkan mode **Mesin Aturan Deterministik** dan seluruh fitur validasi, segmentasi, serta strategi tetap berfungsi penuh.
