/** サイト全体の名前と文言。ここだけ直せば全ページに反映される。 */
export const SITE = {
  name: '工作台',
  tagline: 'AIといっしょに作ったアプリ、ゲーム、サイトを並べています。多くはこの場で動かせます。',
  description: 'AIといっしょに作ったアプリ、ゲーム、サイトの作品置き場。',
} as const;

/** 作品の種類。並び順が絞り込みボタンの順になる。 */
export const KINDS = {
  play: { label: 'あそぶ', note: 'ゲーム' },
  use: { label: 'つかう', note: 'アプリ' },
  look: { label: 'ながめる', note: 'サイト・映像' },
} as const;

export type Kind = keyof typeof KINDS;
