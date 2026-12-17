# Short 3D kartun: "Karyawan Ini Tolak Patungan Kado Bos, Satu Kantor Menyindir"

1. Generate `short/narasi.txt` di Google TTS (id-ID), simpan sebagai **`short/narasi.mp3`**.
2. Commit & push. Tab **Actions → render-short** jalan otomatis (atau Run workflow).
   20 job merender potongan video paralel, job `join` menggabungkan + memasang suara.
3. Unduh artifact **short-final** (mp4 1080x1920).

Tanpa `narasi.mp3`, video dirender bisu dengan perkiraan durasi.
Durasi adegan & caption otomatis menyesuaikan durasi mp3 (`ci/prepare.sh` menulis `short/timing.json`).

Tes lokal: `cd web && npm i`, lalu `node cartoon/make.mjs short/scene.js out/tes.png --at 1,5,20`
(Linux tanpa GPU: tambahkan `SOFTGL=1`).
