/**
 * Seed `city` and `location` on every memberOrganisation for the homepage map.
 *
 * Default: the country's capital. Overrides handle members that are not tied to
 * a recognised state (Catalonia, Basque Country) or that are regional (Istria,
 * Iraqi Kurdistan). Only fills fields that are still empty, so edits made in
 * the Studio survive a re-run. Use --force to overwrite everything.
 *
 * Usage (from website/):  set -a; source .env.local; set +a; node scripts/seed-map-locations.mjs [--dry-run] [--force] [--only=ID,ID]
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
const force = process.argv.includes("--force");

// [city, lat, lng] keyed by country code
const CAPITALS = {
  AND: ["Andorra la Vella", 42.5063, 1.5218],
  ARG: ["Buenos Aires", -34.6037, -58.3816],
  ARM: ["Yerevan", 40.1792, 44.4991],
  AUT: ["Vienna", 48.2082, 16.3738],
  AZE: ["Baku", 40.4093, 49.8671],
  BAS: ["Bilbao", 43.263, -2.935],
  BEL: ["Brussels", 50.8503, 4.3517],
  BFA: ["Ouagadougou", 12.3714, -1.5197],
  BGR: ["Sofia", 42.6977, 23.3219],
  BIH: ["Sarajevo", 43.8563, 18.4131],
  BLR: ["Minsk", 53.9006, 27.559],
  BOL: ["La Paz", -16.4897, -68.1193],
  CAN: ["Ottawa", 45.4215, -75.6972],
  CAT: ["Barcelona", 41.3874, 2.1686],
  CHE: ["Bern", 46.948, 7.4474],
  CHL: ["Santiago", -33.4489, -70.6693],
  CIV: ["Abidjan", 5.36, -4.0083],
  COD: ["Kinshasa", -4.4419, 15.2663],
  COG: ["Brazzaville", -4.2634, 15.2429],
  DEU: ["Berlin", 52.52, 13.405],
  DNK: ["Copenhagen", 55.6761, 12.5683],
  DOM: ["Santo Domingo", 18.4861, -69.9312],
  EGY: ["Cairo", 30.0444, 31.2357],
  EST: ["Tallinn", 59.437, 24.7536],
  FIN: ["Helsinki", 60.1699, 24.9384],
  FRA: ["Paris", 48.8566, 2.3522],
  GBR: ["London", 51.5074, -0.1278],
  GEO: ["Tbilisi", 41.7151, 44.8271],
  GHA: ["Accra", 5.6037, -0.187],
  GIB: ["Gibraltar", 36.1408, -5.3536],
  GIN: ["Conakry", 9.6412, -13.5784],
  GRC: ["Athens", 37.9838, 23.7275],
  HRV: ["Zagreb", 45.815, 15.9819],
  HUN: ["Budapest", 47.4979, 19.0402],
  IRQ: ["Erbil", 36.1911, 44.0092],
  ISR: ["Tel Aviv", 32.0853, 34.7818],
  JOR: ["Amman", 31.9454, 35.9284],
  KEN: ["Nairobi", -1.2921, 36.8219],
  LBN: ["Beirut", 33.8938, 35.5018],
  LBR: ["Monrovia", 6.3156, -10.8074],
  LKA: ["Colombo", 6.9271, 79.8612],
  LTU: ["Vilnius", 54.6872, 25.2797],
  LVA: ["Riga", 56.9496, 24.1052],
  MAR: ["Rabat", 34.0209, -6.8416],
  MKD: ["Skopje", 41.9981, 21.4254],
  MNE: ["Podgorica", 42.4304, 19.2594],
  MRT: ["Nouakchott", 18.0735, -15.9582],
  NIC: ["Managua", 12.115, -86.2362],
  NLD: ["Amsterdam", 52.3676, 4.9041],
  NOR: ["Oslo", 59.9139, 10.7522],
  NPL: ["Kathmandu", 27.7172, 85.324],
  NZL: ["Wellington", -41.2865, 174.7762],
  PER: ["Lima", -12.0464, -77.0428],
  PHL: ["Manila", 14.5995, 120.9842],
  POL: ["Warsaw", 52.2297, 21.0122],
  PRY: ["Asunción", -25.2637, -57.5759],
  ROU: ["Bucharest", 44.4268, 26.1025],
  RUS: ["Moscow", 55.7558, 37.6173],
  SDN: ["Khartoum", 15.5007, 32.5599],
  SEN: ["Dakar", 14.7167, -17.4677],
  SUR: ["Paramaribo", 5.852, -55.2038],
  SVK: ["Bratislava", 48.1486, 17.1077],
  SWE: ["Stockholm", 59.3293, 18.0686],
  SYR: ["Damascus", 33.5138, 36.2765],
  TUR: ["Ankara", 39.9334, 32.8597],
  TWN: ["Taipei", 25.033, 121.5654],
  TZA: ["Dodoma", -6.163, 35.7516],
  UKR: ["Kyiv", 50.4501, 30.5234],
  URY: ["Montevideo", -34.9011, -56.1645],
  USA: ["Washington, D.C.", 38.9072, -77.0369],
  VEN: ["Caracas", 10.4806, -66.9036],
  ZAF: ["Pretoria", -25.7479, 28.2293],
  ZMB: ["Lusaka", -15.3875, 28.3228],
};

// Per-organisation overrides keyed by memberId: [city, lat, lng, countryName?]
// countryName, when given, is also written so the map tooltip shows it.
const OVERRIDES = {
  "HRV-IDY": ["Pula", 44.8666, 13.8496], // Istrian Democratic Youth
  "TZA-PYI": ["Zanzibar City", -6.1659, 39.2026, "Zanzibar"], // Pamoja Youth Initiative
  "IRQ-SASA": ["Baghdad", 33.3152, 44.3661, "Iraq"], // Sasa Organization
  "IRQ-VIO": ["Erbil", 36.1911, 44.0092, "Iraqi Kurdistan"], // Violet Organization
};

function pick(doc) {
  return OVERRIDES[doc.memberId] ?? CAPITALS[doc.country] ?? null;
}

// --only A,B,C restricts the run to those memberIds (combine with --force to overwrite).
const onlyArg = process.argv.find((a) => a.startsWith("--only="));
const only = onlyArg ? new Set(onlyArg.slice("--only=".length).split(",")) : null;

async function main() {
  const docs = await client.fetch(
    `*[_type == "memberOrganisation"]{_id, memberId, name, country, countryName, city, location}`,
  );
  const tx = client.transaction();
  let planned = 0;
  const missing = [];

  for (const doc of docs) {
    if (only && !only.has(doc.memberId)) continue;
    const entry = pick(doc);
    if (!entry) {
      missing.push(`${doc.country} ${doc.memberId} ${doc.name}`);
      continue;
    }
    const [city, lat, lng, countryName] = entry;
    const payload = { city, location: { _type: "geopoint", lat, lng } };
    const needsCity = force || !doc.city;
    const needsLocation = force || !doc.location;
    const needsCountryName = Boolean(countryName) && (force || doc.countryName !== countryName);
    if (!needsCity && !needsLocation && !needsCountryName) continue;

    const set = {};
    if (needsCity) set.city = payload.city;
    if (needsLocation) set.location = payload.location;
    if (needsCountryName) set.countryName = countryName;
    tx.patch(doc._id, (p) => p.set(set));
    planned++;
    console.log(`${doc._id.startsWith("drafts.") ? "[draft] " : ""}${doc.memberId.padEnd(12)} → ${city}${needsCountryName ? ` (${countryName})` : ""}`);
  }

  if (missing.length) {
    console.warn("\nNo coordinates for:\n  " + missing.join("\n  "));
  }
  console.log(`\n${planned} document(s) to patch out of ${docs.length}.`);
  if (dryRun || planned === 0) {
    console.log(dryRun ? "Dry run; nothing written." : "Nothing to do.");
    return;
  }
  const result = await tx.commit();
  console.log(`Committed transaction ${result.transactionId}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
