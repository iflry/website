import type { Metadata } from "next";
import { sanityFetch } from "@/sanity/lib/fetch";
import { pageTypeQuery, peopleQuery, alwaysShowPositionsQuery } from "@/sanity/lib/queries";
import RoleView from "./role-view";
import PortableText from "@/src/components/portable-text";
import { PortableTextBlock } from "next-sanity";
import { Link } from "@/src/i18n/navigation";
import { Main } from "@/src/components/elements/main";
import { Section } from "@/src/components/elements/section";
import { Subheading } from "@/src/components/elements/subheading";
import { Document } from "@/src/components/elements/document";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Our People",
    description:
      "Meet the bureau, staff, and representatives of the International Federation of Liberal Youth (IFLRY).",
  };
}

type SectionBucket = {
  id: string;
  title: string | null;
  order: number;
  people: any[];
};

export default async function PeoplePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const currentDate = new Date().toISOString()
  const [page, people, alwaysShowPositions] = await Promise.all([
    sanityFetch({ query: pageTypeQuery, params: { type: "people", language: locale } }),
    sanityFetch({ query: peopleQuery, params: { date: currentDate, language: locale } }),
    sanityFetch({ query: alwaysShowPositionsQuery, params: { language: locale } }),
  ])

  // Group roles into sections, ordered and titled by the roleSection documents.
  const sections = new Map<string, SectionBucket>();
  const bucketOf = (
    key: string | null | undefined,
    title: string | null | undefined,
    order: number | null | undefined,
  ): SectionBucket => {
    const id = key || title || "other";
    let bucket = sections.get(id);
    if (!bucket) {
      bucket = { id, title: title ?? null, order: order ?? 999, people: [] };
      sections.set(id, bucket);
    }
    return bucket;
  };

  people.forEach((person) => {
    bucketOf(person.sectionKey, person.sectionTitle, person.sectionOrder).people.push(person);
  });

  // Inject synthetic "Vacant" entries for always-show positions nobody holds.
  const filledPositionIds = new Set(people.map((p) => p.positionId).filter(Boolean));
  alwaysShowPositions.forEach((pos) => {
    if (filledPositionIds.has(pos.positionId)) return;
    bucketOf(pos.sectionKey, pos.sectionTitle, pos.sectionOrder).people.push({
      _id: `vacant-${pos.positionId}`,
      name: null,
      picture: null,
      title: null,
      email: null,
      sectionKey: pos.sectionKey,
      positionTitle: pos.positionTitle,
      positionOrder: pos.positionOrder,
      biography: null,
      buddyRegions: null,
      focus: null,
      regionalResponsibility: null,
      responsibilities: null,
    });
  });

  const orderedSections = [...sections.values()]
    .sort((a, b) => a.order - b.order)
    .map((s) => ({
      ...s,
      people: s.people.sort((a, b) => (a.positionOrder ?? 999) - (b.positionOrder ?? 999)),
    }));

  return (
    <Main>
      <Section
        headline={page?.title || "Our People"}
        headlineAs="h1"
        subheadline={
          page?.content?.length ? (
            <Document>
              <PortableText value={page.content as PortableTextBlock[]} />
            </Document>
          ) : undefined
        }
        cta={
          <Link
            href="/people/archive"
            className="text-sm font-semibold text-gray-900 underline underline-offset-4"
          >
            View History →
          </Link>
        }
      >
        <div className="space-y-16">
          {orderedSections.map(section => (
            <div key={section.id}>
              {section.title && <Subheading className="mb-8">{section.title}</Subheading>}
              <div className="grid grid-cols-2 gap-x-2 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
                {section.people.map((person) => (
                  <RoleView
                    key={person._id}
                    picture={person.picture}
                    name={person.name}
                    title={person.title}
                    email={person.email}
                    sectionKey={person.sectionKey}
                    positionTitle={person.positionTitle}
                    biography={person.biography}
                    locale={locale}
                    buddyRegions={person.buddyRegions}
                    focus={person.focus}
                    regionalResponsibility={person.regionalResponsibility}
                    responsibilities={person.responsibilities}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>
    </Main>
  );
}
