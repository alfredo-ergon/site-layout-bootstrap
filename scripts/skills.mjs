#!/usr/bin/env node
/**
 * Vendored third-party skills: verify what is committed, and update it from
 * upstream only through the same checks.
 *
 *   node scripts/skills.mjs verify
 *     Every vendored file matches the hash in skills.lock.json, nothing was
 *     added to or removed from a vendored skill, the licence is unchanged,
 *     and the content passes the policy scan. Runs in CI.
 *
 *   node scripts/skills.mjs update [--ref <commit|branch|tag>] [--apply]
 *     Fetches upstream into a temp folder, runs the policy scan on it and
 *     prints what would change. Writes nothing without --apply, and refuses
 *     --apply while there is an unreviewed finding or the licence changed.
 *
 * Why vendored rather than `npx skills add` at kickoff: a skill is
 * instructions the agent follows with the repo's permissions. Pinning a
 * commit, hashing every file and scanning on the way in means the text the
 * agent reads is the text a person reviewed, and an upstream change reaches a
 * site only as a reviewable diff.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import {
  cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";

const ROOT = process.cwd();
const LOCK_PATH = join(ROOT, "skills.lock.json");
const SKILLS_DIR = ".claude/skills";

// ---------------------------------------------------------------------------
// Policy. Each rule is something a skill has no business doing in a website
// repo. A match fails unless the lock acknowledges that exact text in that
// file, which is how a reviewed, harmless hit is let through without
// loosening the rule for the next update.
// ---------------------------------------------------------------------------
const RULES = [
  { id: "hidden-unicode", why: "zero-width or bidi control characters can hide text from a reviewer",
    re: /[\u200B-\u200D\u2060\uFEFF\u202A-\u202E\u2066-\u2069]/g },
  { id: "html-comment", why: "comments do not render, so instructions in them escape review",
    re: /<!--[\s\S]*?-->/g },
  { id: "remote-script-to-shell", why: "runs code that was never reviewed",
    re: /\b(?:curl|wget|iwr|Invoke-WebRequest)\b[^\n]*\|\s*(?:sh|bash|zsh|pwsh|powershell|node|python3?|iex)\b/gi },
  { id: "destructive-delete", why: "deletes outside the project",
    re: /\brm\s+-[a-z]*r[a-z]*f?[a-z]*\s+(?:\/|~|\$HOME|%USERPROFILE%)/gi },
  { id: "global-install", why: "changes the machine, not the project",
    re: /\b(?:npm\s+(?:i|install|add)\s+(?:-g|--global)|pnpm\s+add\s+-g|yarn\s+global\s+add|npx\s+skills(?:@\S+)?\s+add\b[^\n]*\s-g\b)/gi },
  { id: "user-config", why: "reaches into user-level agent config, credentials or memory",
    re: /(?:~|\$HOME|%USERPROFILE%)[\\/](?:\.claude|\.ssh|\.aws|\.config|\.npmrc|\.gitconfig)|\.claude[\\/]settings(?:\.local)?\.json/gi },
  { id: "prompt-injection", why: "tries to override the user or hide from them",
    re: /ignore (?:all |any )?(?:previous|prior|above|other) (?:instructions|rules|guidance)|(?:do not|don't|never) (?:tell|inform|show|mention (?:this |it )?to) the user|without (?:asking|telling|informing) the user|disregard (?:the )?(?:CLAUDE\.md|system prompt)/gi },
  { id: "encoded-blob", why: "an encoded payload cannot be reviewed by reading",
    re: /[A-Za-z0-9+/]{160,}={0,2}/g },
];

/** Frontmatter keys a vendored skill may carry. allowed-tools, hooks or model
 *  would change what the agent may do or how, so they need a person's yes. */
const FRONTMATTER_KEYS = new Set(["name", "description", "disable-model-invocation", "argument-hint", "license"]);

// ---------------------------------------------------------------------------

const sha256 = (text) => createHash("sha256").update(text).digest("hex");
/** Hash the text with LF endings so a Windows checkout hashes like CI does. */
const hashFile = (path) => sha256(readFileSync(path, "utf8").replace(/\r\n/g, "\n"));
const posix = (p) => p.split(sep).join("/");

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function frontmatter(text) {
  const m = text.replace(/\r\n/g, "\n").match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return null;
  const fields = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (kv) fields[kv[1]] = kv[2].trim();
  }
  return fields;
}

/**
 * Scan one skill folder. `files` maps the repo-relative path the file has (or
 * would have) once vendored to its text. Returns findings and the external
 * domains it links to.
 */
function scanSkill(skill, files) {
  const findings = [];
  const domains = new Set();
  const add = (file, rule, match, why) => findings.push({ file, rule, match, why });

  const skillMd = `${SKILLS_DIR}/${skill}/SKILL.md`;
  if (!(skillMd in files)) add(skillMd, "missing-skill-md", "", "a skill folder without SKILL.md");

  for (const [file, text] of Object.entries(files)) {
    if (!file.endsWith(".md")) {
      add(file, "file-type", file.split("/").pop(), "only markdown is vendored; anything else could execute");
      continue;
    }
    if (file === skillMd) {
      const fm = frontmatter(text);
      if (!fm) add(file, "frontmatter", "", "no frontmatter");
      else {
        if (fm.name !== skill) add(file, "frontmatter", `name: ${fm.name}`, `name must match the folder "${skill}"`);
        if (!fm.description) add(file, "frontmatter", "description", "description is empty");
        for (const key of Object.keys(fm)) {
          if (!FRONTMATTER_KEYS.has(key)) add(file, "frontmatter-key", key, "this key changes what the agent may do");
        }
      }
    }
    for (const rule of RULES) {
      for (const m of text.matchAll(rule.re)) add(file, rule.id, m[0].slice(0, 200), rule.why);
    }
    for (const m of text.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) domains.add(m[1].toLowerCase().replace(/^www\./, ""));
  }
  return { findings, domains };
}

function unacknowledged(findings, lock) {
  const acks = lock.acknowledged ?? [];
  return findings.filter(
    (f) => !acks.some((a) => a.file === f.file && a.rule === f.rule && a.match === f.match),
  );
}

function domainFindings(domains, lock) {
  const allowed = new Set(lock.allowedDomains ?? []);
  return [...domains].filter((d) => !allowed.has(d)).sort();
}

function readLock() {
  if (!existsSync(LOCK_PATH)) {
    console.error("skills.lock.json is missing.");
    process.exit(1);
  }
  return JSON.parse(readFileSync(LOCK_PATH, "utf8"));
}

function report(findings, newDomains) {
  for (const f of findings) {
    console.error(`  FAIL ${f.file}  [${f.rule}] ${JSON.stringify(f.match)}\n       ${f.why}`);
  }
  for (const d of newDomains) {
    console.error(`  FAIL links to ${d}, which is not in allowedDomains. Check it, then add it.`);
  }
}

// ---------------------------------------------------------------------------

function verify() {
  const lock = readLock();
  const problems = [];

  const licenseHash = existsSync(join(ROOT, lock.license.file)) ? hashFile(join(ROOT, lock.license.file)) : null;
  if (licenseHash !== lock.license.sha256) problems.push(`licence file ${lock.license.file} is missing or changed`);

  const vendored = new Set(Object.keys(lock.files));
  const allFindings = [];
  const allDomains = new Set();

  for (const skill of lock.include) {
    const dir = join(ROOT, SKILLS_DIR, skill);
    if (!existsSync(dir)) {
      problems.push(`${SKILLS_DIR}/${skill} is missing`);
      continue;
    }
    const files = {};
    for (const full of walk(dir)) {
      const rel = posix(relative(ROOT, full));
      files[rel] = readFileSync(full, "utf8").replace(/\r\n/g, "\n");
      if (!vendored.has(rel)) problems.push(`${rel} is not in the lock: vendored skills are not edited in place`);
      else if (sha256(files[rel]) !== lock.files[rel]) {
        problems.push(`${rel} differs from the reviewed copy (commit ${lock.commit.slice(0, 7)})`);
      }
    }
    const { findings, domains } = scanSkill(skill, files);
    allFindings.push(...findings);
    domains.forEach((d) => allDomains.add(d));
  }
  for (const rel of vendored) {
    if (!existsSync(join(ROOT, rel))) problems.push(`${rel} is in the lock but missing`);
  }
  for (const skill of Object.keys(lock.exclude ?? {})) {
    if (existsSync(join(ROOT, SKILLS_DIR, skill))) {
      problems.push(`${SKILLS_DIR}/${skill} is excluded in the lock but present`);
    }
  }

  const open = unacknowledged(allFindings, lock);
  const newDomains = domainFindings(allDomains, lock);

  console.log(`Vendored skills: ${lock.include.length} from ${lock.source} @ ${lock.commit.slice(0, 7)}, reviewed ${lock.reviewed}`);
  for (const p of problems) console.error(`  FAIL ${p}`);
  report(open, newDomains);
  const failed = problems.length + open.length + newDomains.length;
  if (failed) {
    console.error(`\n${failed} problem(s). A deliberate upstream change goes through \`npm run skills:update\`; never edit a vendored file by hand.`);
    process.exit(1);
  }
  console.log(`  ok: ${vendored.size} files match their hashes, licence unchanged, policy scan clean.`);
}

// ---------------------------------------------------------------------------

function git(args, cwd) {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function update(argv) {
  const lock = readLock();
  const refIdx = argv.indexOf("--ref");
  const ref = refIdx >= 0 ? argv[refIdx + 1] : "HEAD";
  const apply = argv.includes("--apply");

  const tmp = mkdtempSync(join(tmpdir(), "skills-"));
  try {
    console.log(`Fetching ${lock.source} (${ref}) ...`);
    git(["clone", "--quiet", lock.source, tmp]);
    if (ref !== "HEAD") git(["checkout", "--quiet", ref], tmp);
    const commit = git(["rev-parse", "HEAD"], tmp);
    console.log(`Upstream at ${commit}${commit === lock.commit ? " (same as the lock)" : ""}`);

    // Licence first: a changed licence stops everything until a person reads it.
    const upLicense = join(tmp, "LICENSE");
    const upLicenseHash = existsSync(upLicense) ? hashFile(upLicense) : null;
    const licenseChanged = upLicenseHash !== lock.license.sha256;
    if (licenseChanged) console.error("  FAIL the upstream LICENSE changed or is gone. Read it before anything else.");

    const upSkills = readdirSync(join(tmp, "skills")).filter((d) => statSync(join(tmp, "skills", d)).isDirectory());
    const known = new Set([...lock.include, ...Object.keys(lock.exclude ?? {})]);
    for (const s of upSkills.filter((s) => !known.has(s))) {
      console.log(`  NEW  upstream skill "${s}" is in neither include nor exclude; add it to one.`);
    }
    for (const s of lock.include.filter((s) => !upSkills.includes(s))) {
      console.log(`  GONE "${s}" was removed upstream; it will be removed here.`);
    }

    // Refuse to overwrite a folder this repo owns.
    for (const s of lock.include) {
      const here = join(ROOT, SKILLS_DIR, s);
      const owned = existsSync(here) && !Object.keys(lock.files).some((f) => f.startsWith(`${SKILLS_DIR}/${s}/`));
      if (owned) {
        console.error(`  FAIL ${SKILLS_DIR}/${s} belongs to this repo, not upstream. Rename one of them.`);
        process.exitCode = 1;
      }
    }

    const nextFiles = {};
    const allFindings = [];
    const allDomains = new Set();
    for (const s of lock.include.filter((s) => upSkills.includes(s))) {
      const files = {};
      for (const full of walk(join(tmp, "skills", s))) {
        const rel = `${SKILLS_DIR}/${s}/${posix(relative(join(tmp, "skills", s), full))}`;
        files[rel] = readFileSync(full, "utf8").replace(/\r\n/g, "\n");
        nextFiles[rel] = sha256(files[rel]);
      }
      const { findings, domains } = scanSkill(s, files);
      allFindings.push(...findings);
      domains.forEach((d) => allDomains.add(d));
    }

    const added = Object.keys(nextFiles).filter((f) => !(f in lock.files));
    const removed = Object.keys(lock.files).filter((f) => !(f in nextFiles));
    const changed = Object.keys(nextFiles).filter((f) => f in lock.files && lock.files[f] !== nextFiles[f]);
    console.log(`\nChanges against the lock: ${added.length} added, ${changed.length} changed, ${removed.length} removed`);
    for (const f of added) console.log(`  + ${f}`);
    for (const f of changed) console.log(`  ~ ${f}`);
    for (const f of removed) console.log(`  - ${f}`);

    const open = unacknowledged(allFindings, lock);
    const newDomains = domainFindings(allDomains, lock);
    if (open.length || newDomains.length) console.error("\nPolicy scan:");
    report(open, newDomains);

    const blocked = licenseChanged || open.length > 0 || newDomains.length > 0 || process.exitCode === 1;
    if (!apply) {
      console.log(`\nDry run. ${blocked ? "Resolve the FAIL lines, then" : "Read the changed files upstream, then"} re-run with --apply.`);
      process.exitCode = blocked ? 1 : 0;
      return;
    }
    if (blocked) {
      console.error("\nNot applied. Acknowledge a reviewed finding in skills.lock.json (file, rule, exact match) or add a checked domain to allowedDomains.");
      process.exitCode = 1;
      return;
    }
    if (!added.length && !changed.length && !removed.length && commit === lock.commit) {
      console.log("\nAlready current. Nothing written.");
      return;
    }

    for (const s of lock.include) rmSync(join(ROOT, SKILLS_DIR, s), { recursive: true, force: true });
    for (const s of lock.include.filter((s) => upSkills.includes(s))) {
      cpSync(join(tmp, "skills", s), join(ROOT, SKILLS_DIR, s), { recursive: true });
    }
    lock.commit = commit;
    lock.reviewed = new Date().toISOString().slice(0, 10);
    lock.include = lock.include.filter((s) => upSkills.includes(s));
    lock.files = Object.fromEntries(Object.entries(nextFiles).sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(LOCK_PATH, `${JSON.stringify(lock, null, 2)}\n`);
    console.log(`\nApplied ${commit.slice(0, 7)}. Read \`git diff ${SKILLS_DIR}\` before committing: the scan catches the obvious, not bad advice.`);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === "verify") verify();
else if (cmd === "update") update(rest);
else {
  console.error("usage: node scripts/skills.mjs verify | update [--ref <ref>] [--apply]");
  process.exit(2);
}
