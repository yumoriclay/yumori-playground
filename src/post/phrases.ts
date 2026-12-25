/** what cards are for, with ready-made lines (kept under the 200 letters a card holds) */
export const OCCASIONS = [
  { id: 'birthday', icon: 'cake', paper: 'party', art: 'cake' },
  { id: 'thanks', icon: 'flower', paper: 'berry', art: 'y:love' },
  { id: 'cheer', icon: 'star', paper: 'sky', art: 'rainbow' },
  { id: 'miss', icon: 'teacup', paper: 'lavender', art: 'teacup' },
  { id: 'sorry', icon: 'tulip', paper: 'gingham', art: 'y:shy' },
  { id: 'congrats', icon: 'crown', paper: 'party', art: 'y:sparkle' },
  { id: 'love', icon: 'heart', paper: 'sakura', art: 'y:happy' },
  { id: 'night', icon: 'moon', paper: 'night', art: 'y:cozy' },
];
export const PHRASES: Record<string, { en: string; id: string }[]> = {
  birthday: [
    { en: 'Happy birthday! May your day be as sweet as strawberry cake.', id: 'Selamat ulang tahun! Semoga harimu semanis kue stroberi.' },
    { en: 'Another year of you. The world is luckier for it!', id: 'Bertambah satu tahun lagi. Dunia beruntung punya kamu!' },
    { en: 'Make a wish! I hope this is your softest, brightest year yet.', id: 'Ayo buat permohonan! Semoga ini jadi tahunmu yang paling hangat dan cerah.' },
  ],
  thanks: [
    { en: 'Thank you! Your kindness stayed with me all day.', id: 'Terima kasih! Kebaikanmu terasa hangat sepanjang hari.' },
    { en: 'A little card for a big thank you.', id: 'Kartu kecil untuk terima kasih yang besar.' },
    { en: 'Thank you for being there. It meant more than you know.', id: 'Terima kasih sudah ada untukku. Artinya lebih besar dari yang kamu tahu.' },
  ],
  cheer: [
    { en: 'You can do this! One small step at a time.', id: 'Kamu pasti bisa! Satu langkah kecil dulu, ya.' },
    { en: 'Hard days pass, and I’m cheering for you through this one.', id: 'Hari yang berat akan berlalu, dan aku mendukungmu melewatinya.' },
    { en: 'Remember to rest, drink some water, and be gentle with yourself.', id: 'Jangan lupa istirahat, minum air, dan sayangi dirimu, ya.' },
  ],
  miss: [
    { en: 'I miss you! Let’s have tea together soon.', id: 'Aku kangen kamu! Ayo minum teh bareng lagi.' },
    { en: 'I saw something cute today and thought of you.', id: 'Hari ini aku lihat sesuatu yang lucu, lalu teringat kamu.' },
    { en: 'Far away, but always close to my heart.', id: 'Jauh di mata, tapi selalu dekat di hati.' },
  ],
  sorry: [
    { en: 'I’m sorry. You matter to me, and I want to make it right.', id: 'Maafkan aku, ya. Kamu berarti buatku, dan aku ingin memperbaikinya.' },
    { en: 'I’m sorry I hurt you. I’ll listen whenever you’re ready.', id: 'Maaf sudah menyakitimu. Aku siap mendengarkan kapan pun kamu mau.' },
    { en: 'Can we be friends again? I brought a tulip.', id: 'Kita baikan, yuk? Aku bawakan bunga tulip.' },
  ],
  congrats: [
    { en: 'You did it! I’m so proud of you!', id: 'Kamu berhasil! Aku bangga sekali padamu!' },
    { en: 'All your hard work bloomed. Congratulations!', id: 'Semua kerja kerasmu akhirnya mekar. Selamat, ya!' },
    { en: 'Hooray for you! Time to celebrate.', id: 'Hore untukmu! Saatnya merayakan.' },
  ],
  love: [
    { en: 'No special reason. I just want you to smile today.', id: 'Tidak ada alasan khusus. Aku cuma ingin kamu tersenyum hari ini.' },
    { en: 'You make ordinary days feel magical.', id: 'Kamu membuat hari biasa terasa ajaib.' },
    { en: 'I’m really glad you’re in my life.', id: 'Aku senang sekali kamu ada di hidupku.' },
  ],
  night: [
    { en: 'Good night! May your dreams be soft like clouds.', id: 'Selamat tidur! Semoga mimpimu selembut awan.' },
    { en: 'You did enough today. Rest well.', id: 'Hari ini kamu sudah cukup berusaha. Istirahat yang nyenyak, ya.' },
    { en: 'The moon is keeping watch. Sleep tight!', id: 'Bulan sedang berjaga. Tidur yang nyenyak, ya!' },
  ],
};
