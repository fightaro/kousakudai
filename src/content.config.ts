import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** 1作品 = src/content/works/<slug>.md。ファイル名がそのままURLになる。 */
const works = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/works' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      /** 一覧に出る一文。60字まで。 */
      summary: z.string().max(60),
      kind: z.enum(['play', 'use', 'look']),
      /** 最初に形になった日 */
      date: z.coerce.date(),
      /** 使ったAI。確かなものだけ書く。わからなければ省略。 */
      ai: z.array(z.object({ name: z.string(), role: z.string().optional() })).default([]),
      /** 技術 */
      stack: z.array(z.string()).default([]),
      cover: image(),
      coverAlt: z.string(),
      shots: z.array(z.object({ src: image(), alt: z.string(), caption: z.string().optional() })).default([]),
      /** サイト内で動く版。public/demos/ 以下のパス。 */
      demo: z
        .object({
          path: z.string().regex(/^demos\/.+\.html$/, 'demos/ から始まる .html を指定してください'),
          frame: z.enum(['desktop', 'tablet', 'phone']).default('desktop'),
          /** スマホで開いたときに描く幅(px)。狭い画面に対応した作品だけ書く。省略すると全体を縮める。 */
          phoneWidth: z.number().int().min(320).max(720).optional(),
          /** 操作方法や、キーボードが要るなどの注意 */
          note: z.string().optional(),
        })
        .optional(),
      links: z.array(z.object({ label: z.string(), url: z.url() })).default([]),
      /** 一覧で大きく見せる */
      featured: z.boolean().default(false),
      /** true の間は開発中の画面にだけ出て、公開版には入らない */
      draft: z.boolean().default(false),
    }),
});

export const collections = { works };
