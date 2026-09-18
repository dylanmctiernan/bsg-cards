import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

/**
 * Locations — the markets and shops where the cards can be found in person.
 * Rendered as the "Out and about" cards, each with an embedded map.
 */
export const Locations: CollectionConfig = {
  slug: 'locations',
  labels: {
    singular: 'Location',
    plural: 'Locations',
  },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'where', 'days', 'hours', 'order'],
    description: 'Markets and shops shown in the "Out and about" section.',
  },
  access: {
    read: () => true,
    create: isEditorOrAdmin,
    update: isEditorOrAdmin,
    delete: isEditorOrAdmin,
  },
  defaultSort: 'order',
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      admin: { description: 'e.g. "Kingston Public Market".' },
    },
    {
      name: 'where',
      type: 'text',
      admin: { description: 'The address or a short "where to find it" line.' },
    },
    {
      name: 'days',
      type: 'text',
      admin: { description: 'e.g. "Sat & Tue".' },
    },
    {
      name: 'hours',
      type: 'text',
      admin: { description: 'e.g. "8am – 4pm".' },
    },
    {
      name: 'season',
      type: 'text',
      admin: { description: 'e.g. "April through November · rain or shine".' },
    },
    {
      name: 'mapEmbedUrl',
      type: 'text',
      label: 'Map embed URL',
      admin: {
        description:
          'An OpenStreetMap (or Google Maps) embed URL. On openstreetmap.org use Share → "HTML" and copy the iframe src.',
      },
    },
    {
      name: 'directionsUrl',
      type: 'text',
      label: 'Directions link',
      admin: { description: 'A "Get directions" link, e.g. a Google Maps search URL.' },
    },
    {
      name: 'order',
      type: 'number',
      defaultValue: 0,
      admin: {
        position: 'sidebar',
        description: 'Lower numbers appear first.',
        step: 1,
      },
    },
  ],
}
