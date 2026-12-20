// Builds the story overlay's binder parts from the full album artwork:
//   album-page-paper(-dark).webp  the blank page, clear of the spine, rings and eyelets
//   album-ring(-dark).webp        one chrome ring on a transparent background: eyelet, tube across
//                                 the gap between the pages, eyelet
// Usage: node scripts/build-album-page.cjs
const sharp = require("sharp");
const path = require("path");

const dir = path.join(__dirname, "../src/assets/image");
const SOURCES = [
  ["HD Album story bg memento.webp", ""],
  ["HD Album story bg memento dark.webp", "-dark"],
];
// Source geometry (1536×1024). The middle ring faces the camera squarely.
const RING_Y = 453; // tube centre row of the middle ring
const TUBE = [442, 466]; // tube rows, edges included
const EYELET = { x: 278, r: 23.5 }; // right eyelet centre and outer radius
const SEAM = 242; // where the front page starts once the spine is gone
const HALF = 320 - SEAM; // half-ring width, seam to past the eyelet
const GAP = 10; // tube length across the gap between the pages
const TOP = RING_Y - 40, ROWS = 84;
// The ring's thickness: tube and eyelets shrink by this much, its length stays the same
// so it still crosses from the page behind to the front page.
const THIN = 0.62;

async function build(file, suffix) {
  const { data, info } = await sharp(path.join(dir, file)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const SW = info.width;
  const px = (x, y) => [0, 1, 2].map((c) => data[(y * SW + x) * 3 + c]);
  const lum = (p) => 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2];

  // The page: plain paper right of the eyelets, short of the rounded corner.
  await sharp(path.join(dir, file)).extract({ left: 330, top: 0, width: 1150, height: 1024 })
    .webp({ quality: suffix ? 84 : 90 }).toFile(path.join(dir, `album-page-paper${suffix}.webp`));

  // Right half of the ring, seam to eyelet. Near the seam the tube still reflects the leather
  // as a dark lens; a straight tube only shades vertically, so each row takes the clean tube
  // colour just past the lens tip.
  const half = [];
  for (let y = 0; y < ROWS; y++) {
    const sy = TOP + y;
    const row = [];
    for (let x = 0; x < HALF; x++) row.push(px(SEAM + x, sy));
    if (sy >= TUBE[0] && sy <= TUBE[1]) {
      let tip = -1;
      for (let x = 22; x >= 0; x--) if (lum(row[x]) < 150 && lum(row[Math.max(0, x - 1)]) < 150) { tip = x; break; }
      if (tip >= 0) for (let x = 0; x < tip + 3; x++) row[x] = row[tip + 3];
    }
    half.push(row);
  }

  const W = HALF * 2 + GAP, cx = W / 2;
  const tubeTop = TUBE[0] - TOP, tubeBottom = TUBE[1] - TOP;
  const eyeY = RING_Y - TOP + 2, eyeDx = HALF + GAP / 2 - (HALF - (EYELET.x - SEAM)) - 0; // centre to eyelet centre
  const out = Buffer.alloc(W * ROWS * 4);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < W; x++) {
      // Mirror the right half to the left; the gap repeats the tube's first column.
      const hx = x < HALF ? HALF - 1 - x : x < HALF + GAP ? 0 : x - HALF - GAP;
      let [r, g, b] = half[y][hx];
      const dx = x + 0.5 - cx;
      // Chrome: a long dark reflection along the tube, tapering towards the eyelets.
      if (y >= tubeTop && y <= tubeBottom) {
        const lensA = eyeDx - 12, lensB = 5.5, lensY = (tubeTop + tubeBottom) / 2 + 1;
        const d = Math.hypot(dx / lensA, (y + 0.5 - lensY) / lensB);
        const k = d < 1 ? Math.min(1, (1 - d) * 4) : 0; // soft edge
        const v = 0.16 + 0.22 * Math.abs(y + 0.5 - lensY) / lensB; // darker through the middle
        const f = 1 - k * (1 - v);
        [r, g, b] = [r * f, g * f, b * f];
        // a bright rim along the lens's upper edge
        const rim = d > 0.92 && d < 1.12 && y + 0.5 < lensY ? 0.35 : 0;
        [r, g, b] = [r + (255 - r) * rim, g + (255 - g) * rim, b + (255 - b) * rim];
      }
      // Shape: two eyelets joined by the tube.
      const inTube = Math.abs(dx) <= eyeDx ? Math.min(1, Math.min(y + 1 - tubeTop, tubeBottom + 1 - y)) : 0;
      const de = Math.hypot(Math.abs(dx) - eyeDx, y + 0.5 - eyeY);
      const inEye = Math.min(1, Math.max(0, EYELET.r - de + 0.5));
      const a = Math.max(0, Math.min(1, Math.max(inTube, inEye)));
      const o = (y * W + x) * 4;
      out[o] = Math.round(Math.min(255, r)); out[o + 1] = Math.round(Math.min(255, g)); out[o + 2] = Math.round(Math.min(255, b));
      out[o + 3] = Math.round(a * 255);
    }
  }
  const thin = thinRing(out, W, { cx, eyeDx, eyeY: eyeY + 0.5, tubeY: (tubeTop + tubeBottom + 1) / 2 });
  await sharp(thin.data, { raw: { width: W, height: thin.rows, channels: 4 } })
    .webp({ quality: 92, alphaQuality: 100 }).toFile(path.join(dir, `album-ring${suffix}.webp`));
  return [W, thin.rows];
}

// Redraws the ring THIN times as thick. Eyelets shrink about their centres and stay where
// they are; the tube between them loses height and stretches to meet them.
function thinRing(src, W, { cx, eyeDx, eyeY, tubeY }) {
  const rows = 2 * Math.ceil(EYELET.r * THIN + 4);
  const cy = rows / 2;
  const sample = (x, y) => {
    // Bilinear, premultiplied, transparent outside the source.
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const acc = [0, 0, 0, 0];
    for (const [dx, dy, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
      const sx = x0 + dx, sy = y0 + dy;
      if (sx < 0 || sy < 0 || sx >= W || sy >= ROWS || !w) continue;
      const o = (sy * W + sx) * 4, a = src[o + 3] / 255;
      acc[0] += src[o] * a * w; acc[1] += src[o + 1] * a * w; acc[2] += src[o + 2] * a * w; acc[3] += a * w;
    }
    return acc;
  };
  // The visible tube runs between the eyelets' edges. Map it onto the source's visible
  // tube so its ends and reflection keep their proportions as the eyelets shrink.
  const tubeEnd = eyeDx - EYELET.r * THIN + 1;
  const stretch = (eyeDx - EYELET.r + 1) / tubeEnd;
  const data = Buffer.alloc(W * rows * 4);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < W; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, side = Math.sign(dx) || 1;
      const inEye = Math.hypot(Math.abs(dx) - eyeDx, dy) <= EYELET.r * THIN + 1;
      const p = inEye
        ? sample(cx + side * (eyeDx + (Math.abs(dx) - eyeDx) / THIN) - 0.5, eyeY + dy / THIN - 0.5)
        : Math.abs(dx) <= tubeEnd ? sample(cx + dx * stretch - 0.5, tubeY + dy / THIN - 0.5) : [0, 0, 0, 0];
      const o = (y * W + x) * 4, a = p[3];
      if (a > 0) for (let c = 0; c < 3; c++) data[o + c] = Math.round(Math.min(255, p[c] / a));
      data[o + 3] = Math.round(Math.min(1, a) * 255);
    }
  }
  return { data, rows };
}

(async () => {
  for (const [file, suffix] of SOURCES) console.log(suffix || "light", await build(file, suffix));
})();
