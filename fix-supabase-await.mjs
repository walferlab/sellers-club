#!/usr/bin/env node
/**
 * fix-supabase-await.mjs
 *
 * Scans a Next.js project for files that import the ASYNC Supabase server
 * client (i.e. a createClient() that wraps cookies(), which is async in
 * Next.js 15/16) and fixes call sites that forgot to `await` it.
 *
 * It deliberately does NOT touch files that import a browser/client-side
 * createClient (e.g. "@/lib/supabase/client" or "@/utils/supabase/client"),
 * since that one is synchronous and does not need await.
 *
 * USAGE
 *   node fix-supabase-await.mjs            -> dry run, prints a report only
 *   node fix-supabase-await.mjs --apply    -> actually rewrites the files
 *   node fix-supabase-await.mjs --apply --root ./sellers-club
 *
 * Run this from your project root (or pass --root <path>).
 */

import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const rootArgIndex = args.indexOf("--root");
const ROOT = path.resolve(
  rootArgIndex !== -1 && args[rootArgIndex + 1] ? args[rootArgIndex + 1] : "."
);

const IGNORE_DIRS = new Set([
  "node_modules",
  ".next",
  ".git",
  ".vercel",
  "dist",
  "build",
  "out",
]);

const EXTS = new Set([".ts", ".tsx"]);

// Matches import lines that pull in `createClient` from a module path
// that looks like the SERVER supabase client (contains "server").
// Examples this catches:
//   import { createClient } from "@/lib/supabase/server"
//   import { createClient } from "@/utils/supabase/server"
//   import createClient from "../../lib/supabase/server"
const SERVER_IMPORT_RE =
  /import\s+(?:\{[^}]*\bcreateClient\b[^}]*\}|createClient)\s+from\s+["'`]([^"'`]*server[^"'`]*)["'`]/i;

// Matches: const/let/var <name> = createClient(...)
// NOT already preceded by "await"
const CALL_RE =
  /(^|[^\w])(const|let|var)(\s+)(\w+)(\s*=\s*)(?!await\s)createClient\(([^)]*)\)/g;

/** @type {{file: string, line: number, before: string, after: string}[]} */
const fixes = [];
/** @type {string[]} */
const skippedNoServerImport = [];
/** @type {{file:string, line:number, text:string}[]} */
const flaggedForReview = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (IGNORE_DIRS.has(entry.name)) continue;
      walk(path.join(dir, entry.name));
    } else {
      const ext = path.extname(entry.name);
      if (EXTS.has(ext)) {
        processFile(path.join(dir, entry.name));
      }
    }
  }
}

function processFile(filePath) {
  const original = fs.readFileSync(filePath, "utf8");

  const importMatch = original.match(SERVER_IMPORT_RE);
  if (!importMatch) return; // not a file that uses the server client

  if (!original.includes("createClient(")) return;

  let changed = false;
  const lines = original.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Reset lastIndex since CALL_RE is global and reused
    CALL_RE.lastIndex = 0;
    const match = CALL_RE.exec(line);

    if (match) {
      const already = /await\s+createClient\(/.test(line);
      if (already) continue;

      const fixedLine = line.replace(
        CALL_RE,
        (_full, pre, kw, sp1, name, eq, callArgs) =>
          `${pre}${kw}${sp1}${name}${eq}await createClient(${callArgs})`
      );

      // Sanity check: only apply if the surrounding function looks async.
      // We scan upward for the nearest function/arrow boundary.
      const isLikelyAsync = isInAsyncScope(lines, i);

      fixes.push({
        file: path.relative(ROOT, filePath),
        line: i + 1,
        before: line.trim(),
        after: fixedLine.trim(),
      });

      if (!isLikelyAsync) {
        flaggedForReview.push({
          file: path.relative(ROOT, filePath),
          line: i + 1,
          text:
            "Could not confirm the enclosing function is `async` — " +
            "double check after this runs, or Next.js will throw " +
            "'await is only valid in async functions'.",
        });
      }

      lines[i] = fixedLine;
      changed = true;
    }
  }

  if (changed) {
    if (APPLY) {
      fs.writeFileSync(filePath, lines.join("\n"), "utf8");
    }
  }
}

/**
 * Very lightweight heuristic: walk upward from the call site looking for
 * the nearest `function`, `=>`, or `export default` and check if `async`
 * appears within a short window before it. Not a real parser — just a
 * safety flag for manual review, not a hard guarantee.
 */
function isInAsyncScope(lines, idx) {
  const windowStart = Math.max(0, idx - 40);
  const chunk = lines.slice(windowStart, idx + 1).join("\n");
  return /\basync\s+(function\b|\([^)]*\)\s*=>|[\w$]+\s*=>|[\w$]+\s*\()/.test(
    chunk
  );
}

console.log(`Scanning ${ROOT} ...\n`);
walk(ROOT);

if (fixes.length === 0) {
  console.log(
    "No missing-await createClient() calls found in files that import a server client.\n" +
      "If you expected matches, check that your server client import path contains " +
      '"server" (e.g. "@/lib/supabase/server"), or edit SERVER_IMPORT_RE in this script.'
  );
  process.exit(0);
}

console.log(`Found ${fixes.length} call site(s) to fix:\n`);
for (const f of fixes) {
  console.log(`  ${f.file}:${f.line}`);
  console.log(`    - ${f.before}`);
  console.log(`    + ${f.after}\n`);
}

if (flaggedForReview.length > 0) {
  console.log("⚠️  Please double-check these manually:\n");
  for (const f of flaggedForReview) {
    console.log(`  ${f.file}:${f.line} — ${f.text}`);
  }
  console.log("");
}

if (APPLY) {
  console.log(`✅ Applied ${fixes.length} fix(es) directly to the files above.`);
  console.log("Run your build again: npm run build");
} else {
  console.log(
    "This was a DRY RUN — no files were changed.\n" +
      "Review the diffs above, then run:\n\n" +
      "  node fix-supabase-await.mjs --apply\n"
  );
}
