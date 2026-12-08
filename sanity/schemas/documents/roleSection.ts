import { ThLargeIcon } from "@sanity/icons";
import { defineField, defineType } from "sanity";

// A top-level grouping on the People page (e.g. Bureau, Office, Regional
// Representatives). Order and (localized) titles are editor-controlled; `key` is
// only needed when a section needs bespoke rendering in code.
export default defineType({
  name: "roleSection",
  title: "Role Section",
  icon: ThLargeIcon,
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "internationalizedArrayString",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "key",
      title: "Special behaviour",
      description:
        "Only set this when a section needs bespoke rendering. 'Bureau' enables the region + responsibilities hover overlay; 'Regional Representatives' shows the regional network. Leave empty for a standard section (name, role, email only).",
      type: "string",
      options: {
        list: [
          { title: "Bureau (region + responsibilities overlay)", value: "bureau" },
          { title: "Regional Representatives (shows network)", value: "regional-representative" },
          { title: "Office", value: "office" },
          { title: "Ombudsperson", value: "ombudsperson" },
          { title: "Honorary Members", value: "honorary-member" },
          { title: "Advisory Council", value: "advisory-council" },
          { title: "Individual Members", value: "individual-member" },
        ],
      },
    }),
    defineField({
      name: "sortOrder",
      title: "Sort Order",
      description: "Lower numbers appear first on the People page.",
      type: "number",
    }),
  ],
  preview: {
    select: { title: "title", subtitle: "sortOrder" },
    prepare({ title, subtitle }) {
      const en = Array.isArray(title)
        ? (title as any[]).find((t) => t._key === "en")?.value
        : undefined;
      return {
        title: en || "Untitled section",
        subtitle: subtitle !== undefined && subtitle !== null ? `#${subtitle}` : undefined,
      };
    },
  },
});
