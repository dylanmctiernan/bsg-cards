import type { GlobalConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

/**
 * SiteSettings — all the copy and configuration for the single-page site,
 * organised into tabs so it stays tidy in the admin panel.
 */
export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site Settings',
  access: {
    read: () => true,
    update: isEditorOrAdmin,
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Hero',
          description: 'The top of the page and the fanned "highlights".',
          fields: [
            { name: 'brandName', type: 'text', defaultValue: 'BsG', admin: { description: 'Small logo text in the header.' } },
            { name: 'heroTitle', type: 'text', defaultValue: 'BsG', admin: { description: 'Big headline, first part.' } },
            { name: 'heroTitleAccent', type: 'text', defaultValue: 'Cards', admin: { description: 'Big headline, coloured second part.' } },
            { name: 'makerName', type: 'text', defaultValue: 'Donna', admin: { description: 'Shown as "Made with ♥ by …".' } },
            { name: 'heroButtonLabel', type: 'text', defaultValue: 'open the cards' },
            // The fanned hero cards are now their own global — see "Homepage Fan".
          ],
        },
        {
          label: 'About',
          fields: [
            { name: 'aboutHeading', type: 'text', defaultValue: 'About' },
            {
              name: 'aboutBody',
              type: 'textarea',
              defaultValue:
                'Homemade cards at the kitchen table with ink and watercolour, no two of them quite the same',
            },
            { name: 'customHeading', type: 'text', defaultValue: 'Custom orders' },
            {
              name: 'customBody',
              type: 'textarea',
              defaultValue: 'If you want a card, I could make you one — send me a note.',
              admin: { description: 'Ends with a "send me a note" email link automatically.' },
            },
          ],
        },
        {
          label: 'Out & about',
          fields: [
            { name: 'locationsHeading', type: 'text', defaultValue: 'Out and about' },
            { name: 'fairsTitle', type: 'text', defaultValue: 'Seasonal craft fairs' },
            {
              name: 'fairsNote',
              type: 'textarea',
              defaultValue: 'A few weekends each fall and winter.',
            },
          ],
        },
        {
          label: 'Contact',
          fields: [
            { name: 'contactHeading', type: 'text', defaultValue: 'Send a note' },
            { name: 'email', type: 'email', defaultValue: 'hello@bsg.cards' },
            { name: 'instagramUrl', type: 'text', defaultValue: 'https://instagram.com' },
            { name: 'instagramHandle', type: 'text', defaultValue: '@bsgcards' },
          ],
        },
        {
          label: 'Footer',
          fields: [
            { name: 'footerLocation', type: 'text', defaultValue: 'BsG Cards · Kingston, Ontario' },
            { name: 'footerSignoff', type: 'text', defaultValue: 'painted and signed by Donna' },
          ],
        },
        {
          label: 'Cards',
          fields: [
            {
              name: 'density',
              type: 'select',
              defaultValue: 'comfortable',
              options: [
                { label: 'Compact', value: 'compact' },
                { label: 'Comfortable', value: 'comfortable' },
                { label: 'Airy', value: 'airy' },
              ],
              admin: { description: 'How wide the cards columns are.' },
            },
          ],
        },
      ],
    },
  ],
}
