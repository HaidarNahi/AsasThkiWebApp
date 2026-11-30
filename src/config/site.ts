export const site = {
  url: 'https://asasthaki.dev',
  email: 'hello@asasthaki.dev',
  phone: { display: '+964 780 705 5862', href: 'tel:+9647807055862' },
  whatsapp: 'https://wa.me/message/5P3BDEQP6BJLE1',
  instagram: { handle: '@asasthaki.dev', href: 'https://www.instagram.com/asasthaki.dev/' },
} as const;
/** Anything that isn't a production build is kept out of search engines. */
export const isProduction = process.env.SITE_ENV === 'production';
