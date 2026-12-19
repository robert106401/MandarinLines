import type { Gloss } from '../content/types';

/** NoteKind says what sort of change a release note is, shown as a coloured label beside it. */
export const NoteKind = {
  /** New is something learners can do that they could not before. */
  New: 'new',
  /** Content is new lessons, words, exams or pictures. */
  Content: 'content',
  /** Smarter is the app choosing better for the learner: what to practise, where to start. */
  Smarter: 'smarter',
  /** Improved is something that already existed and is now easier or nicer to use. */
  Improved: 'improved',
  /** Fixed is a problem that no longer happens. */
  Fixed: 'fixed',
} as const;
export type NoteKind = (typeof NoteKind)[keyof typeof NoteKind];

/** ReleaseNote is one change in a release, in learners' words. */
export type ReleaseNote = { kind: NoteKind; text: Gloss };

/** Highlight is one of a release's most valuable changes, with why it matters to the learner. */
export type Highlight = ReleaseNote & { why: Gloss };

/** Release is one published version of the app and what changed in it. */
export type Release = {
  /** version matches "version" in app.json when this release is the newest. */
  version: string;
  /** date is the day it went live, as YYYY-MM-DD. */
  date: string;
  /**
   * major is set on a milestone release (a new first number, such as 2.0.0): one line on what the
   * app now gives learners as a whole, shown under a "Major update" label above its highlights.
   */
  major?: Gloss;
  /** highlights are the one to three changes that matter most, most valuable first. */
  highlights: readonly Highlight[];
  /** notes are the other changes, most valuable first. */
  notes: readonly ReleaseNote[];
};

/** MAX_HIGHLIGHTS keeps each release's highlights to the few that truly stand out. */
export const MAX_HIGHLIGHTS = 3;

/**
 * RELEASES is the app's release history, newest first, shown under Me › Software version.
 * Every batch of learner-visible changes that goes live adds an entry at the top and raises the
 * version in app.json and package.json to match (see docs/RULES.md); `npm run check:release`
 * keeps them in step.
 */
export const RELEASES: readonly Release[] = [
  {
    version: '2.0.3',
    date: '2026-12-19',
    highlights: [
      {
        kind: NoteKind.Improved,
        text: { en: 'In the Kids look, every line now follows the panda trail', id: 'Di tampilan Anak, semua jalur kini mengikuti jalan setapak panda' },
        why: {
          en: 'Daily life, Work and Study lessons are stops on the same winding trail as HSK, so the whole app works the same way for a child.',
          id: 'Pelajaran Kehidupan sehari-hari, Kerja, dan Studi menjadi perhentian di jalan setapak yang sama dengan HSK, sehingga seluruh aplikasi bekerja dengan cara yang sama bagi anak.',
        },
      },
    ],
    notes: [
      {
        kind: NoteKind.Improved,
        text: { en: 'Kids: HSK levels are stations on one line, and unit headers are calmer white cards', id: 'Anak: level HSK menjadi stasiun pada satu jalur, dan judul unit berupa kartu putih yang lebih tenang' },
      },
      {
        kind: NoteKind.Improved,
        text: { en: 'Kids: on Exams, only the next paper has a green Start', id: 'Anak: di Ujian, hanya kertas berikutnya yang memiliki tombol Mulai hijau' },
      },
    ],
  },
  {
    version: '2.0.2',
    date: '2026-12-19',
    highlights: [
      {
        kind: NoteKind.Fixed,
        text: { en: 'The Kids look is easier to read and use', id: 'Tampilan Anak lebih mudah dibaca dan dipakai' },
        why: {
          en: 'Pop-up panels are no longer see-through, the main buttons are green like everywhere else in the app, and labels are no longer all in capitals.',
          id: 'Panel yang muncul tidak lagi tembus pandang, tombol utama berwarna hijau seperti di bagian lain aplikasi, dan label tidak lagi ditulis dengan huruf kapital semua.',
        },
      },
    ],
    notes: [
      {
        kind: NoteKind.Improved,
        text: { en: 'A word without a picture now shows its character once, large, instead of twice', id: 'Kata tanpa gambar kini menampilkan aksaranya sekali dengan ukuran besar, bukan dua kali' },
      },
      {
        kind: NoteKind.Improved,
        text: { en: 'In Appearance, the two picture sets are now called Illustrations and Cartoon, and Kids always uses Cartoon', id: 'Di Tampilan, dua set gambar kini bernama Ilustrasi dan Kartun, dan tampilan Anak selalu memakai Kartun' },
      },
    ],
  },
  {
    version: '2.0.1',
    date: '2026-12-17',
    highlights: [
      {
        kind: NoteKind.Improved,
        text: { en: 'See how much you save on UPER classes', id: 'Lihat berapa yang kamu hemat di kelas UPER' },
        why: {
          en: 'Each class card now shows UPER’s standard price next to what you pay, so the saving is clear before you enrol.',
          id: 'Setiap kartu kelas kini menampilkan harga standar UPER di samping harga yang kamu bayar, jadi hematnya jelas sebelum mendaftar.',
        },
      },
    ],
    notes: [
      {
        kind: NoteKind.Improved,
        text: { en: 'Explore switches between Courses, Express Line and Study in China with the same tabs as Learn', id: 'Jelajah berpindah antara Kursus, Jalur Ekspres, dan Kuliah di Tiongkok dengan tab yang sama seperti Belajar' },
      },
    ],
  },
  {
    version: '2.0.0',
    date: '2026-12-17',
    major: {
      en: 'One app for your whole path: from your first word to HSK 6, Chinese for daily life and work, and studying in China.',
      id: 'Satu aplikasi untuk seluruh perjalananmu: dari kata pertama sampai HSK 6, Mandarin untuk sehari-hari dan kerja, sampai kuliah di Tiongkok.',
    },
    highlights: [
      {
        kind: NoteKind.Content,
        text: { en: 'HSK 1–6, checked against the 2025 syllabus', id: 'HSK 1–6, dicek sesuai silabus 2025' },
        why: {
          en: 'Every word, grammar point and dialogue has been checked line by line, so what you learn matches the new syllabus.',
          id: 'Setiap kata, poin tata bahasa, dan dialog sudah dicek baris demi baris, jadi yang kamu pelajari sesuai dengan silabus baru.',
        },
      },
      {
        kind: NoteKind.New,
        text: { en: 'Mock exams for HSK 1–6 and CSCA, with your score history', id: 'Ujian simulasi HSK 1–6 dan CSCA, dengan riwayat nilaimu' },
        why: {
          en: 'Papers built like the real tests, a score report after each try and every result saved, so you can see yourself getting closer to a pass.',
          id: 'Soal yang disusun seperti tes aslinya, laporan nilai setelah tiap percobaan, dan semua hasil tersimpan, jadi kamu bisa melihat dirimu makin dekat dengan lulus.',
        },
      },
      {
        kind: NoteKind.New,
        text: { en: 'Your way to study in China, step by step', id: 'Jalanmu kuliah di Tiongkok, langkah demi langkah' },
        why: {
          en: 'Check your scholarship chances for free, prepare for CSCA with explained practice papers, then get a personal plan from our official partner, UPER Education.',
          id: 'Cek peluang beasiswamu gratis, bersiap untuk CSCA dengan soal latihan berpembahasan, lalu dapatkan rencana pribadi dari mitra resmi kami, UPER Education.',
        },
      },
    ],
    notes: [
      {
        kind: NoteKind.Content,
        text: {
          en: 'CSCA maths, physics and chemistry: the official sample papers plus our own practice papers, with a worked explanation for every question.',
          id: 'CSCA matematika, fisika, dan kimia: soal contoh resmi ditambah soal latihan kami sendiri, dengan pembahasan untuk setiap soal.',
        },
      },
      {
        kind: NoteKind.New,
        text: {
          en: 'During the trial period every feature is unlocked for free, including everything in Plus.',
          id: 'Selama masa uji coba semua fitur terbuka gratis, termasuk semua fitur Plus.',
        },
      },
      {
        kind: NoteKind.Smarter,
        text: {
          en: 'A small red dot marks neutral tones in sentence pinyin; tap it to hear and see why the tone goes light.',
          id: 'Titik merah kecil menandai nada netral di pinyin kalimat; ketuk untuk tahu kenapa nadanya menjadi ringan.',
        },
      },
      {
        kind: NoteKind.Improved,
        text: {
          en: 'Listening in mock exams flows like the real test: no more confirming each question after the audio ends.',
          id: 'Bagian menyimak di ujian simulasi berjalan seperti tes asli: tidak perlu lagi mengonfirmasi tiap soal setelah audio selesai.',
        },
      },
      {
        kind: NoteKind.Improved,
        text: {
          en: 'Switching levels on Learn is instant, even in the biggest courses.',
          id: 'Berganti level di Belajar kini instan, bahkan di kursus yang paling besar.',
        },
      },
      {
        kind: NoteKind.Fixed,
        text: {
          en: 'Dozens of lessons corrected: dialogues stay consistent from unit to unit, and translations match the Chinese.',
          id: 'Puluhan pelajaran diperbaiki: dialog tetap konsisten dari unit ke unit, dan terjemahan sesuai dengan kalimat Mandarinnya.',
        },
      },
      {
        kind: NoteKind.Fixed,
        text: {
          en: 'Speaking practice no longer accepts two characters read in the wrong order.',
          id: 'Latihan berbicara tidak lagi menerima dua karakter yang dibaca dengan urutan terbalik.',
        },
      },
    ],
  },
  {
    version: '1.3.3',
    date: '2026-12-17',
    highlights: [
      {
        kind: NoteKind.Improved,
        text: { en: 'Skipped words, explained', id: 'Kata yang dilewati, kini jelas' },
        why: {
          en: 'If you started at a higher level, each skipped unit now says why its words aren’t checked yet, and one tap checks the whole unit.',
          id: 'Kalau kamu mulai dari level yang lebih tinggi, tiap unit yang dilewati kini menjelaskan kenapa katanya belum dicek, dan satu ketukan mengecek seluruh unit.',
        },
      },
    ],
    notes: [
      {
        kind: NoteKind.Improved,
        text: {
          en: 'After a review you see which skipped words you knew and how many are left in each unit.',
          id: 'Setelah ulasan, kamu melihat kata yang dilewati mana yang kamu tahu dan berapa yang tersisa di tiap unit.',
        },
      },
    ],
  },
  {
    version: '1.3.2',
    date: '2026-12-17',
    highlights: [
      {
        kind: NoteKind.Improved,
        text: { en: 'Teachers from China, easy to spot', id: 'Guru dari Tiongkok, mudah terlihat' },
        why: {
          en: 'Live classes in Explore now show clearly which ones a teacher from China leads, with the exact price per lesson.',
          id: 'Kelas live di Jelajah kini jelas menunjukkan mana yang diajar guru dari Tiongkok, dengan harga pasti per pertemuan.',
        },
      },
    ],
    notes: [],
  },
  {
    version: '1.3.1',
    date: '2026-12-17',
    highlights: [
      {
        kind: NoteKind.Improved,
        text: { en: 'A clearer bottom bar with new icons', id: 'Bilah bawah lebih jelas dengan ikon baru' },
        why: {
          en: 'Learn, Review, Explore, Exams, Talk, in the order you use them. A number on Review shows what is due today; a dot on Explore or Exams means something new was added.',
          id: 'Belajar, Ulang, Jelajah, Ujian, Bicara, sesuai urutan kamu memakainya. Angka di Ulang menunjukkan yang perlu diulang hari ini; titik di Jelajah atau Ujian berarti ada yang baru.',
        },
      },
    ],
    notes: [],
  },
  {
    version: '1.3.0',
    date: '2026-12-17',
    highlights: [
      {
        kind: NoteKind.New,
        text: { en: 'Help us improve Mandarin Lines, in Me › Privacy', id: 'Bantu kami menyempurnakan Mandarin Lines, di Saya › Privasi' },
        why: {
          en: 'Anonymous data shows us which lessons are too hard and where learners get stuck, so we fix those first. You can turn it off at any time.',
          id: 'Data anonim menunjukkan pelajaran mana yang terlalu sulit dan di mana pelajar kesulitan, jadi itu yang kami perbaiki dulu. Kamu bisa mematikannya kapan saja.',
        },
      },
    ],
    notes: [],
  },
  {
    version: '1.2.0',
    date: '2026-12-16',
    highlights: [
      {
        kind: NoteKind.New,
        text: { en: 'Free scholarship check, in Explore › Study in China', id: 'Cek beasiswa gratis, di Jelajah › Kuliah di Tiongkok' },
        why: {
          en: 'Answer five questions and see right away what you still need to study in China, with a direct way to work on each step.',
          id: 'Jawab lima pertanyaan dan langsung lihat apa yang masih kamu perlukan untuk kuliah di Tiongkok, lengkap dengan cara mengerjakan tiap langkahnya.',
        },
      },
    ],
    notes: [
      {
        kind: NoteKind.New,
        text: {
          en: 'Book a personal study-in-China report with advisors from our official partner, UPER Education',
          id: 'Pesan laporan pribadi kuliah di Tiongkok bersama konsultan mitra resmi kami, UPER Education',
        },
      },
    ],
  },
  {
    version: '1.1.0',
    date: '2026-12-16',
    highlights: [
      {
        kind: NoteKind.New,
        text: { en: 'What’s new, in Me › Software version', id: 'Yang baru, di Saya › Versi aplikasi' },
        why: {
          en: 'See how the app gets better for you with each update, and which changes matter most.',
          id: 'Lihat bagaimana aplikasi makin baik untukmu di tiap pembaruan, dan perubahan mana yang paling penting.',
        },
      },
    ],
    notes: [],
  },
  {
    version: '1.0.0',
    date: '2026-12-15',
    highlights: [
      {
        kind: NoteKind.Content,
        text: { en: 'Pictures for over 2,700 words', id: 'Gambar untuk lebih dari 2.700 kata' },
        why: {
          en: 'A word you can see is easier to remember than a word you only read.',
          id: 'Kata yang bisa kamu lihat lebih mudah diingat daripada kata yang hanya kamu baca.',
        },
      },
      {
        kind: NoteKind.Smarter,
        text: { en: 'Weak spots practice', id: 'Latihan titik lemah' },
        why: {
          en: 'The app finds the grammar and question types you miss most and gives you short 10-question rounds on them, so your time goes where it helps.',
          id: 'Aplikasi menemukan tata bahasa dan jenis soal yang paling sering salah, lalu memberi latihan singkat 10 soal, jadi waktumu terpakai di tempat yang tepat.',
        },
      },
      {
        kind: NoteKind.Improved,
        text: { en: 'Mock exams that feel like the real test', id: 'Ujian simulasi yang terasa seperti tes asli' },
        why: {
          en: 'Sample questions first, a timer for listening, then a review of only what you got wrong: fewer surprises on exam day.',
          id: 'Contoh soal dulu, waktu untuk menyimak, lalu ulasan hanya untuk yang salah: lebih sedikit kejutan di hari ujian.',
        },
      },
    ],
    notes: [
      { kind: NoteKind.Content, text: { en: 'Every grammar point now has examples that show exactly how it works.', id: 'Setiap poin tata bahasa kini punya contoh yang menunjukkan cara pakainya dengan jelas.' } },
      { kind: NoteKind.New, text: { en: 'Learn on your phone as well as the web, with the same progress.', id: 'Belajar di ponsel maupun di web, dengan kemajuan yang sama.' } },
      { kind: NoteKind.Improved, text: { en: 'Your progress, achievements and settings are easier to find on Me.', id: 'Kemajuan, pencapaian, dan pengaturanmu lebih mudah ditemukan di Saya.' } },
      { kind: NoteKind.Improved, text: { en: 'Smoother, calmer screens, with small rewards when you get answers right.', id: 'Layar lebih halus dan tenang, dengan hadiah kecil saat jawabanmu benar.' } },
    ],
  },
  {
    version: '0.4.0',
    date: '2026-12-14',
    highlights: [
      {
        kind: NoteKind.Content,
        text: { en: 'HSK 5 and HSK 6, with mock exams', id: 'HSK 5 dan HSK 6, dengan ujian simulasi' },
        why: {
          en: 'One app takes you from your first word all the way to the advanced exam.',
          id: 'Satu aplikasi membawamu dari kata pertama sampai ujian tingkat lanjut.',
        },
      },
      {
        kind: NoteKind.New,
        text: { en: 'Grammar book with every HSK 1–6 point', id: 'Buku tata bahasa dengan semua poin HSK 1–6' },
        why: {
          en: 'When a sentence confuses you, look the point up in seconds.',
          id: 'Saat sebuah kalimat membingungkan, cari poinnya dalam hitungan detik.',
        },
      },
    ],
    notes: [
      { kind: NoteKind.Content, text: { en: 'More real-life lessons for daily life, work and studying in China.', id: 'Lebih banyak pelajaran untuk kehidupan sehari-hari, kerja, dan kuliah di Tiongkok.' } },
      { kind: NoteKind.New, text: { en: 'Save your progress with an account, or start right away as a guest.', id: 'Simpan kemajuanmu dengan akun, atau langsung mulai sebagai tamu.' } },
      { kind: NoteKind.New, text: { en: 'New name, Mandarin Lines: find us at mandarinlines.com.', id: 'Nama baru, Mandarin Lines: temukan kami di mandarinlines.com.' } },
    ],
  },
  {
    version: '0.3.0',
    date: '2026-12-13',
    highlights: [
      {
        kind: NoteKind.Content,
        text: { en: 'Daily life, Work and Study in China lines', id: 'Jalur Kehidupan sehari-hari, Kerja, dan Studi di Tiongkok' },
        why: {
          en: 'Chinese you can use this week: at the shop, at work or on campus, not just in the exam.',
          id: 'Bahasa Mandarin yang bisa kamu pakai minggu ini: di toko, di kantor, atau di kampus, bukan hanya di ujian.',
        },
      },
      {
        kind: NoteKind.Smarter,
        text: { en: 'Start at your level', id: 'Mulai dari levelmu' },
        why: {
          en: 'Already know some Chinese? A short test lets you skip what you know.',
          id: 'Sudah bisa sedikit Mandarin? Tes singkat membuatmu bisa melewati yang sudah kamu tahu.',
        },
      },
    ],
    notes: [
      { kind: NoteKind.New, text: { en: 'Find online Chinese courses from UPER Education in Explore.', id: 'Temukan kursus Mandarin daring dari UPER Education di Jelajah.' } },
      { kind: NoteKind.New, text: { en: 'Share your progress with friends.', id: 'Bagikan kemajuanmu ke teman.' } },
    ],
  },
  {
    version: '0.2.0',
    date: '2026-12-13',
    highlights: [
      {
        kind: NoteKind.Content,
        text: { en: 'Complete HSK 1–4 courses', id: 'Kursus HSK 1–4 lengkap' },
        why: {
          en: 'Every word and grammar point follows the new 2025 HSK syllabus, so you learn what the exam asks.',
          id: 'Setiap kata dan poin tata bahasa mengikuti silabus HSK 2025 yang baru, jadi kamu belajar yang diujikan.',
        },
      },
    ],
    notes: [
      { kind: NoteKind.Content, text: { en: 'Practise with HSK 1 and HSK 2 mock exams.', id: 'Berlatih dengan ujian simulasi HSK 1 dan HSK 2.' } },
      { kind: NoteKind.New, text: { en: 'Badges and daily streaks to keep you going, and looks to make the app your own.', id: 'Lencana dan hari beruntun supaya kamu tetap semangat, dan tampilan pilihan sesuai seleramu.' } },
    ],
  },
  {
    version: '0.1.0',
    date: '2026-12-12',
    highlights: [
      {
        kind: NoteKind.New,
        text: { en: 'Your first Chinese lesson', id: 'Pelajaran Mandarin pertamamu' },
        why: { en: 'Start right in the browser, with nothing to install.', id: 'Mulai langsung di browser, tanpa perlu memasang apa pun.' },
      },
    ],
    notes: [],
  },
];
