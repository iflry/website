import { notFound, redirect } from "next/navigation";

import { sanityFetch } from "@/sanity/lib/fetch";
import { redirectByPathQuery } from "@/sanity/lib/queries";

type Props = {
  params: Promise<{ locale: string; rest: string[] }>;
};

/**
 * Catch-all for paths no other route claims. If an editor configured a
 * Redirect document for the path (e.g. /reduced-fee), forward there;
 * otherwise 404. The lookup is tagged "redirect", so the webhook refreshes
 * it whenever a Redirect document changes.
 */
export default async function Page({ params }: Props) {
  const { rest } = await params;
  const path = `/${rest.map((segment) => decodeURIComponent(segment)).join("/")}`;

  const match = await sanityFetch({ query: redirectByPathQuery, params: { path } });
  if (match?.destination) {
    redirect(match.destination);
  }

  notFound();
}
