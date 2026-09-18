import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
    create: isEditorOrAdmin,
    update: isEditorOrAdmin,
    delete: isEditorOrAdmin,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: false,
    },
  ],
  upload: {
    // Faithful to the design: cards are shown small in the hero fan and larger
    // in the gallery / lightbox. Generate matching sizes so we never ship the
    // full-resolution original to the browser.
    imageSizes: [
      { name: 'thumbnail', width: 400, height: undefined, position: 'centre' },
      { name: 'card', width: 800, height: undefined, position: 'centre' },
    ],
    focalPoint: false,
    mimeTypes: ['image/*'],
  },
}
