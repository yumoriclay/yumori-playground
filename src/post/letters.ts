import type { Expression } from '../components/Yumori';

type Both = { en: string; id: string };
export type Sender = 'yumori' | 'bunny' | 'snail' | 'bear' | 'kitty' | 'fox' | 'frog' | 'bee';
export const SENDERS: Record<Sender, { name: string; paper: string; ink: string }> = {
  yumori: { name: 'Yumori', paper: '#fff0f5', ink: '#d9557f' }, bunny: { name: 'Momo', paper: '#fff3ea', ink: '#d9764a' },
  snail: { name: 'Slowpoke', paper: '#f3eeff', ink: '#8a68cf' }, bear: { name: 'Kuma', paper: '#fff6de', ink: '#a8772c' },
  kitty: { name: 'Mochi', paper: '#eef6ff', ink: '#4f85c0' }, fox: { name: 'Kitsu', paper: '#fff0e2', ink: '#cf6a35' },
  frog: { name: 'Kero', paper: '#eafaee', ink: '#3f9c72' }, bee: { name: 'Buzzy', paper: '#fffbdc', ink: '#a87f14' },
};
export interface Letter { from: Sender; art: string; text: Both; replies: [Both, Both]; back: [Both, Both] }
const L = (from: Sender, art: string, en: string, id: string, r: [string, string, string, string], b: [string, string, string, string]): Letter =>
  ({ from, art, text: { en, id }, replies: [{ en: r[0], id: r[1] }, { en: r[2], id: r[3] }], back: [{ en: b[0], id: b[1] }, { en: b[2], id: b[3] }] });

/** one arrives each day, in this order (Slowpoke's trip to the sea is told in six parts) */
export const LETTERS: Letter[] = [
  L('yumori', 'mushroom', 'Welcome to my post office! I painted the mailbox pink, and a little on my nose too. My friends will write to you here. Is it okay if I write first?', 'Selamat datang di kantor posku! Kotak suratnya kucat merah muda, dan hidungku ikut kena sedikit. Teman-temanku akan menulis untukmu di sini. Boleh aku yang pertama?',
    ['Of course!', 'Tentu boleh!', 'You have paint on your nose!', 'Masih ada cat di hidungmu!'], ['Yay! I’ll save the nicest paper for you.', 'Hore! Kertas yang paling cantik kusimpan untukmu.', 'Oh no… then I’ll call it my postman nose.', 'Aduh… kalau begitu ini namanya hidung tukang pos.']),
  L('snail', 'snail', 'Hello. I have decided to see the sea. I packed one leaf and one hat. I left this morning and I can still see my house. It’s a very nice view.', 'Halo. Aku memutuskan untuk melihat laut. Bekalku satu daun dan satu topi. Aku berangkat tadi pagi dan rumahku masih kelihatan. Pemandangannya bagus sekali.',
    ['Have a safe trip!', 'Hati-hati di jalan!', 'Bring me a seashell?', 'Bawakan aku kerang, ya?'], ['Thank you. Safe is my normal speed.', 'Terima kasih. Hati-hati memang kecepatanku.', 'A shell? I already wear one. But I will find yours.', 'Kerang? Aku sudah memakai cangkang. Tapi akan kucarikan untukmu.']),
  L('bunny', 'carrot', 'Hi hi hi! I planted ten carrots and counted them every hour. They did not grow while I looked. So I closed my eyes, and… I fell asleep. When I woke up, there was a leaf!', 'Hai hai hai! Aku menanam sepuluh wortel dan menghitungnya setiap jam. Mereka tidak tumbuh saat kulihat. Jadi aku memejamkan mata, lalu… ketiduran. Waktu bangun, ada daunnya!',
    ['Good things take time', 'Yang baik butuh waktu', 'Take a nap again!', 'Tidur lagi saja!'], ['That’s what Slowpoke says too. Very slowly.', 'Slowpoke juga bilang begitu. Pelan sekali bilangnya.', 'Great idea! Gardening is my favourite sleep.', 'Ide bagus! Berkebun adalah tidur favoritku.']),
  L('bear', 'honey', 'Good day. I made honey tea and poured two cups by mistake. Then I thought: maybe it wasn’t a mistake. The second one is yours. Drink something warm today, all right?', 'Selamat siang. Aku membuat teh madu dan tidak sengaja menuang dua cangkir. Lalu kupikir, mungkin itu bukan tidak sengaja. Cangkir kedua untukmu. Hari ini minum yang hangat, ya?',
    ['Thank you, Kuma', 'Terima kasih, Kuma', 'I’ll bring the cookies', 'Aku bawa kuenya'], ['You’re welcome. The chair next to me is always free.', 'Sama-sama. Kursi di sebelahku selalu kosong untukmu.', 'Cookies! Now it’s a proper tea party.', 'Kue! Sekarang jadi pesta teh sungguhan.']),
  L('yumori', 'cloud', 'Today I saw a cloud shaped exactly like a pancake. I waited with a plate for a long time. No pancake fell. It was still a good day. What shape would your cloud be?', 'Hari ini aku melihat awan yang bentuknya persis pancake. Aku menunggu lama sambil membawa piring. Tidak ada pancake yang jatuh. Tapi harinya tetap menyenangkan. Awanmu bentuknya apa?',
    ['A sleepy cat', 'Kucing mengantuk', 'A giant strawberry', 'Stroberi raksasa'], ['Shh, then let’s tiptoe under it.', 'Sst, kalau begitu kita jalan jinjit di bawahnya.', 'I’ll bring a much bigger plate!', 'Aku akan bawa piring yang jauh lebih besar!']),
  L('snail', 'signpost', 'I reached the signpost. It says “Sea: far”. A ladybug asked if I was sad about it. I said no, far only means there is more to see on the way.', 'Aku sampai di papan arah. Tulisannya “Laut: jauh”. Seekor kepik bertanya apakah aku sedih. Kubilang tidak, jauh artinya lebih banyak yang bisa dilihat di jalan.',
    ['I love that', 'Aku suka itu', 'How is your hat?', 'Topimu apa kabar?'], ['You may borrow the thought whenever you like.', 'Pikiran itu boleh kamu pinjam kapan saja.', 'It is on the ladybug now. We are sharing.', 'Sekarang dipakai si kepik. Kami bergantian.']),
  L('kitty', 'ribbon', 'Um… hello. I’m Mochi. I wrote this letter four times because my writing was wobbly. Then I noticed the wobbly one was the cutest. So here it is.', 'Em… halo. Aku Mochi. Surat ini kutulis empat kali karena tulisanku miring-miring. Lalu aku sadar yang miring justru paling lucu. Jadi ini dia.',
    ['It’s perfect like this', 'Begini sudah sempurna', 'Wobbly is cute', 'Miring itu lucu'], ['Oh… thank you. I’m hiding behind my tail now.', 'Oh… terima kasih. Sekarang aku sembunyi di balik ekorku.', 'Then I’ll wobble proudly.', 'Kalau begitu aku akan miring dengan bangga.']),
  L('fox', 'lamp', 'Psst. Kitsu here. I hid something in this letter. It’s a compliment. Did you find it? No? Fine, I’ll tell you: you are very good at making people feel welcome.', 'Psst. Ini Kitsu. Aku menyembunyikan sesuatu di surat ini. Isinya pujian. Ketemu? Belum? Baiklah, kuberi tahu: kamu pandai membuat orang lain merasa diterima.',
    ['Sneaky fox!', 'Dasar rubah usil!', 'You too, Kitsu', 'Kamu juga, Kitsu'], ['The sneakiest. Check your pockets for a second one.', 'Paling usil. Coba cek sakumu, siapa tahu ada satu lagi.', 'Hey! I’m supposed to do the surprising.', 'Hei! Yang bertugas memberi kejutan itu aku.']),
  L('yumori', 'teacup', 'I tried to juggle three teacups. Now I know how to juggle zero teacups. Kuma says trying counts. Did you try something new lately?', 'Aku mencoba melempar-lempar tiga cangkir teh. Sekarang aku tahu caranya melempar nol cangkir. Kata Kuma, mencoba saja sudah dihitung. Belakangan ini kamu mencoba hal baru?',
    ['Yes, something small', 'Iya, hal kecil', 'Not yet', 'Belum'], ['Small counts double! That’s a mushroom rule.', 'Yang kecil dihitung dua kali! Itu aturan jamur.', 'No rush. New things are patient.', 'Santai saja. Hal baru itu sabar, kok.']),
  L('frog', 'milk', 'Ribbit! It rained and I found eleven puddles. I gave them all names. The best one is called Splash. If you see a puddle today, say hello from Kero!', 'Krok! Tadi hujan dan aku menemukan sebelas genangan. Semuanya kuberi nama. Yang terbaik namanya Cipluk. Kalau hari ini kamu melihat genangan, sampaikan salam dari Kero!',
    ['Hello, Splash!', 'Halo, Cipluk!', 'I’ll wear boots', 'Aku pakai sepatu bot'], ['Splash says: splash!', 'Kata Cipluk: cipluk!', 'Smart! I have built-in boots.', 'Pintar! Kakiku sudah sepatu bot.']),
  L('snail', 'bush', 'It rained on the way. I went inside my shell and listened. Did you know rain sounds different when you are not trying to run from it?', 'Di jalan turun hujan. Aku masuk ke cangkang dan mendengarkan. Tahukah kamu, suara hujan terasa berbeda kalau kita tidak sedang lari darinya?',
    ['I like rain too', 'Aku juga suka hujan', 'Stay dry!', 'Jangan basah, ya!'], ['Then we heard the same song today.', 'Berarti hari ini kita mendengar lagu yang sama.', 'My house has a very good roof.', 'Atap rumahku bagus sekali.']),
  L('bee', 'sunflower', 'Bzz! Quick letter, busy day! I visited forty flowers. At flower forty-one I stopped and just sat there. It was the best flower. Remember to sit on your flower too! Bzz!', 'Bzz! Surat kilat, hari sibuk! Aku mengunjungi empat puluh bunga. Di bunga ke empat puluh satu aku berhenti dan duduk saja. Itu bunga terbaik. Ingat duduk di bungamu juga, ya! Bzz!',
    ['I’ll take a break', 'Aku akan istirahat', 'You work hard!', 'Kamu rajin sekali!'], ['Good! Ten breaths, no buzzing.', 'Bagus! Sepuluh napas, tanpa bzz.', 'And I rest hard too. It’s a skill!', 'Istirahatku juga rajin. Itu keahlian!']),
  L('yumori', 'strawberry', 'I found one very small strawberry in the garden. I cut it into eight pieces so everyone could have some. The pieces were so tiny that we all laughed. It tasted enormous.', 'Aku menemukan satu stroberi yang sangat kecil di kebun. Kupotong jadi delapan supaya semua kebagian. Potongannya mungil sekali sampai kami tertawa. Rasanya besar sekali.',
    ['Save me a piece!', 'Sisakan untukku!', 'You’re so kind', 'Kamu baik sekali'], ['I did. It’s the ninth piece. Imaginary, but sweet.', 'Sudah. Potongan kesembilan. Hanya khayalan, tapi manis.', 'I learned it from people like you.', 'Aku belajar dari orang-orang sepertimu.']),
  L('bunny', 'balloon', 'Hi hi! I raced the wind today. The wind won. I raced it again. The wind won again. Then we both sat down and I think the wind was tired too. So it’s a tie!', 'Hai hai! Hari ini aku balapan dengan angin. Angin menang. Balapan lagi. Angin menang lagi. Lalu kami berdua duduk, dan sepertinya angin juga capek. Jadi seri!',
    ['You’re the winner to me', 'Bagiku kamu juaranya', 'Rematch tomorrow?', 'Tanding ulang besok?'], ['A trophy! I’ll make one out of a carrot.', 'Piala! Akan kubuat dari wortel.', 'Yes! But after breakfast. And second breakfast.', 'Ayo! Tapi setelah sarapan. Dan sarapan kedua.']),
  L('snail', 'stoneLantern', 'Halfway. I think. A firefly walked beside me last night so the path was bright. I told it that it didn’t have to. It said, “I know.”', 'Setengah jalan. Mungkin. Semalam seekor kunang-kunang menemaniku berjalan, jadi jalannya terang. Kubilang ia tidak harus begitu. Katanya, “Aku tahu.”',
    ['What a good friend', 'Teman yang baik', 'I’d walk with you too', 'Aku juga mau menemanimu'], ['Yes. I hope you have a firefly too.', 'Iya. Semoga kamu juga punya kunang-kunang.', 'Then bring snacks. It is a long walk at my speed.', 'Bawa camilan, ya. Dengan kecepatanku, jalannya panjang.']),
  L('bear', 'bench', 'Good evening. Today was a long day, so I sat on the bench and did nothing at all. I did it very well. If your day was long too, there’s room on the bench.', 'Selamat malam. Hari ini panjang, jadi aku duduk di bangku dan tidak melakukan apa-apa. Aku melakukannya dengan sangat baik. Kalau harimu juga panjang, di bangku ini masih ada tempat.',
    ['Scoot over, Kuma', 'Geser sedikit, Kuma', 'My day was good', 'Hariku menyenangkan'], ['There. Now it’s the best bench in the village.', 'Nah. Sekarang ini bangku terbaik di desa.', 'I’m glad. Then we’ll sit and be happy about it.', 'Aku senang. Ayo duduk dan bergembira bersama.']),
  L('yumori', 'musicNote', 'I made up a song and forgot the middle. So I hum it. The humming part became my favourite. Maybe forgetting is how songs get a surprise inside.', 'Aku mengarang lagu, tapi lupa bagian tengahnya. Jadi kugumamkan saja. Bagian gumaman itu malah jadi favoritku. Mungkin lupa adalah cara lagu mendapat kejutan.',
    ['Hum it for me!', 'Gumamkan untukku!', 'I forget things too', 'Aku juga sering lupa'], ['Hmm hm-hmm, hm! There. Now it’s stuck in your head.', 'Hmm hm-hmm, hm! Nah. Sekarang nyangkut di kepalamu.', 'Then we’ll remember for each other.', 'Kalau begitu kita saling mengingatkan.']),
  L('kitty', 'starJar', 'Hello again. I put one nice thing in a jar every night. Yesterday’s was “warm socks”. Today’s is “I’m writing to you”. It’s getting quite full.', 'Halo lagi. Setiap malam aku memasukkan satu hal baik ke dalam toples. Kemarin “kaus kaki hangat”. Hari ini “aku menulis untukmu”. Toplesnya hampir penuh.',
    ['I’m happy I’m in it', 'Senang aku ada di sana', 'I want a jar too', 'Aku mau toples juga'], ['Near the top, where the light is.', 'Di bagian atas, dekat cahaya.', 'You can start with “a letter from Mochi”. If you want.', 'Bisa mulai dengan “surat dari Mochi”. Kalau kamu mau.']),
  L('snail', 'cloud', 'The air smells salty. I climbed a small hill and the whole sky was open. I am not there yet, and I am already glad I came.', 'Udaranya berbau asin. Aku naik ke bukit kecil, dan langitnya terbuka luas. Aku belum sampai, tapi aku sudah senang datang ke sini.',
    ['Almost there!', 'Sebentar lagi!', 'I’m proud of you', 'Aku bangga padamu'], ['Yes. I will arrive when I arrive.', 'Iya. Aku akan sampai saat aku sampai.', 'I went a little pink. Snails can do that.', 'Aku jadi agak merah muda. Siput bisa begitu.']),
  L('fox', 'moon', 'Kitsu again. I told the moon a joke. It didn’t laugh, but it did glow a bit more. Tell someone a silly joke today. Some people laugh on the inside.', 'Kitsu lagi. Aku menceritakan lelucon pada bulan. Bulannya tidak tertawa, tapi sinarnya jadi sedikit lebih terang. Hari ini ceritakan lelucon konyol pada seseorang. Ada orang yang tertawa di dalam hati.',
    ['Tell me the joke!', 'Apa leluconnya?', 'I’ll try it', 'Akan kucoba'], ['Why did the star go to school? To get brighter!', 'Kenapa bintang pergi ke sekolah? Supaya makin cemerlang!', 'Report back, agent.', 'Laporkan hasilnya, agen.']),
  L('bunny', 'cupcake', 'Hi hi! I baked a cake and forgot the sugar. Everyone ate it anyway and said “crunchy!”. That’s when I knew they’re my best friends. And you! You’re also on the list!', 'Hai hai! Aku membuat kue dan lupa gulanya. Semua tetap memakannya dan bilang “renyah!”. Saat itu aku tahu mereka sahabatku. Kamu juga! Kamu ada di daftarnya!',
    ['I’m honoured!', 'Aku tersanjung!', 'I’ll bring the sugar', 'Nanti kubawakan gula'], ['You’re number one! Everyone is number one.', 'Kamu nomor satu! Semuanya nomor satu.', 'Best team ever! You sugar, me chaos.', 'Tim terbaik! Kamu gulanya, aku kacaunya.']),
  L('snail', 'seashell', 'I am at the sea. It is very big and it says the same soft word again and again. I put your name in the sand. A wave came and took it, so now the whole sea knows it.', 'Aku sudah sampai di laut. Lautnya besar sekali dan mengucapkan satu kata lembut berulang-ulang. Kutulis namamu di pasir. Ombak datang membawanya, jadi sekarang seluruh laut mengenalmu.',
    ['You made it!', 'Kamu berhasil!', 'Come home soon', 'Cepat pulang, ya'], ['One leaf, one hat, and many small steps.', 'Satu daun, satu topi, dan banyak langkah kecil.', 'I am on my way. Your seashell is under my hat.', 'Aku sudah di jalan. Kerangmu ada di bawah topiku.']),
  L('bear', 'heart', 'Good day. Someone asked me what being strong means. I thought about it for a while. I think it means asking for a hug when you need one. So: may I have a hug?', 'Selamat siang. Ada yang bertanya padaku apa artinya kuat. Aku memikirkannya cukup lama. Menurutku artinya berani minta dipeluk saat butuh. Jadi, boleh aku minta peluk?',
    ['Big hug!', 'Peluk erat!', 'A gentle one', 'Peluk pelan-pelan'], ['Thank you. I’m stronger already.', 'Terima kasih. Aku sudah lebih kuat.', 'The gentle ones last the longest.', 'Yang pelan justru paling lama terasa.']),
  L('yumori', 'rainbow', 'I counted the letters in this mailbox and they made a little tower. Thank you for reading them. Some days you may feel small. I’m small too, and look how many friends fit in here.', 'Aku menghitung surat di kotak ini, dan tingginya sudah seperti menara kecil. Terima kasih sudah membacanya. Kadang kamu mungkin merasa kecil. Aku juga kecil, dan lihat berapa banyak teman yang muat di sini.',
    ['Thank you, Yumori', 'Terima kasih, Yumori', 'Keep writing!', 'Tulis terus, ya!'], ['Always. Mushroom promise.', 'Selalu. Janji jamur.', 'My pencil is already sharpened!', 'Pensilku sudah diraut!']),
];
export const letterOf = (n: number) => LETTERS[n % LETTERS.length];

// ---------------- letters that answer a feeling ----------------
export type Mood = 'happy' | 'tired' | 'sad' | 'anxious' | 'excited';
export const MOODS: { id: Mood; face: Expression; reply: Expression; art: string; bg: string; breathe?: boolean }[] = [
  { id: 'happy', face: 'happy', reply: 'laugh', art: 'sun', bg: '#fff3b8', },
  { id: 'excited', face: 'sparkle', reply: 'excited', art: 'starRainbow', bg: '#ffe0cf' },
  { id: 'tired', face: 'sleepy', reply: 'cozy', art: 'moon', bg: '#e6dcff', breathe: true },
  { id: 'sad', face: 'sad', reply: 'love', art: 'teacup', bg: '#d8ebff', breathe: true },
  { id: 'anxious', face: 'curious', reply: 'cozy', art: 'cloud', bg: '#d9f5e8', breathe: true },
];
const m = (en: string, id: string): Both => ({ en, id });
export const MOOD_LETTERS: Record<Mood, Both[]> = {
  happy: [
    m('Oh, I can feel it from here! Let’s keep this moment. Close your eyes and take a tiny photo with your heart. Click!', 'Wah, terasa sampai sini! Ayo simpan momen ini. Pejamkan mata dan ambil foto kecil dengan hatimu. Cekrek!'),
    m('Happy looks lovely on you. Is there someone you could tell about it today? Joy grows when it has two owners.', 'Bahagia itu cocok sekali untukmu. Adakah yang ingin kamu ceritakan hari ini? Rasa senang tumbuh kalau pemiliknya dua.'),
    m('Hooray! I did a little spin for you. And then another one, because the first was so good.', 'Hore! Aku berputar kecil untukmu. Lalu sekali lagi, karena yang pertama seru sekali.'),
    m('You don’t need a big reason to be happy. A small reason is a perfectly good reason.', 'Tidak perlu alasan besar untuk bahagia. Alasan kecil pun sudah sangat cukup.'),
    m('I’m putting today on my list of good days. It’s near the strawberries.', 'Hari ini kumasukkan ke daftar hari baikku. Letaknya di dekat stroberi.'),
    m('May this feeling follow you home like a friendly little cloud.', 'Semoga perasaan ini mengikutimu pulang seperti awan kecil yang ramah.'),
  ],
  excited: [
    m('Ooh, what is it, what is it? I’m bouncing and I don’t even know why yet!', 'Wah, apa itu, apa itu? Aku ikut melompat padahal belum tahu kenapa!'),
    m('That sparkly feeling means something matters to you. Enjoy the waiting too. It’s part of the present.', 'Rasa berkilau itu tanda ada hal yang berarti bagimu. Nikmati juga menunggunya. Itu bagian dari hadiahnya.'),
    m('Go for it! And if your legs wiggle, let them wiggle. That’s extra energy leaving nicely.', 'Ayo maju! Kalau kakimu bergoyang, biarkan saja. Itu tenaga lebih yang keluar dengan manis.'),
    m('I’m cheering with both arms! They’re short, but they’re very fast.', 'Aku menyemangatimu dengan dua tangan! Pendek, tapi cepat sekali.'),
    m('Whatever happens next, this happy fluttering is already yours to keep.', 'Apa pun yang terjadi nanti, rasa berdebar yang manis ini sudah jadi milikmu.'),
    m('Quick, write the plan down before it flies away! Butterflies love plans.', 'Cepat, tulis rencananya sebelum terbang! Kupu-kupu suka sekali rencana.'),
  ],
  tired: [
    m('You carried a lot today. Put it down here for a moment. I’ll watch it for you.', 'Banyak yang kamu bawa hari ini. Letakkan dulu di sini sebentar. Biar aku yang menjaganya.'),
    m('Being tired is not being lazy. Even the sun goes down every single day.', 'Lelah itu bukan malas. Matahari pun terbenam setiap hari.'),
    m('What is the smallest kind thing you could do for yourself now? A sip of water counts.', 'Apa hal baik paling kecil yang bisa kamu lakukan untuk dirimu sekarang? Seteguk air juga dihitung.'),
    m('You may stop here for today. The rest will still know where to find you tomorrow.', 'Hari ini boleh berhenti sampai di sini. Sisanya masih bisa menemukanmu besok.'),
    m('I fluffed a pillow for you. It’s a cloud, really. Nobody will notice.', 'Aku sudah menepuk-nepuk bantal untukmu. Sebenarnya itu awan. Tidak akan ada yang sadar.'),
    m('Thank you for getting through today. You did enough.', 'Terima kasih sudah melewati hari ini. Usahamu sudah cukup.'),
  ],
  sad: [
    m('I’m sorry it hurts. You don’t have to cheer up for me. I’ll just sit here next to you.', 'Aku ikut sedih mendengarnya. Kamu tidak perlu pura-pura ceria. Aku duduk di sebelahmu saja, ya.'),
    m('Tears are allowed here. They water something soft inside.', 'Di sini boleh menangis. Air mata menyirami sesuatu yang lembut di dalam hati.'),
    m('This feeling is real, and it is not all of you. There is still so much of you around it.', 'Perasaan ini nyata, tapi bukan seluruh dirimu. Masih banyak bagian dirimu di sekelilingnya.'),
    m('Is there someone you trust who could sit with you, or answer a message? You don’t have to hold this alone.', 'Adakah orang yang kamu percaya, yang bisa menemanimu atau membalas pesanmu? Kamu tidak harus menanggungnya sendirian.'),
    m('Wrap yourself in something warm. I’m holding the other end of the blanket.', 'Selimuti dirimu dengan yang hangat. Ujung selimut satunya kupegang.'),
    m('You matter on your bright days, and exactly as much on this one.', 'Kamu berharga di hari yang cerah, dan sama berharganya di hari ini.'),
  ],
  anxious: [
    m('Your thoughts are running fast. You don’t have to chase them. Put both feet on the floor. I’m right here.', 'Pikiranmu sedang berlari kencang. Tidak perlu kamu kejar. Tapakkan kedua kakimu di lantai. Aku di sini.'),
    m('Look around and find five things you can see. I’ll start: one pink mushroom hat.', 'Lihat sekeliling dan temukan lima hal yang tampak. Aku mulai duluan: satu topi jamur merah muda.'),
    m('Only the next small step. Not the whole staircase. Just the one in front of your toes.', 'Cukup satu langkah kecil berikutnya. Bukan seluruh tangganya. Hanya yang ada di depan kakimu.'),
    m('Worry can be loud, but loud doesn’t mean true.', 'Rasa cemas bisa terdengar keras, tapi keras belum tentu benar.'),
    m('If it keeps feeling heavy, tell someone you trust. Asking for help is a brave thing to do.', 'Kalau terus terasa berat, ceritakan pada orang yang kamu percaya. Minta bantuan itu tindakan yang berani.'),
    m('You have been through hard moments before, and you are still here. That counts for a lot.', 'Kamu pernah melewati saat-saat sulit, dan kamu masih di sini. Itu sangat berarti.'),
  ],
};
