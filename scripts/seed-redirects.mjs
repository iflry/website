/**
 * Create the Reduced Membership Fee and Solidarity Fund redirects and add a
 * footer link for each to every language's configuration (published and
 * draft). Idempotent: existing redirect docs are updated in place, footer
 * links are only added when their key is missing.
 *
 * Usage (from website/):  set -a; source .env.local; set +a; node scripts/seed-redirects.mjs [--dry-run]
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

const REDIRECTS = [
  {
    _id: "redirect-reduced-fee",
    _type: "redirect",
    title: "Reduced Membership Fee Application",
    path: "/reduced-fee",
    destination: "https://tally.so/r/6DexLB",
  },
  {
    _id: "redirect-solidarity",
    _type: "redirect",
    title: "Solidarity Fund Application",
    path: "/solidarity",
    destination: "https://tally.so/r/Vpj8JE",
  },
];

// Footer link titles per language, keyed by redirect id.
const TITLES = {
  en: { "redirect-reduced-fee": "Reduced Membership Fee Application", "redirect-solidarity": "Solidarity Fund Application" },
  fr: { "redirect-reduced-fee": "Demande de cotisation réduite", "redirect-solidarity": "Demande au Fonds de solidarité" },
  es: { "redirect-reduced-fee": "Solicitud de cuota reducida", "redirect-solidarity": "Solicitud al Fondo de Solidaridad" },
};

// Which footer column receives the links, by configuration document id.
const COLUMN_KEY = {
  "configuration-en": "b70ea6edbc58", // "Pages"
  "drafts.configuration-en": "b70ea6edbc58",
  "configuration-fr": "refundCol_fr", // "Pages"
  "drafts.configuration-fr": "refundCol_fr",
  "configuration-es": "refundCol_es", // "Páginas"
  "drafts.configuration-es": "refundCol_es",
};

const tx = client.transaction();
for (const doc of REDIRECTS) {
  tx.createOrReplace(doc);
  console.log(`redirect ${doc.path} → ${doc.destination}`);
}

const configs = await client.fetch(
  `*[_type == "configuration"]{_id, language, "columns": footer.columns[]{_key, title, "linkKeys": links[]._key}}`,
);
for (const cfg of configs) {
  const columnKey = COLUMN_KEY[cfg._id];
  const column = cfg.columns?.find((c) => c._key === columnKey);
  if (!column) {
    console.warn(`${cfg._id}: footer column ${columnKey} not found, skipped`);
    continue;
  }
  const existing = new Set(column.linkKeys ?? []);
  const additions = REDIRECTS.filter((r) => !existing.has(`${r._id}-link`)).map((r) => ({
    _key: `${r._id}-link`,
    _type: "footerLink",
    title: TITLES[cfg.language]?.[r._id] ?? r.title,
    linkType: "redirect",
    redirect: { _type: "reference", _ref: r._id },
  }));
  if (additions.length === 0) {
    console.log(`${cfg._id}: footer links already present`);
    continue;
  }
  tx.patch(cfg._id, (p) =>
    p.setIfMissing({ [`footer.columns[_key=="${columnKey}"].links`]: [] }).append(
      `footer.columns[_key=="${columnKey}"].links`,
      additions,
    ),
  );
  console.log(`${cfg._id}: add ${additions.map((a) => `"${a.title}"`).join(", ")} to column "${column.title}"`);
}

if (dryRun) {
  console.log("Dry run; nothing written.");
} else {
  const res = await tx.commit();
  console.log(`Committed ${res.transactionId}.`);
}
