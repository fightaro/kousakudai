import { getCollection, type CollectionEntry } from 'astro:content';

export type Work = CollectionEntry<'works'>;

/** 公開する作品を新しい順に返す。下書きは開発中だけ含める。 */
export async function getWorks(): Promise<Work[]> {
  const works = await getCollection('works', ({ data }) => import.meta.env.DEV || !data.draft);
  return works.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf() || a.id.localeCompare(b.id));
}

/** サイトの置き場所（base）を前につけたURL。内部リンクは必ずこれを通す。 */
export function url(path = ''): string {
  return `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
}

/** 2026.12 */
export function ym(date: Date): string {
  return `${date.getUTCFullYear()}.${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}
