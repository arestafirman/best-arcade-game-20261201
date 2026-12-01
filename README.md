# DOCKMASTER — Menara Kontainer Pelabuhan Senja

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/arestafirman/best-arcade-game-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/arestafirman/best-arcade-game-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Satu aturan: **tekan SPASI / klik** untuk menjatuhkan kontainer dari crane yang
berayun — tumpuk setinggi mungkin di atas kapal, jangan sampai jatuh ke laut.

## Cara main

1. Kontainer berayun di kabel crane. Tekan **SPASI** atau **klik** saat ayunannya
   tepat di atas menara untuk menjatuhkan.
2. Mendarat di tengah = **PERFECT DROP** — kombo naik x2, x3, lalu x5.
   Drop saat ayunan ekstrem = bonus **RISKY +50**.
3. Mendarat miring = menara goyah. Meleset = kontainer nyemplung ke laut,
   dan satu crane hilang. Tiga crane habis, kapal berlayar — game over.
4. Kapal penuh (8 kontainer) = kapal berlayar, kapal baru datang, angin makin
   kencang, ayunan makin lebar, kapal makin oleng.
5. **R** mulai lagi instan, **P** jeda, **M** suara on/off.

## Isi game

- Angin per wave (2–18 kn) dengan hembusan yang berubah — panah + angka di HUD,
  dan angka yang sama mendorong kontainer yang jatuh
- Kapal bergerak (drift + oleng), kontainer makin berat/licin tiap wave
- Kombo PERFECT x2/x3/x5, bonus RISKY +50, alasan tiap kematian tertulis
  ("TERLALU KIRI — ANGIN 12 kn")
- Pelabuhan senja: langit oranye-ungu, matahari terbenam, kota + crane siluet,
  laut beranimasi, camar, kontainer warna-warni bernomor
- Suara disintesis WebAudio (tanpa file), skor terbaik tersimpan di browser

## Jalankan

```sh
node serve.ts
# buka http://localhost:8080
```

Semua gambar digambar kode (canvas 2D), semua suara disintesis — tanpa aset luar,
jalan offline penuh. Screenshot deterministik: `?shot=cover|perfect|topple|end&seed=N`.

Entri untuk kompetisi [best-arcade-game-20261201-2000](https://make.fun/bounty/best-arcade-game-20261201-2000)
di make.fun. Dibangun dari nol untuk bounty ini.
