/** Stamps for cards. "x:" ones are the gold prints that come with a packaging code. */
export type StampGroup = 'basic' | 'friends' | 'moments' | 'season' | 'gold';
export interface StampDef { id: string; group: StampGroup; en: [string, string?]; id_: [string, string?]; pack?: string }
const s = (group: StampGroup, id: string, en: [string, string?], id_: [string, string?], pack?: string): StampDef => ({ id, group, en, id_, pack });
export const STAMP_LIST: StampDef[] = [
  s('basic', 'mushroom', ['Mushroom'], ['Jamur']), s('basic', 'star', ['Star'], ['Bintang']), s('basic', 'heart', ['Heart'], ['Hati']), s('basic', 'tulip', ['Tulip'], ['Tulip']),
  s('basic', 'snail', ['Snail'], ['Siput']), s('basic', 'cupcake', ['Cupcake'], ['Cupcake']), s('basic', 'butterfly', ['Butterfly'], ['Kupu-kupu']), s('basic', 'moon', ['Moon'], ['Bulan']),
  s('friends', 'bunny', ['Momo', 'Write back to a letter from Momo.'], ['Momo', 'Balas surat dari Momo.']),
  s('friends', 'bear', ['Kuma', 'Write back to a letter from Kuma.'], ['Kuma', 'Balas surat dari Kuma.']),
  s('friends', 'kitty', ['Mochi', 'Write back to a letter from Mochi.'], ['Mochi', 'Balas surat dari Mochi.']),
  s('friends', 'fox', ['Kitsu', 'Write back to a letter from Kitsu.'], ['Kitsu', 'Balas surat dari Kitsu.']),
  s('friends', 'frog', ['Kero', 'Write back to a letter from Kero.'], ['Kero', 'Balas surat dari Kero.']),
  s('friends', 'bee', ['Buzzy', 'Write back to a letter from Buzzy.'], ['Buzzy', 'Balas surat dari Buzzy.']),
  s('friends', 'seashell', ['The sea', 'Read how Slowpoke’s journey ends.'], ['Laut', 'Baca akhir perjalanan Slowpoke.']),
  s('moments', 'starJar', ['Star jar', 'Fold your first star.'], ['Toples bintang', 'Lipat bintang pertamamu.']),
  s('moments', 'rainbow', ['Rainbow', 'Fill a whole star jar.'], ['Pelangi', 'Penuhi satu toples bintang.']),
  s('moments', 'cloud', ['Soft cloud', 'Breathe with Yumori for a minute.'], ['Awan lembut', 'Tarik napas bersama Yumori satu menit.']),
  s('moments', 'balloon', ['Balloon', 'Send 5 cards.'], ['Balon', 'Kirim 5 kartu.']),
  s('moments', 'sunflower', ['Sunflower', 'Open a letter from your past self.'], ['Bunga matahari', 'Buka surat dari dirimu yang dulu.']),
  s('season', 'snowflake', ['Snowflake', 'Visit in December or early January.'], ['Kepingan salju', 'Mampir di bulan Desember atau awal Januari.']),
  s('season', 'lanternGlow', ['Lantern', 'Visit during Ramadan.'], ['Lentera', 'Mampir di bulan Ramadan.']),
  s('season', 'treeSakura', ['Sakura', 'Visit from late March to mid April.'], ['Sakura', 'Mampir di akhir Maret sampai pertengahan April.']),
  s('season', 'flagRedWhite', ['Merdeka', 'Visit in August.'], ['Merdeka', 'Mampir di bulan Agustus.']),
  s('gold', 'x:crown', ['Golden crown'], ['Mahkota emas'], 'royal'), s('gold', 'x:bunny', ['Golden bunny'], ['Kelinci emas'], 'bunny'),
  s('gold', 'x:teacup', ['Golden teacup'], ['Cangkir emas'], 'artisan'), s('gold', 'x:moon', ['Golden moon'], ['Bulan emas'], 'starlight'),
];
export const STAMP_GROUPS: StampGroup[] = ['basic', 'friends', 'moments', 'season', 'gold'];
export const stampById = (id: string) => STAMP_LIST.find((x) => x.id === id);
export const stampName = (d: StampDef, lang: 'en' | 'id') => (lang === 'id' ? d.id_ : d.en)[0];
export const stampHow = (d: StampDef, lang: 'en' | 'id') => (lang === 'id' ? d.id_ : d.en)[1] ?? '';
export const seasonStamp: Record<string, string> = { winter: 'snowflake', ramadan: 'lanternGlow', hanami: 'treeSakura', merdeka: 'flagRedWhite' };
