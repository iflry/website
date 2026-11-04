/**
 * One-off: apply the November 2026 member feedback (Kurdistan, Baghdad,
 * Zanzibar). Safe to re-run; it only sets the listed fields.
 *
 * Usage (from website/):  set -a; source .env.local; set +a; node scripts/patch-member-feedback.mjs [--dry-run]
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

// Keyed by the organisation's CURRENT memberId.
const CHANGES = {
  "IRQ-VIO": {
    memberId: "KRI-VIO",
    country: "KRI",
    countryName: "Iraqi Kurdistan",
    city: "Erbil",
    location: { _type: "geopoint", lat: 36.1911, lng: 44.0092 },
  },
  "IRQ-SASA": {
    country: "IRQ",
    countryName: "Iraq",
    city: "Baghdad",
    location: { _type: "geopoint", lat: 33.3152, lng: 44.3661 },
  },
  "TZA-PYI": {
    memberId: "ZNZ-PYI",
    country: "ZNZ",
    countryName: "Zanzibar",
    city: "Zanzibar City",
    location: { _type: "geopoint", lat: -6.1659, lng: 39.2026 },
  },
};

const docs = await client.fetch(
  `*[_type == "memberOrganisation" && memberId in $ids]{_id, memberId, name}`,
  { ids: Object.keys(CHANGES) },
);

const tx = client.transaction();
for (const doc of docs) {
  const set = CHANGES[doc.memberId];
  tx.patch(doc._id, (p) => p.set(set));
  console.log(`${doc._id.startsWith("drafts.") ? "[draft] " : ""}${doc.memberId} (${doc.name}) → ${JSON.stringify(set)}`);
}
const missing = Object.keys(CHANGES).filter((id) => !docs.some((d) => d.memberId === id));
if (missing.length) console.warn("Not found (already changed?):", missing.join(", "));

if (dryRun || docs.length === 0) {
  console.log(dryRun ? "Dry run; nothing written." : "Nothing to do.");
} else {
  const res = await tx.commit();
  console.log(`Committed ${res.transactionId} (${docs.length} document(s)).`);
}
