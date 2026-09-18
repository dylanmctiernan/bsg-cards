import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

/**
 * Submissions — notes sent through the "Send a note" contact form.
 * Anyone can create one; only logged-in admins can read them.
 */
export const Submissions: CollectionConfig = {
  slug: 'submissions',
  labels: {
    singular: 'Note',
    plural: 'Notes',
  },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'occasion', 'createdAt'],
    description: 'Messages sent through the contact form.',
    group: 'Inbox',
  },
  access: {
    // The public form can create a submission…
    create: () => true,
    // …but only content editors / admins may read / manage them.
    read: isEditorOrAdmin,
    update: isEditorOrAdmin,
    delete: isEditorOrAdmin,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'email',
      type: 'email',
      required: true,
    },
    {
      name: 'occasion',
      type: 'text',
      admin: { description: 'The occasion / who the card is for (optional).' },
    },
    {
      name: 'message',
      type: 'textarea',
      required: true,
    },
  ],
}
