import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

const slugify = (v: string) =>
  v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/**
 * Cards — the handmade greeting cards shown in the gallery and (a curated
 * subset) in the hero fan. Everything here is editable in the admin panel.
 */
export const Cards: CollectionConfig = {
  slug: 'cards',
  labels: {
    singular: 'Card',
    plural: 'Cards',
  },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'categories', 'image', 'order'],
    description: 'The cards shown on the site. Drag the "order" number to reorder.',
  },
  access: {
    read: () => true,
    create: isEditorOrAdmin,
    update: isEditorOrAdmin,
    delete: isEditorOrAdmin,
  },
  defaultSort: 'order',
  hooks: {
    beforeChange: [
      ({ data }) => {
        // Auto-fill the URL slug from the name when not set.
        if (data && !data.slug && data.name) data.slug = slugify(data.name)
        return data
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      admin: { description: 'The card title shown under the image, e.g. "Bee with a bouquet".' },
    },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'URL for this card (e.g. /cards/bee-with-a-bouquet). Auto-filled from the name.',
      },
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      required: true,
      admin: { description: 'A portrait (3:4) photo of the card works best.' },
    },
    {
      name: 'order',
      type: 'number',
      defaultValue: 0,
      admin: {
        position: 'sidebar',
        description: 'Lower numbers appear first on the cards page.',
        step: 1,
      },
    },
  ],
}
