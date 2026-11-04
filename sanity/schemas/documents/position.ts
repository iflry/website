import { UsersIcon } from "@sanity/icons";
import { defineField, defineType } from "sanity";
import roleSectionType from "./roleSection";

// A specific role/title within a section (e.g. President, Executive Director).
// Adding a new staff role = create one of these; no code change or deploy needed.
export default defineType({
  name: "position",
  title: "Position",
  icon: UsersIcon,
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "internationalizedArrayString",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "section",
      title: "Section",
      type: "reference",
      to: [{ type: roleSectionType.name }],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "sortOrder",
      title: "Sort Order",
      description: "Order within the section (lower first).",
      type: "number",
    }),
    defineField({
      name: "alwaysShow",
      title: "Always show (even when vacant)",
      description:
        "Render a 'Vacant' tile for this position even when no one currently holds it (e.g. President, Treasurer).",
      type: "boolean",
      initialValue: false,
    }),
  ],
  preview: {
    select: { title: "title", section: "section.title", order: "sortOrder" },
    prepare({ title, section, order }) {
      const en = Array.isArray(title)
        ? (title as any[]).find((t) => t._key === "en")?.value
        : undefined;
      const sec = Array.isArray(section)
        ? (section as any[]).find((t) => t._key === "en")?.value
        : undefined;
      return {
        title: en || "Untitled position",
        subtitle: [sec, order !== undefined && order !== null ? `#${order}` : null]
          .filter(Boolean)
          .join(" · "),
      };
    },
  },
});
