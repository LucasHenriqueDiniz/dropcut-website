import { copy, type Lang } from './copy';
import { CHECKED, PATHS, PUBLISHED, guides, type GuideId } from './guides';

const SITE = 'https://dropcut.lucashdo.com';

/** What search engines read about a guide: who wrote it, when, and where it sits. */
export function articleData(id: GuideId, lang: Lang, image: string, more: object[] = []) {
  const t = guides[lang][id];
  const url = SITE + PATHS[id][lang];
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: t.title,
      description: t.description,
      image: SITE + image,
      inLanguage: copy[lang].html,
      datePublished: PUBLISHED,
      dateModified: CHECKED,
      mainEntityOfPage: url,
      author: { '@type': 'Person', name: 'Lucas Diniz', url: 'https://lucashdo.com' },
      publisher: { '@type': 'Organization', name: 'DropCut', url: SITE, logo: `${SITE}/icon.png` },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'DropCut', item: `${SITE}${lang === 'pt' ? '/' : '/en/'}` },
        { '@type': 'ListItem', position: 2, name: t.nav, item: url },
      ],
    },
    ...more,
  ];
}
