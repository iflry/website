import { LinkIcon } from "@sanity/icons";
import { defineField, defineType } from "sanity";

/**
 * A short link on iflry.org (e.g. /reduced-fee) that forwards to an external
 * destination (a Tally or Google form, a drive folder, …). Editors can change
 * the destination without touching the site. Footer links can point at a
 * redirect so the two stay in sync.
 */
export default defineType({
  name: "redirect",
  title: "Redirect",
  icon: LinkIcon,
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      description: "Internal name, e.g. “Reduced Membership Fee Application”.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "path",
      title: "Path on iflry.org",
      type: "string",
      description:
        "Starts with a slash, lowercase letters, digits and dashes only, e.g. /reduced-fee. Must not clash with an existing page (events, posts, people, …).",
      validation: (rule) =>
        rule
          .required()
          .regex(/^\/[a-z0-9-]+(\/[a-z0-9-]+)*$/, {
            name: "path",
            invert: false,
          })
          .error("Use the form /some-path (lowercase letters, digits, dashes)."),
    }),
    defineField({
      name: "destination",
      title: "Destination URL",
      type: "url",
      description: "Where visitors are sent, e.g. https://tally.so/r/6DexLB.",
      validation: (rule) =>
        rule.required().uri({ scheme: ["http", "https"] }),
    }),
  ],
  preview: {
    select: { title: "title", path: "path", destination: "destination" },
    prepare({ title, path, destination }) {
      return { title, subtitle: `${path} → ${destination}` };
    },
  },
});
