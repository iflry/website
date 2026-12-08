import { SchemaIcon } from "@sanity/icons";
import { defineField, defineType } from "sanity";
import personType from './person';
import regionalNetworkType from './regionalNetwork';

export default defineType({
  name: "role",
  title: "Role",
  icon: SchemaIcon,
  type: "document",
  fieldsets: [
    {
      name: 'bureau',
      title: 'Bureau details',
      description: 'Only shown for Bureau positions on the People page.',
      options: { collapsible: true, collapsed: true },
    },
  ],
  fields: [
    defineField({
        name: 'position',
        title: 'Position',
        description: 'The section and title for this role. Manage the available options under "Positions" and "Role Sections".',
        type: 'reference',
        to: [{ type: 'position' }],
        validation: (rule) => rule.required(),
    }),
    defineField({
        name: 'person',
        title: 'Person',
        description: 'Leave empty to mark this role as vacant.',
        type: 'reference',
        to: [{ type: personType.name }],
    }),
    defineField({
        name: 'title',
        title: 'Title override',
        description: 'Optional. Overrides the position label for this specific person (e.g. a custom job title).',
        type: 'string',
    }),
    defineField({
        name: "email",
        title: "Email",
        type: "email",
    }),
    defineField({
        name: "start",
        title: "Start",
        type: "date",
        validation: (rule) => rule.required(),
        initialValue: () => new Date().toISOString().split('T')[0],
    }),
    defineField({
        name: "end",
        title: "End",
        type: "date",
    }),
    defineField({
        name: 'organization',
        title: 'Regional Network',
        description: 'Only used for Regional Representatives.',
        type: 'reference',
        to: [{ type: regionalNetworkType.name }],
    }),
    defineField({
        name: 'buddyRegions',
        title: 'Bureau Buddy Regions',
        description: 'Regions this Bureau member is the buddy for. Shown as tags on the People page.',
        type: 'array',
        of: [{ type: 'reference', to: [{ type: 'bureauRegion' }] }],
        fieldset: 'bureau',
    }),
    defineField({
        name: 'focus',
        title: 'Focus',
        description: 'Short focus/portfolio label shown at the top of the People page hover.',
        type: 'string',
        fieldset: 'bureau',
    }),
    defineField({
        name: 'regionalResponsibility',
        title: 'Regional Responsibility',
        description: 'Free-text regional remit shown in the People page hover, e.g. "Africa (support)".',
        type: 'string',
        fieldset: 'bureau',
    }),
    defineField({
        name: 'responsibilities',
        title: 'Key Responsibilities',
        description: 'Portfolio items revealed on hover/tap on the People page.',
        type: 'array',
        of: [{ type: 'string' }],
        fieldset: 'bureau',
    }),
  ],
  preview: {
    select: {
        name: 'person.name',
        picture: 'person.picture',
        positionTitle: 'position.title',
        title: 'title',
    },
    prepare({ name, picture, positionTitle, title }) {
      const en = Array.isArray(positionTitle)
        ? (positionTitle as any[]).find((t) => t._key === 'en')?.value
        : undefined;
      return {
        title: name || 'Vacant',
        subtitle: title || en,
        media: picture,
      };
    }
  }
})
