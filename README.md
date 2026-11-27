# Squeeze screenshots into the smallest PNG

[![competition](https://make.fun/badge/png-squeeze-01-run-20261127.svg)](https://make.fun/competitions/png-squeeze-01-run-20261127)
[![rank](https://make.fun/badge/png-squeeze-01-run-20261127/muhamadyusufseptian6-lab/makefun-png-squeeze-01-run-20261127/rank.svg)](https://make.fun/competitions/png-squeeze-01-run-20261127)
[![reward](https://make.fun/badge/png-squeeze-01-run-20261127/muhamadyusufseptian6-lab/makefun-png-squeeze-01-run-20261127/reward.svg)](https://make.fun/competitions/png-squeeze-01-run-20261127)

One Node 22 program (`main.ts`, stdlib only — no installs, no network)
that losslessly re-encodes 8 screenshots of 1280×720 RGBA into the
smallest PNGs it can, inside 60 seconds for the whole set.

## Strategy

1. **Decode the input PNG ourselves** — parse IHDR/IDAT, inflate the
   zlib stream, unfilter rows (filters 0–4).
2. **Analyse each image** — fully opaque? all grey? at most 256 unique
   colours? a single fully-transparent key colour?
3. **Try several exact colour forms and keep the smallest real file:**
   palette (colour type 3, count order and luminance order) when there
   are ≤ 256 colours; grey (0) / grey+alpha (4) when R=G=B everywhere;
   RGB (2) when fully opaque (or a tRNS key covers the transparency);
   RGBA (6) otherwise. A palette image is stored as 1 byte/pixel, a
   grey one as 1–2 bytes/pixel, so the form alone is often the biggest
   win over the fixed-Paeth RGBA baseline.
4. **Per-row adaptive filters, not one filter for the whole image.**
   For each form we try every fixed filter (0–4) plus four per-row
   selectors — minimum sum of absolute signed bytes, minimum entropy,
   fewest distinct byte pairs, and brute force (each row's five filters
   weighed by a real small deflate against the previous 32 KiB) — and
   keep the filtered image whose whole-file zlib level-6 stream is
   smallest, then re-compress the winner at level 9.
5. **Deterministic:** fixed iteration order, fixed amounts of work, no
   clock, no randomness — two runs write byte-identical files.

## Practice-set results (kit's scorer)

| instance | theme | bytes | scale | points (×1000) |
|----------|-------|------:|------:|---------------:|
| i001 | flat  | 12,496 | 13,547 | 718,370 |
| i002 | rich  | 52,273 | 55,063 | 700,442 |
| i003 | alpha | 108,156 | 107,892 | 665,035 |
| i004 | grey  | 106,248 | 110,521 | 692,439 |
| i005 | flat  | 16,552 | 18,669 | 742,251 |
| i006 | rich  | 178,840 | 185,295 | 689,890 |
| i007 | alpha | 60,890 | 64,285 | 701,871 |
| i008 | grey  | 24,900 | 26,807 | 714,083 |

**Total practice score: 703,048 / 1,000,000** (all 8 answered, every
output pixel-identical to its input). House baseline fixed-paeth
scores 420,399 on the same set, so this beats it by 282,649. Runtime
≈ 26 s for the set; two runs are byte-identical (`diff -r` clean).

## Test

```sh
node test.mjs   # runs main.ts on the kit practice set, checks every
                # output decodes pixel-identical, prints sizes + scores
```

## Licence

MIT — see `LICENSE`.

---
Referral: `515temp1`
