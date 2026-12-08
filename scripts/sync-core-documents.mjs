/**
 * Sync the Documents page with the PDFs built from the statutes repository
 * (github.com/iflry/statutes, `make` → build/*.pdf).
 *
 * For each of the 15 documents: upload the PDF unless Sanity already holds a
 * file with the same SHA-1, point the coreDocument at it, clear any
 * externalUrl (docs.iflry.com is stale), and normalise title and order.
 * Existing descriptions are kept; new documents get the English description.
 *
 * Usage (from website/):
 *   set -a; source .env.local; set +a
 *   node scripts/sync-core-documents.mjs --source ~/Documents/iflry/statutes/build [--dry-run]
 */
import { createClient } from "@sanity/client";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import os from "node:os";

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET,
  token: process.env.SANITY_API_WRITE_TOKEN,
  apiVersion: "2024-03-20",
  useCdn: false,
});
const dryRun = process.argv.includes("--dry-run");
const sourceArg = process.argv.find((a) => a.startsWith("--source="))?.slice(9)
  ?? process.argv[process.argv.indexOf("--source") + 1];
if (!sourceArg || sourceArg.startsWith("--")) throw new Error("Pass --source <path to statutes/build>");
const SOURCE = sourceArg.replace(/^~/, os.homedir());

const DESCRIPTIONS = {
  statutes: "IFLRY's foundational document under Belgian law, setting out the association's structure, aims, membership, statutory bodies, and governance",
  rop: "Organisational procedures of the General Assembly, including meetings, voting, elections, standing committees, and decision-making",
  ir: "Governs the behaviours, rights, and responsibilities of members and statutory bodies including the Bureau, Advisory Council, Ombudsperson, and Committee of Discipline and Arbitration",
  manifesto: "IFLRY's core statement of values and beliefs, setting out our liberal principles on the individual, society, economy, the state, and the international order",
  coc: "Standards of conduct, safeguarding, and reporting procedures for all IFLRY spaces, events, and activities",
};

// file (in build/), Sanity _id (existing ids kept so nothing linking to them breaks), title, order, description group
const DOCS = [
  ["statuts", "statutes-fr", "Statutes (French, legally binding)", 1, "statutes"],
  ["statutes", "R7520s7vHtbrU9r11lZK5D", "Statutes (English translation)", 2, "statutes"],
  ["estatutos", "coreDocument-estatutos", "Statutes (Spanish translation)", 3, "statutes"],
  ["rules-of-procedure", "R7520s7vHtbrU9r11lZK6Z", "Rules of Procedure", 4, "rop"],
  ["reglement-d-ordre-interieur", "5f5329b0-d3cc-4133-ae18-e1a7751f3a7e", "Rules of Procedure (French)", 5, "rop"],
  ["reglamento-de-procedimiento", "8b0c9bd0-63e0-4041-808a-9c54a0d5df5d", "Rules of Procedure (Spanish)", 6, "rop"],
  ["internal-regulations", "R7520s7vHtbrU9r11lZK7v", "Internal Regulations", 7, "ir"],
  ["reglement-interne", "coreDocument-reglement-interne", "Internal Regulations (French)", 8, "ir"],
  ["reglamento-interno", "coreDocument-reglamento-interno", "Internal Regulations (Spanish)", 9, "ir"],
  ["manifesto", "36dd9bdd-993b-46a2-8269-36a79b4a82d0", "Manifesto", 10, "manifesto"],
  ["manifeste", "coreDocument-manifeste", "Manifesto (French)", 11, "manifesto"],
  ["manifiesto", "coreDocument-manifiesto", "Manifesto (Spanish)", 12, "manifesto"],
  ["code-of-conduct", "463ea93f-a6be-482a-ace2-095cb04bec93", "Code of Conduct", 13, "coc"],
  ["code-de-conduite", "3a4bdc85-cd37-4aec-8bf0-1237142af68a", "Code of Conduct (French)", 14, "coc"],
  ["codigo-de-conducta", "a710ee4d-fbe7-4013-9851-b4fc4820efbe", "Code of Conduct (Spanish)", 15, "coc"],
];

const existing = await client.fetch(
  `*[_type == "coreDocument" && _id in $ids]{_id, title, description, externalUrl, "sha1": file.asset->sha1hash}`,
  { ids: DOCS.map((d) => d[1]) },
);
const byId = new Map(existing.map((d) => [d._id, d]));

const tx = client.transaction();
let uploads = 0, changes = 0;
for (const [file, id, title, order, group] of DOCS) {
  const buffer = readFileSync(join(SOURCE, `${file}.pdf`));
  const sha1 = createHash("sha1").update(buffer).digest("hex");
  const current = byId.get(id);
  const notes = [];

  let assetRef = null;
  if (current?.sha1 === sha1) {
    notes.push("pdf unchanged");
  } else {
    notes.push(current ? "pdf updated" : "pdf uploaded");
    uploads++;
    if (!dryRun) {
      const asset = await client.assets.upload("file", buffer, { filename: `${file}.pdf`, contentType: "application/pdf" });
      assetRef = asset._id;
    }
  }

  const set = { title, order };
  if (!current?.description) set.description = DESCRIPTIONS[group];
  if (assetRef) set.file = { _type: "file", asset: { _type: "reference", _ref: assetRef } };
  if (current?.title !== title) notes.push(`title "${current?.title ?? "—"}" → "${title}"`);
  if (current?.externalUrl) notes.push(`drop externalUrl ${current.externalUrl}`);

  if (!current) {
    tx.create({ _id: id, _type: "coreDocument", ...set });
    notes.unshift("NEW");
  } else {
    tx.patch(id, (p) => p.set(set).unset(["externalUrl"]));
  }
  changes++;
  console.log(`${file.padEnd(28)} ${notes.join("; ")}`);
}

if (dryRun) {
  console.log(`\nDry run: ${uploads} PDF upload(s), ${changes} document(s) to write. Nothing written.`);
} else {
  const res = await tx.commit();
  console.log(`\nUploaded ${uploads} PDF(s); committed ${res.transactionId} (${changes} document(s)).`);
}
