#!/usr/bin/env node
/**
 * Identity check: contrast, and distance from every past site.
 *
 *   npm run identity
 *
 * Reads the IDENTITY block of src/styles/global.css and identityStatus in
 * src/data/site.ts.
 *
 * Always enforced:
 *   - every text token >= 4.5:1 on --color-ground and --color-surface
 *   - --color-rule-strong >= 3:1 on both (input borders are UI components)
 *   - --color-accent >= 3:1 on --color-ground (graphics minimum); a warning
 *     when it is under 4.5:1, because then it must never carry body text
 *
 * Enforced once identityStatus is "defined" (a warning while "starter"):
 *   - the accent must not sit within ACCENT_DELTA of any past site's accent
 *   - ground + text + accent must not ALL sit within PALETTE_DELTA of a past
 *     site's roles (same palette, lightly retouched)
 *   - the display font must not be a past site's display font
 *   - the identity tokens must have moved off the starter values
 *
 * Distance is CIEDE2000 (dE00): ~2 is a just-noticeable difference; under 10
 * reads as "the same colour, adjusted".
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(resolve(ROOT, p), "utf8");

const ACCENT_DELTA = 12;
const PALETTE_DELTA = 10;

/** The starter look. Moving off it is part of defining the identity. */
const STARTER = { ground: "#f4f4f2", text: "#1c1c1c", accent: "#3d3d3d" };

// ---------------------------------------------------------------- parsing --

const css = read("src/styles/global.css");
const block = css.match(/IDENTITY:BEGIN([\s\S]*?)IDENTITY:END/);
if (!block) fail(["src/styles/global.css has no IDENTITY:BEGIN ... IDENTITY:END block."]);

const token = (name) => {
  const m = block[1].match(new RegExp(`--${name}:\\s*([^;]+);`));
  return m ? m[1].trim() : null;
};

const status = (read("src/data/site.ts").match(/identityStatus:\s*"(\w+)"/) ?? [])[1] ?? "starter";
const registry = JSON.parse(read("docs/past-sites/registry.json"));

const firstFamily = (stack) =>
  (stack ?? "").split(",")[0].trim().replace(/^["']|["']$/g, "").toLowerCase();

// ------------------------------------------------------------------ colour --

function hexToRgb(hex) {
  let h = hex.trim().replace("#", "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

const linear = (c) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

const luminance = ([r, g, b]) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

function toLab([r, g, b]) {
  const [R, G, B] = [r, g, b].map(linear);
  const x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  const y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  const z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

/** CIEDE2000. */
function deltaE(rgb1, rgb2) {
  const [L1, a1, b1] = toLab(rgb1);
  const [L2, a2, b2] = toLab(rgb2);
  const rad = Math.PI / 180;
  const C1 = Math.hypot(a1, b1);
  const C2 = Math.hypot(a2, b2);
  const Cm = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const a1p = (1 + G) * a1;
  const a2p = (1 + G) * a2;
  const C1p = Math.hypot(a1p, b1);
  const C2p = Math.hypot(a2p, b2);
  const h = (a, b) => {
    if (a === 0 && b === 0) return 0;
    const v = Math.atan2(b, a) / rad;
    return v >= 0 ? v : v + 360;
  };
  const h1p = h(a1p, b1);
  const h2p = h(a2p, b2);
  const dL = L2 - L1;
  const dC = C2p - C1p;
  let dh = 0;
  if (C1p * C2p !== 0) {
    dh = h2p - h1p;
    if (dh > 180) dh -= 360;
    else if (dh < -180) dh += 360;
  }
  const dH = 2 * Math.sqrt(C1p * C2p) * Math.sin((dh / 2) * rad);
  const Lm = (L1 + L2) / 2;
  const Cmp = (C1p + C2p) / 2;
  let hm = h1p + h2p;
  if (C1p * C2p !== 0) {
    if (Math.abs(h1p - h2p) > 180) hm += h1p + h2p < 360 ? 360 : -360;
    hm /= 2;
  }
  const T =
    1 -
    0.17 * Math.cos((hm - 30) * rad) +
    0.24 * Math.cos(2 * hm * rad) +
    0.32 * Math.cos((3 * hm + 6) * rad) -
    0.2 * Math.cos((4 * hm - 63) * rad);
  const SL = 1 + (0.015 * (Lm - 50) ** 2) / Math.sqrt(20 + (Lm - 50) ** 2);
  const SC = 1 + 0.045 * Cmp;
  const SH = 1 + 0.015 * Cmp * T;
  const dTheta = 30 * Math.exp(-(((hm - 275) / 25) ** 2));
  const RC = 2 * Math.sqrt(Cmp ** 7 / (Cmp ** 7 + 25 ** 7));
  const RT = -RC * Math.sin(2 * dTheta * rad);
  return Math.sqrt(
    (dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH),
  );
}

// ------------------------------------------------------------------ checks --

const errors = [];
const warnings = [];
const notes = [];

const roles = {
  ground: token("color-ground"),
  surface: token("color-surface"),
  text: token("color-text"),
  textMuted: token("color-text-muted"),
  textFaint: token("color-text-faint"),
  accent: token("color-accent"),
  onAccent: token("color-on-accent"),
  ruleStrong: token("color-rule-strong"),
};

const rgb = {};
for (const [role, value] of Object.entries(roles)) {
  if (!value) {
    errors.push(`--color-${kebab(role)} is missing from the IDENTITY block.`);
    continue;
  }
  const parsed = hexToRgb(value);
  if (!parsed) {
    errors.push(`--color-${kebab(role)} is "${value}". Use a 3- or 6-digit hex so it can be checked.`);
    continue;
  }
  rgb[role] = parsed;
}

function kebab(s) {
  return s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
}

const ratio = (a, b) => (rgb[a] && rgb[b] ? contrast(rgb[a], rgb[b]) : null);
const fmt = (n) => `${n.toFixed(2)}:1`;

for (const bg of ["ground", "surface"]) {
  for (const fg of ["text", "textMuted", "textFaint"]) {
    const r = ratio(fg, bg);
    if (r === null) continue;
    notes.push(`--color-${kebab(fg)} on --color-${bg}: ${fmt(r)}`);
    if (r < 4.5) errors.push(`--color-${kebab(fg)} on --color-${bg} is ${fmt(r)}; text needs 4.5:1.`);
  }
  const rs = ratio("ruleStrong", bg);
  if (rs !== null && rs < 3) {
    errors.push(`--color-rule-strong on --color-${bg} is ${fmt(rs)}; input borders need 3:1.`);
  }
}

const accentOnGround = ratio("accent", "ground");
if (accentOnGround !== null) {
  notes.push(`--color-accent on --color-ground: ${fmt(accentOnGround)}`);
  if (accentOnGround < 3) {
    errors.push(`--color-accent on --color-ground is ${fmt(accentOnGround)}; even graphics need 3:1.`);
  } else if (accentOnGround < 4.5) {
    warnings.push(
      `--color-accent is ${fmt(accentOnGround)} on the ground: graphics and display type >= 24px only, never body text.`,
    );
  }
}
const onAccent = ratio("onAccent", "accent");
if (onAccent !== null && onAccent < 4.5) {
  errors.push(`--color-on-accent on --color-accent is ${fmt(onAccent)}; text on an accent fill needs 4.5:1.`);
}

// --- distance from past sites (enforced once "defined") --------------------

const identityIssues = [];

const atStarter = ["ground", "text", "accent"].every(
  (role) => rgb[role] && deltaE(rgb[role], hexToRgb(STARTER[role])) < 1,
);
if (atStarter) identityIssues.push("The identity tokens are still the starter values.");

const display = firstFamily(token("font-display"));
const systemStack = ["ui-sans-serif", "system-ui", "ui-serif", "-apple-system", "sans-serif", "serif"];
if (systemStack.includes(display)) {
  identityIssues.push("--font-display is a system stack. Choose a typeface for this identity.");
}

for (const past of registry.sites ?? []) {
  const p = Object.fromEntries(
    Object.entries(past.roles ?? {}).map(([k, v]) => [k, hexToRgb(v)]).filter(([, v]) => v),
  );

  if (rgb.accent && p.accent) {
    const d = deltaE(rgb.accent, p.accent);
    if (d < ACCENT_DELTA) {
      identityIssues.push(
        `Accent ${roles.accent} is dE ${d.toFixed(1)} from ${past.name}'s accent ${past.roles.accent}. Pick a different hue.`,
      );
    }
  }

  const trio = ["ground", "text", "accent"];
  if (trio.every((r) => rgb[r] && p[r])) {
    const distances = trio.map((r) => deltaE(rgb[r], p[r]));
    if (distances.every((d) => d < PALETTE_DELTA)) {
      identityIssues.push(
        `Ground, text and accent all sit within dE ${PALETTE_DELTA} of ${past.name}: this is that site's palette, retouched.`,
      );
    }
  }

  if (display && firstFamily(past.fonts?.display) === display) {
    identityIssues.push(`--font-display is ${past.fonts.display}, ${past.name}'s display face.`);
  }
}

if (status === "defined") errors.push(...identityIssues);
else if (identityIssues.length) {
  warnings.push(
    'identityStatus is "starter". These will FAIL once it is "defined":',
    ...identityIssues.map((i) => `  - ${i}`),
  );
}

// ------------------------------------------------------------------ report --

console.log(`Identity: ${status}`);
for (const n of notes) console.log(`  ${n}`);
for (const w of warnings) console.warn(`warn  ${w}`);
if (errors.length) fail(errors);
console.log("ok");

function fail(list) {
  for (const e of list) console.error(`FAIL  ${e}`);
  process.exit(1);
}
