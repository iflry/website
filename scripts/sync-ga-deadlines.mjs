/**
 * 59th GA (Budapest, 27 Nov 2026): add the Reduced Membership Fee and
 * Solidarity Fund application deadlines (two weeks before the GA) and make
 * the French and Spanish versions carry the same deadline list as English.
 *
 * The English document is the master. Its list plus the two new entries,
 * sorted by date, is written to every language version (and any draft).
 * Idempotent: re-running produces the same list.
 *
 * Usage (from website/):  set -a; source .env.local; set +a; node scripts/sync-ga-deadlines.mjs [--dry-run]
 */
import { createClient } from "@sanity/client";

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET,
  token: process.env.SANITY_API_WRITE_TOKEN,
  apiVersion: "2024-03-20",
  useCdn: false,
});
const dryRun = process.argv.includes("--dry-run");

const MASTER_SLUG = "59th-general-assembly-iflry";
const SLUGS = [MASTER_SLUG, "59th-general-assembly-iflry-fr", "59th-general-assembly-iflry-sp"];

// 13 Nov 2026, 23:59 Budapest time (CET, UTC+1).
const TWO_WEEKS_BEFORE_GA = "2026-11-13T22:59:00.000Z";
const NEW_DEADLINES = [
  { _key: "reduced-fee-application", _type: "deadline", label: "Reduced Membership Fee Application Deadline", date: TWO_WEEKS_BEFORE_GA },
  { _key: "solidarity-fund-application", _type: "deadline", label: "Solidarity Fund Application Deadline", date: TWO_WEEKS_BEFORE_GA },
];

const docs = await client.fetch(
  `*[_type == "event" && slug.current in $slugs]{_id, language, "slug": slug.current, deadlines}`,
  { slugs: SLUGS },
);

const master = docs.find((d) => d.slug === MASTER_SLUG && !d._id.startsWith("drafts."));
if (!master) throw new Error("English GA document not found");

const byKey = new Map();
for (const d of [...(master.deadlines ?? []), ...NEW_DEADLINES]) byKey.set(d._key, d);
const merged = [...byKey.values()].sort((a, b) => new Date(a.date) - new Date(b.date));

console.log("Deadline list to apply:");
for (const d of merged) console.log(`  ${d.date.slice(0, 10)}  ${d.label}`);

const tx = client.transaction();
let changed = 0;
for (const doc of docs) {
  const current = JSON.stringify(doc.deadlines ?? []);
  if (current === JSON.stringify(merged)) {
    console.log(`${doc._id} (${doc.language}): already in sync`);
    continue;
  }
  tx.patch(doc._id, (p) => p.set({ deadlines: merged }));
  changed++;
  console.log(`${doc._id} (${doc.language}${doc._id.startsWith("drafts.") ? ", draft" : ""}): ${doc.deadlines?.length ?? 0} → ${merged.length} deadlines`);
}

if (dryRun || changed === 0) {
  console.log(dryRun ? "Dry run; nothing written." : "Nothing to do.");
} else {
  const res = await tx.commit();
  console.log(`Committed ${res.transactionId} (${changed} document(s)).`);
}
