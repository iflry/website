import Link from "next/link";
import Image from "next/image";
import { getTranslations } from "next-intl/server";

import DateComponent from "@/src/components/date";
import HeroMap from "@/src/components/hero-map";
import { Card, CardImage } from "@/src/components/card";
import { Badge } from "@/src/components/ui/badge";

import {
  featuredPostsQuery,
  eventsQuery,
  partnersQuery,
  settingsQuery,
  vacanciesQuery,
} from "@/sanity/lib/queries";
import { sanityFetch } from "@/sanity/lib/fetch";
import { getAllMembers } from "@/src/lib/members";
import { urlForImage } from "@/sanity/lib/utils";
import { Main } from "@/src/components/elements/main";
import { Container } from "@/src/components/elements/container";
import { Logo, LogoGrid } from "@/src/components/elements/logo-grid";
import { ArrowNarrowRightIcon } from "@/src/components/icons/arrow-narrow-right-icon";
import { AnnouncementBadge } from "@/src/components/elements/announcement-badge";
import { Wallpaper } from "@/src/components/elements/wallpaper";
import { Heading } from "@/src/components/elements/heading";
import { Subheading } from "@/src/components/elements/subheading";
import { cn } from "@/src/lib/utils";
import { JsonLd } from "@/src/components/json-ld";
import { SITE_URL } from "@/src/lib/site-url";
import { getEventUrl } from "@/src/lib/event-url";

// The hiring and events sections filter by date at render time, so the page
// must re-render even when no document changes trigger the revalidation webhook.
export const revalidate = 86400;

function getEventTypeLabel(type: string, t: (key: string) => string) {
  if (type === "ga" || type === "seminar" || type === "workshop") {
    return t(`eventType.${type}`);
  }
  return type;
}

function getEventTypeBadgeVariant(type: string): "default" | "secondary" | "outline" {
  switch (type) {
    case "ga":
      return "default";
    case "seminar":
      return "secondary";
    default:
      return "outline";
  }
}

async function HiringSection({ vacancies, locale }: { vacancies: any[]; locale: string }) {
  // Only vacancies with a future deadline, so the section retires itself.
  const openVacancies = vacancies.filter((vacancy) => {
    if (!vacancy.slug || !vacancy.deadline) return false;
    return new Date(vacancy.deadline) >= new Date();
  });

  if (openVacancies.length === 0) return null;
  const t = await getTranslations();

  return (
    <section className="pt-16">
      <Container className="flex flex-col gap-6">
        {openVacancies.map((vacancy) => (
          <div
            key={vacancy._id}
            className="flex flex-col gap-6 rounded-3xl bg-gradient-to-br from-blue-600 to-blue-800 p-8 sm:flex-row sm:items-center sm:justify-between md:p-10"
          >
            <div className="flex flex-col gap-3">
              <Badge variant="secondary" className="w-fit">
                {t("homepage.wereHiring")}
              </Badge>
              <h2 className="text-2xl font-bold text-white md:text-3xl">
                {vacancy.title}
              </h2>
              <p className="text-white/70">
                {t("homepage.applyBy")} <DateComponent dateString={vacancy.deadline} />
                {vacancy.location ? ` · ${vacancy.location}` : ""}
              </p>
            </div>
            <Link
              href={`/${locale}/vacancies/${vacancy.slug}`}
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white/15 px-6 py-2.5 text-sm font-semibold text-white inset-ring-1 inset-ring-white/20 transition-colors hover:bg-white/25"
            >
              {t("homepage.applyNow")} <ArrowNarrowRightIcon />
            </Link>
          </div>
        ))}
      </Container>
    </section>
  );
}

async function NewsSection({ posts, locale }: { posts: any[]; locale: string }) {
  if (posts.length === 0) return null;
  const t = await getTranslations();

  return (
    <section className="py-16">
      <Container className="flex flex-col gap-10 sm:gap-16">
        <div className="flex max-w-2xl flex-col gap-6">
          <div className="flex flex-col gap-2">
            <Subheading>{t("homepage.latestNews")}</Subheading>
          </div>
          <Link
            href={`/${locale}/posts`}
            className="text-sm font-semibold text-gray-900 underline underline-offset-4"
          >
            {t("homepage.viewAll")} →
          </Link>
        </div>
        <div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <Card
                key={post._id}
                href={`/${locale}/posts/${post.slug}`}
                image={
                  <CardImage
                    src={post.image ? urlForImage(post.image)?.size(600, 400).url() : null}
                    alt={post.title}
                  />
                }
                metadata={<DateComponent dateString={post.date} />}
                title={post.title}
                footer={
                  post.author && (
                    <div className="flex items-center gap-2 text-sm">
                      {post.author.picture?.asset?._ref && (
                        <Image
                          src={urlForImage(post.author.picture)?.height(32).width(32).fit("crop").url() || ""}
                          alt={post.author.name || ""}
                          width={32}
                          height={32}
                          className="h-8 w-8 rounded-full object-cover"
                        />
                      )}
                      <span className="text-gray-600">{post.author.name}</span>
                    </div>
                  )
                }
              />
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}

async function EventsSection({ events, locale }: { events: any[]; locale: string }) {
  if (events.length === 0) return null;

  // Show upcoming events (limit to 3)
  const upcomingEvents = events
    .filter((event) => {
      if (!event.start) return false;
      const eventDate = new Date(event.start);
      return eventDate >= new Date();
    })
    .slice(0, 3);

  if (upcomingEvents.length === 0) return null;
  const t = await getTranslations();

  return (
    <section className="py-16">
      <Container className="flex flex-col gap-10 sm:gap-16">
        <div className="flex max-w-2xl flex-col gap-6">
          <div className="flex flex-col gap-2">
            <Subheading>{t("homepage.upcomingEvents")}</Subheading>
          </div>
          <Link
            href={`/${locale}/events`}
            className="text-sm font-semibold text-gray-900 underline underline-offset-4"
          >
            {t("homepage.viewAll")} →
          </Link>
        </div>
        <div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {upcomingEvents.map((event) => (
              <Card
                key={event._id}
                href={getEventUrl(locale, event.slug, event.type)}
                image={
                  <CardImage
                    src={event.image || null}
                    alt={event.title}
                    placeholder={
                      <svg className="w-16 h-16 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    }
                  />
                }
                badge={
                  event.type && (
                    <Badge variant={getEventTypeBadgeVariant(event.type)} className="w-fit">
                      {getEventTypeLabel(event.type, t)}
                    </Badge>
                  )
                }
                title={event.title}
                metadata={
                  <>
                    {event.location && (
                      <div className="mb-2 flex items-center text-sm text-gray-600">
                        <svg
                          className="mr-2 h-4 w-4 shrink-0"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                        </svg>
                        {event.location}
                      </div>
                    )}
                    {event.start && (
                      <div className="mb-4 text-sm text-gray-600">
                        <DateComponent dateString={event.start} />
                      </div>
                    )}
                  </>
                }
                footer={
                  event.slug && (
                    <Link
                      href={getEventUrl(locale, event.slug, event.type)}
                      className="text-gray-900 underline underline-offset-4 font-semibold"
                    >
                      {t("homepage.learnMore")} →
                    </Link>
                  )
                }
              />
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}

async function PartnersSection({
  partners,
  locale,
}: {
  partners: any[];
  locale: string;
}) {
  if (partners.length === 0) return null;
  const t = await getTranslations();

  // Limit to 6 partners for home page
  const featuredPartners = partners.slice(0, 6);

  return (
    <section className="py-16">
      <Container className="flex flex-col gap-10 sm:gap-16">
        <div className="flex max-w-2xl flex-col gap-6">
          <div className="flex flex-col gap-2">
            <Subheading>{t("homepage.ourPartners")}</Subheading>
          </div>
          <Link
            href={`/${locale}/partners`}
            className="text-sm font-semibold text-gray-900 underline underline-offset-4"
          >
            {t("homepage.viewAll")} →
          </Link>
        </div>
        <div>
          <LogoGrid>
            {featuredPartners.map((partner) => (
              <Logo key={partner._id}>
                {partner.logo && (
                  <Image
                    src={partner.logo}
                    alt={partner.title}
                    fill
                    sizes="(max-width: 768px) 50vw, 16vw"
                    className="object-contain opacity-60 transition-opacity hover:opacity-100"
                  />
                )}
              </Logo>
            ))}
          </LogoGrid>
        </div>
      </Container>
    </section>
  );
}

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations();

  // Fetch all data in parallel
  const [members, posts, events, partners, settings, vacancies] = await Promise.all([
    getAllMembers(),
    sanityFetch({
      query: featuredPostsQuery,
      params: { language: locale, quantity: 3 },
    }),
    sanityFetch({ query: eventsQuery, params: { language: locale } }),
    sanityFetch({ query: partnersQuery }),
    sanityFetch({ query: settingsQuery, params: { language: locale } }),
    sanityFetch({ query: vacanciesQuery, params: { language: locale } }),
  ]);

  return (
    <Main>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "International Federation of Liberal Youth",
          alternateName: "IFLRY",
          url: SITE_URL,
          logo: `${SITE_URL}/logo.png`,
          foundingDate: "1947",
          description:
            "The global umbrella organisation for liberal youth organisations, globalising freedom since 1947.",
          sameAs: settings?.footer?.socialLinks
            ?.map((link: any) => link.url)
            .filter(Boolean) || [],
        }}
      />
      {/* Hero Section - World Map */}
      <section id="hero" className={cn('flex flex-col gap-16 px-2 pb-16')}>
        <Wallpaper className="rounded-lg" color="blue">
          <div className="-mx-2 sm:px-6 md:px-12 lg:px-0">
            <Container className="flex flex-col gap-16">
              <div className="flex gap-x-10 gap-y-16 max-lg:flex-col sm:gap-y-24">
                <div className="flex shrink-0 flex-col items-start gap-6 pt-16 sm:pt-32 lg:basis-lg lg:py-40">
                  {settings?.announcementBanner?.enabled && settings?.announcementBanner?.text && (
                    <AnnouncementBadge
                      href={settings.announcementBanner.href || "#"}
                      text={settings.announcementBanner.text}
                      cta={settings.announcementBanner.cta || t("homepage.learnMore")}
                      variant="overlay"
                    />
                  )}
                  <Heading className="max-w-5xl" color="light">
                    {t("homepage.tagline")}
                  </Heading>
                  <div className="flex max-w-3xl flex-col gap-4 text-lg/8 text-white/70">
                    <p>International Federation of Liberal Youth</p>
                  </div>
                  <a
                    href="https://iflry.us4.list-manage.com/subscribe?u=f084df7f03936bcc68ef9dc7d&id=e229b70e26"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-white/15 px-5 py-2.5 text-sm/7 font-medium text-white inset-ring-1 inset-ring-white/10 hover:bg-white/20"
                  >
                    {t("homepage.subscribe")} <ArrowNarrowRightIcon />
                  </a>
                </div>
                <div className="min-h-0 lg:flex-1">
                  <div className="relative h-72 min-h-0 sm:h-92 md:h-125 lg:h-full lg:min-h-0">
                    <div className="absolute inset-y-0 flex min-h-0 w-[100dvw] max-w-none overflow-hidden max-lg:left-[calc(50%-50dvw)] max-lg:rounded-t-lg lg:left-[-8vw] lg:w-[calc(50dvw-8vw)] lg:rounded-tl-lg">
                      <HeroMap members={members} locale={locale} />
                    </div>
                  </div>
                </div>
              </div>
            </Container>
          </div>
        </Wallpaper>
      </section>

      {/* Hiring Section */}
      <HiringSection vacancies={vacancies || []} locale={locale} />

      {/* News Section */}
      <NewsSection posts={posts || []} locale={locale} />

      {/* Events Section */}
      <EventsSection events={events || []} locale={locale} />

      {/* Donation CTA */}
      <section className="py-8 md:py-12">
        <Container>
          <div className="rounded-3xl bg-gradient-to-br from-gray-900 to-gray-800 p-8 md:p-12 text-center">
            <h2 className="mb-4 text-3xl font-bold md:text-4xl text-white">
              {t("homepage.supportHeading")}
            </h2>
            <p className="mb-6 text-lg text-white/70">
              {t("homepage.supportBody")}
            </p>
            <Link
              href={`/${locale}/donation`}
              className="inline-flex items-center gap-2 rounded-full bg-white/15 px-6 py-2.5 text-sm font-semibold text-white inset-ring-1 inset-ring-white/20 transition-colors hover:bg-white/25"
            >
              {t("homepage.donateNow")} <ArrowNarrowRightIcon />
            </Link>
          </div>
        </Container>
      </section>
      {/* Partners Section */}
      <PartnersSection partners={partners || []} locale={locale} />
      
    </Main>
  );
}
