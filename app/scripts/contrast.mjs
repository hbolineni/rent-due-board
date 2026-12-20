// Computes WCAG 2.x contrast ratios for every text/background pair used on the board.
// Run: node scripts/contrast.mjs

const pairs = [
  { use: "Header total, brand, stat chips (white on primary)", fg: "#FFFFFF", bg: "#0B4F4A" },
  { use: "Header total label, clock, meta (on-primary-soft on primary)", fg: "#E6EFEC", bg: "#0B4F4A" },
  { use: "Refresh button text (primary-dark on white)", fg: "#083B37", bg: "#FFFFFF" },
  { use: "Primary button text (white on primary)", fg: "#FFFFFF", bg: "#0B4F4A" },
  { use: "Primary button hover (white on primary-dark)", fg: "#FFFFFF", bg: "#083B37" },
  { use: "Body text (ink on neutral)", fg: "#16181A", bg: "#F6F3EC" },
  { use: "Muted text (muted on neutral)", fg: "#575D61", bg: "#F6F3EC" },
  { use: "Muted text on cards (muted on white)", fg: "#575D61", bg: "#FFFFFF" },
  { use: "Card body text (ink on white)", fg: "#16181A", bg: "#FFFFFF" },
  { use: "Phone link (primary-dark on white)", fg: "#083B37", bg: "#FFFFFF" },
  { use: "Flat chip + stage chip (primary-dark on neutral)", fg: "#083B37", bg: "#F6F3EC" },
  { use: "Stage detail text (primary-dark on white)", fg: "#083B37", bg: "#FFFFFF" },
  { use: "Paid pill (paid-fg on paid-bg)", fg: "#14532D", bg: "#E3F2E7" },
  { use: "Part paid pill + setup tag (part-fg on part-bg)", fg: "#6B4A00", bg: "#FCEFD2" },
  { use: "Not paid pill + connection-problem tag (due-fg on due-bg)", fg: "#8F1D1D", bg: "#FBE5E4" },
  { use: "Invalid pill + no-rows tag (invalid-fg on invalid-bg)", fg: "#3F4346", bg: "#E8E6E1" },
  { use: "Invalid row note (due-fg on white)", fg: "#8F1D1D", bg: "#FFFFFF" },
  { use: "Input text (ink on white)", fg: "#16181A", bg: "#FFFFFF" },
];

function srgb(channel) {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function luminance(hex) {
  const v = hex.replace("#", "");
  return 0.2126 * srgb(parseInt(v.slice(0, 2), 16)) + 0.7152 * srgb(parseInt(v.slice(2, 4), 16)) + 0.0722 * srgb(parseInt(v.slice(4, 6), 16));
}

function ratio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

let failed = 0;
for (const p of pairs) {
  const r = ratio(p.fg, p.bg);
  const pass = r >= 4.5;
  if (!pass) failed += 1;
  console.log(`${pass ? "PASS" : "FAIL"} ${r.toFixed(2)}:1 (need 4.5:1) — ${p.use} [${p.fg} on ${p.bg}]`);
}
console.log(`\n${pairs.length - failed}/${pairs.length} pairs pass WCAG AA.`);
process.exit(failed ? 1 : 0);
