import type { MetadataRoute } from 'next';
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE } from '@/lib/site-config';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_TITLE,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    start_url: '/',
    display: 'standalone',
    background_color: '#F9FAFC',
    theme_color: '#4F46E5',
    lang: 'ko',
    icons: [
      {
        src: '/nasapick-icon.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}

