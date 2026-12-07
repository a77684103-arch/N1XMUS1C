import { MoodId, Playlist, Track } from '../types/music';

export const COVERS = {
  nightSynth: '/src/assets/images/cover_night_synth_1796627111296.jpg',
  lofiRain: '/src/assets/images/cover_lofi_rain_1796627112378.jpg',
  arcticAmbient: '/src/assets/images/cover_arctic_ambient_1796627111112.jpg',
  indieSunset: '/src/assets/images/cover_indie_sunset_1796627111753.jpg',
  jazzClub: '/src/assets/images/cover_jazz_club_1796627112299.jpg',
  cyberHouse: '/src/assets/images/cover_cyber_house_1796627111675.jpg',
};

export const MOOD_OPTIONS: { id: MoodId; label: string; accent: string; desc: string }[] = [
  { id: 'all', label: 'Вся волна', accent: '#FFCC00', desc: 'Микс из любимых жанров и свежих открытий' },
  { id: 'energetic', label: 'Бодрое', accent: '#F97316', desc: 'Прямая бочка, драйв и высокий пульс' },
  { id: 'focus', label: 'Для фокуса', accent: '#38BDF8', desc: 'Спокойный ритм без лишнего шума для работы' },
  { id: 'chill', label: 'Расслабон', accent: '#34D399', desc: 'Тёплый винил, мягкие клавиши и вечерний покой' },
  { id: 'night', label: 'Ночной город', accent: '#A78BFA', desc: 'Неоновые трассы, синтезаторы и полуночный воздух' },
  { id: 'melancholy', label: 'Лирика', accent: '#60A5FA', desc: 'Атмосферный инди-звук и глубокие аккорды' },
];

export const INITIAL_TRACKS: Track[] = [
  {
    id: 'tr-01',
    title: 'Трамвай №7 (Ночной маршрут)',
    artist: 'Кассета и Дождь',
    album: 'Огни Садового',
    albumId: 'pl-night',
    coverUrl: COVERS.nightSynth,
    duration: 184,
    genre: 'Синтвейв',
    year: 2026,
    moods: ['night', 'energetic'],
    accentColor: '#F59E0B',
    plays: 1840000,
    synthRecipe: {
      style: 'synthwave',
      bpm: 108,
      chords: [
        [57, 60, 64, 67], // Am7
        [53, 57, 60, 64], // Fmaj7
        [60, 64, 67, 71], // Cmaj7
        [55, 59, 62, 67], // G6
      ],
      scale: [69, 72, 74, 76, 79, 81, 84],
      melodyPattern: [0, -1, 2, -1, 4, -1, 3, 2, 0, -1, 5, -1, 4, 2, -1, -1],
      bassPattern: [0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 0, 7, 12, -1],
    },
    lyrics: [
      { time: 0, text: 'Мокрый асфальт отражает витрины,' },
      { time: 6, text: 'Последний трамвай уходит в туман.' },
      { time: 13, text: 'Мы крутим кассету на старой машине,' },
      { time: 20, text: 'И город за окнами — наш океан.' },
      { time: 28, text: 'Тёплый неон на холодных стеклах,' },
      { time: 35, text: 'Ритм светофоров ведёт до утра.' },
      { time: 43, text: 'Всё, что казалось далёким и сложным,' },
      { time: 51, text: 'Останется где-то в огнях вчера.' },
    ],
  },
  {
    id: 'tr-02',
    title: 'Бульварное кольцо 02:15',
    artist: 'Юрий Вектор',
    album: 'Огни Садового',
    albumId: 'pl-night',
    coverUrl: COVERS.nightSynth,
    duration: 212,
    genre: 'Электроника',
    year: 2026,
    moods: ['night', 'focus'],
    accentColor: '#818CF8',
    plays: 920000,
    synthRecipe: {
      style: 'synthwave',
      bpm: 116,
      chords: [
        [52, 55, 59, 62], // Em7
        [48, 52, 55, 59], // Cmaj7
        [55, 59, 62, 66], // Gmaj7
        [50, 54, 57, 62], // D6
      ],
      scale: [64, 67, 69, 71, 74, 76, 79],
      melodyPattern: [0, 2, -1, 4, -1, 3, 2, -1, 1, -1, 4, 5, -1, 2, -1, 0],
      bassPattern: [0, -1, 0, 12, 0, -1, 7, 0, 0, -1, 0, 12, 0, 7, -1, 0],
    },
    lyrics: [
      { time: 0, text: 'Пустые проспекты, зелёная стрелка,' },
      { time: 8, text: 'В наушниках пульс аналоговых волн.' },
      { time: 16, text: 'Время замедлилось, кружится стрелка,' },
      { time: 24, text: 'Ночной горизонт удивительно полн.' },
      { time: 34, text: 'Ловим частоты с крыш многоэтажек,' },
      { time: 44, text: 'Светит луна сквозь осеннюю дым.' },
    ],
  },
  {
    id: 'tr-03',
    title: 'Тёплая лампа и дождь',
    artist: 'Медленный Чай',
    album: 'Винил на подоконнике',
    albumId: 'pl-lofi',
    coverUrl: COVERS.lofiRain,
    duration: 158,
    genre: 'Lo-Fi Beats',
    year: 2025,
    moods: ['chill', 'focus'],
    accentColor: '#FBBF24',
    plays: 3120000,
    synthRecipe: {
      style: 'lofi',
      bpm: 78,
      chords: [
        [53, 57, 60, 64], // Fmaj7
        [52, 55, 59, 62], // Em7
        [50, 53, 57, 60], // Dm7
        [48, 52, 55, 59], // Cmaj7
      ],
      scale: [65, 67, 69, 72, 74, 77],
      melodyPattern: [0, -1, -1, 2, 4, -1, 3, -1, -1, 1, 2, -1, 0, -1, -1, -1],
      bassPattern: [0, -1, -1, -1, -1, -1, 7, -1, 0, -1, -1, 5, -1, -1, -1, -1],
    },
    lyrics: [
      { time: 0, text: 'Инструментальная зарисовка — закройте глаза и сфокусируйтесь.' },
      { time: 10, text: 'Шорох винила и капли по карнизу.' },
      { time: 22, text: 'Мягкие аккорды электропиано для спокойного вечера.' },
    ],
  },
  {
    id: 'tr-04',
    title: 'Конспект до полуночи',
    artist: 'Станция Тишина',
    album: 'Винил на подоконнике',
    albumId: 'pl-lofi',
    coverUrl: COVERS.lofiRain,
    duration: 146,
    genre: 'Lo-Fi Beats',
    year: 2026,
    moods: ['focus', 'chill'],
    accentColor: '#F59E0B',
    plays: 1450000,
    synthRecipe: {
      style: 'lofi',
      bpm: 82,
      chords: [
        [50, 53, 57, 60], // Dm7
        [55, 59, 62, 65], // G7
        [48, 52, 55, 59], // Cmaj7
        [57, 60, 64, 67], // Am7
      ],
      scale: [62, 64, 67, 69, 72, 74],
      melodyPattern: [-1, 2, -1, 4, -1, 3, -1, 1, 0, -1, 2, -1, -1, 4, 2, -1],
      bassPattern: [0, -1, -1, 0, -1, -1, 7, -1, 0, -1, -1, -1, 5, -1, -1, -1],
    },
    lyrics: [
      { time: 0, text: 'Страница за страницей, кружка остывает.' },
      { time: 12, text: 'Спокойный бит помогает поймать поток мыслей.' },
    ],
  },
  {
    id: 'tr-05',
    title: 'Утренний кофе в переулке',
    artist: 'Медленный Чай',
    album: 'Винил на подоконнике',
    albumId: 'pl-lofi',
    coverUrl: COVERS.lofiRain,
    duration: 164,
    genre: 'Jazz Hop',
    year: 2025,
    moods: ['chill', 'focus'],
    accentColor: '#D97706',
    plays: 890000,
    synthRecipe: {
      style: 'jazz',
      bpm: 86,
      chords: [
        [55, 58, 62, 65], // Gm7
        [48, 52, 55, 58], // C7
        [53, 57, 60, 64], // Fmaj7
        [50, 53, 57, 60], // Dm7
      ],
      scale: [65, 67, 69, 70, 72, 74, 77],
      melodyPattern: [0, -1, 3, 4, -1, 2, -1, 1, -1, 5, 4, -1, 2, -1, 0, -1],
      bassPattern: [0, -1, -1, 7, 0, -1, 5, -1, 0, -1, -1, 7, -1, 3, -1, -1],
    },
    lyrics: [
      { time: 0, text: 'Тёплое дерево, аромат эспрессо и мягкий бас.' },
      { time: 14, text: 'Неспешный старт выходного утра.' },
    ],
  },
  {
    id: 'tr-06',
    title: 'Северный фьорд (Шёпот льда)',
    artist: 'Арктика Эхо',
    album: 'Синий час',
    albumId: 'pl-ambient',
    coverUrl: COVERS.arcticAmbient,
    duration: 245,
    genre: 'Эмбиент',
    year: 2026,
    moods: ['focus', 'chill', 'melancholy'],
    accentColor: '#38BDF8',
    plays: 640000,
    synthRecipe: {
      style: 'ambient',
      bpm: 64,
      chords: [
        [48, 55, 60, 67], // Csus2
        [45, 52, 57, 64], // Asus2
        [41, 48, 53, 60], // Fmaj
        [43, 50, 55, 62], // Gsus4
      ],
      scale: [60, 62, 64, 67, 69, 72, 74],
      melodyPattern: [0, -1, -1, -1, 4, -1, -1, -1, 2, -1, -1, -1, 5, -1, -1, -1],
      bassPattern: [0, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1],
    },
    lyrics: [
      { time: 0, text: 'Глубокое дыхание. Туман ложится на воду.' },
      { time: 15, text: 'Чистые гармоники без ударных для медитации и сна.' },
    ],
  },
  {
    id: 'tr-07',
    title: 'Серебряная вода',
    artist: 'Нордлайн',
    album: 'Синий час',
    albumId: 'pl-ambient',
    coverUrl: COVERS.arcticAmbient,
    duration: 218,
    genre: 'Неоклассика',
    year: 2025,
    moods: ['focus', 'melancholy'],
    accentColor: '#60A5FA',
    plays: 530000,
    synthRecipe: {
      style: 'ambient',
      bpm: 68,
      chords: [
        [52, 59, 64, 67], // Em
        [48, 55, 60, 64], // C
        [55, 62, 67, 71], // G
        [50, 57, 62, 66], // D
      ],
      scale: [64, 66, 67, 71, 74, 76],
      melodyPattern: [0, -1, 2, -1, -1, 4, -1, -1, 3, -1, 1, -1, -1, 0, -1, -1],
      bassPattern: [0, -1, -1, -1, -1, -1, -1, -1, 0, -1, -1, -1, -1, -1, -1, -1],
    },
    lyrics: [
      { time: 0, text: 'Отражение гор в неподвижном зеркале залива.' },
      { time: 18, text: 'Тишина, в которой слышно собственное сердце.' },
    ],
  },
  {
    id: 'tr-08',
    title: 'Бетонный закат',
    artist: 'Привет, Июль',
    album: 'Солнце на крыше',
    albumId: 'pl-indie',
    coverUrl: COVERS.indieSunset,
    duration: 196,
    genre: 'Инди-поп',
    year: 2026,
    moods: ['melancholy', 'chill', 'night'],
    accentColor: '#FB923C',
    plays: 2450000,
    explicit: false,
    synthRecipe: {
      style: 'indie',
      bpm: 102,
      chords: [
        [53, 57, 60, 64], // Fmaj7
        [55, 59, 62, 67], // G6
        [57, 60, 64, 67], // Am7
        [52, 55, 59, 64], // Em7
      ],
      scale: [69, 71, 72, 76, 79, 81],
      melodyPattern: [0, -1, 2, 3, -1, 4, -1, 2, 1, -1, 3, -1, 4, 2, -1, -1],
      bassPattern: [0, -1, 0, -1, 0, -1, 7, -1, 0, -1, 0, -1, 0, 5, -1, -1],
    },
    lyrics: [
      { time: 0, text: 'Мы сидели на краю горячей крыши,' },
      { time: 7, text: 'Слушали, как город затихает к девяти.' },
      { time: 14, text: 'Тёплый ветер поднимает голос выше,' },
      { time: 21, text: 'И уже не важно, что нас ждёт впереди.' },
      { time: 29, text: 'Бетонный закат красит небо в янтарь,' },
      { time: 37, text: 'Снимки на плёнке хранят этот май.' },
      { time: 45, text: 'Если захочешь — вернись в календарь,' },
      { time: 52, text: 'Только кассету не потеряй.' },
    ],
  },
  {
    id: 'tr-09',
    title: 'Плёнка 35 миллиметров',
    artist: 'Светлана и Маяк',
    album: 'Солнце на крыше',
    albumId: 'pl-indie',
    coverUrl: COVERS.indieSunset,
    duration: 178,
    genre: 'Инди-рок',
    year: 2025,
    moods: ['melancholy', 'energetic'],
    accentColor: '#FBBF24',
    plays: 1180000,
    synthRecipe: {
      style: 'indie',
      bpm: 112,
      chords: [
        [48, 52, 55, 59], // Cmaj7
        [55, 59, 62, 66], // Gmaj7
        [57, 60, 64, 67], // Am7
        [53, 57, 60, 64], // Fmaj7
      ],
      scale: [60, 62, 64, 67, 69, 72, 74],
      melodyPattern: [0, 2, -1, 4, 5, -1, 4, 2, 0, -1, 3, 2, -1, 1, 0, -1],
      bassPattern: [0, 0, -1, 0, 0, 0, -1, 7, 0, 0, -1, 0, 0, 5, 7, -1],
    },
    lyrics: [
      { time: 0, text: 'Тридцать шесть кадров на старом Зените,' },
      { time: 8, text: 'Солнце бликует сквозь пыльный объектив.' },
      { time: 16, text: 'Если мы с вами ещё не забыты,' },
      { time: 24, text: 'Значит, останется этот мотив.' },
    ],
  },
  {
    id: 'tr-10',
    title: 'Ламповый усилитель',
    artist: 'Квартет Неглинной',
    album: 'Вечер в подвале',
    albumId: 'pl-jazz',
    coverUrl: COVERS.jazzClub,
    duration: 204,
    genre: 'Соул / Джаз',
    year: 2025,
    moods: ['chill', 'night'],
    accentColor: '#EAB308',
    plays: 770000,
    synthRecipe: {
      style: 'jazz',
      bpm: 90,
      chords: [
        [50, 53, 57, 60, 64], // Dm9
        [55, 59, 62, 65, 69], // G13
        [48, 52, 55, 59, 62], // Cmaj9
        [57, 60, 64, 67, 71], // Am9
      ],
      scale: [62, 65, 67, 69, 72, 74, 77],
      melodyPattern: [-1, 0, 2, -1, 4, 5, -1, 3, 2, -1, 1, 0, -1, 2, -1, -1],
      bassPattern: [0, -1, -1, 4, 7, -1, 0, -1, 0, -1, 5, -1, 7, -1, 3, -1],
    },
    lyrics: [
      { time: 0, text: 'Тёплое свечение ламп в полутёмном зале.' },
      { time: 11, text: 'Живой грув контрабаса и щетки по малому барабану.' },
    ],
  },
  {
    id: 'tr-11',
    title: 'Полночь на Покровке',
    artist: 'Акустик Бюро',
    album: 'Вечер в подвале',
    albumId: 'pl-jazz',
    coverUrl: COVERS.jazzClub,
    duration: 189,
    genre: 'Акустика',
    year: 2026,
    moods: ['chill', 'melancholy'],
    accentColor: '#F59E0B',
    plays: 495000,
    synthRecipe: {
      style: 'jazz',
      bpm: 84,
      chords: [
        [57, 60, 64, 67], // Am7
        [50, 53, 57, 60], // Dm7
        [55, 59, 62, 65], // G7
        [48, 52, 55, 59], // Cmaj7
      ],
      scale: [69, 71, 72, 74, 76, 79, 81],
      melodyPattern: [0, -1, 1, 2, -1, 4, -1, 3, 2, -1, 0, -1, 2, 1, -1, -1],
      bassPattern: [0, -1, -1, 7, 0, -1, 5, -1, 0, -1, -1, 7, 0, -1, -1, -1],
    },
    lyrics: [
      { time: 0, text: 'Тихий перебор гитары за соседним столиком.' },
      { time: 10, text: 'Разговоры стихают, остаётся только мелодия.' },
    ],
  },
  {
    id: 'tr-12',
    title: 'Кинетика (Club Edit)',
    artist: 'МОНОЛИТ 99',
    album: 'Золотой импульс',
    albumId: 'pl-house',
    coverUrl: COVERS.cyberHouse,
    duration: 214,
    genre: 'Дип-хаус',
    year: 2026,
    moods: ['energetic', 'night'],
    accentColor: '#FFCC00',
    plays: 3890000,
    synthRecipe: {
      style: 'house',
      bpm: 124,
      chords: [
        [53, 56, 60, 63], // Fm7
        [51, 55, 58, 62], // Ebmaj7
        [49, 53, 56, 60], // Dbmaj7
        [48, 52, 55, 58], // C7
      ],
      scale: [65, 68, 70, 72, 75, 77],
      melodyPattern: [0, -1, 2, 0, -1, 3, 2, -1, 4, -1, 3, 2, 0, -1, 5, -1],
      bassPattern: [0, -1, 0, 12, -1, 0, 7, -1, 0, -1, 0, 12, -1, 7, 5, -1],
    },
    lyrics: [
      { time: 0, text: 'Пульс 124 удара в минуту — чистая энергия танцпола.' },
      { time: 12, text: 'Глубокий саб-бас и золотые рефракции звука.' },
      { time: 24, text: 'Двигайся в такт, не сбавляя темп.' },
    ],
  },
  {
    id: 'tr-13',
    title: 'Импульс 128',
    artist: 'Карина Нова',
    album: 'Золотой импульс',
    albumId: 'pl-house',
    coverUrl: COVERS.cyberHouse,
    duration: 198,
    genre: 'Мелодик-техно',
    year: 2026,
    moods: ['energetic', 'focus'],
    accentColor: '#FACC15',
    plays: 2150000,
    synthRecipe: {
      style: 'house',
      bpm: 128,
      chords: [
        [57, 60, 64, 67], // Am7
        [55, 59, 62, 66], // Gmaj7
        [53, 57, 60, 64], // Fmaj7
        [52, 56, 59, 64], // E7
      ],
      scale: [69, 72, 74, 76, 79, 81],
      melodyPattern: [0, 2, 4, -1, 2, 4, 5, -1, 4, 2, 0, -1, 3, 2, 1, -1],
      bassPattern: [0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 0, 7, 12, 0],
    },
    lyrics: [
      { time: 0, text: 'Синтетические арпеджио разгоняют кровь.' },
      { time: 15, text: 'Идеальный трек для бега, кода и ночной дороги.' },
    ],
  },
  {
    id: 'tr-14',
    title: 'Электрический шлейф',
    artist: 'МОНОЛИТ 99',
    album: 'Золотой импульс',
    albumId: 'pl-house',
    coverUrl: COVERS.cyberHouse,
    duration: 226,
    genre: 'Дип-хаус',
    year: 2025,
    moods: ['energetic', 'night', 'focus'],
    accentColor: '#F59E0B',
    plays: 1320000,
    synthRecipe: {
      style: 'house',
      bpm: 122,
      chords: [
        [50, 53, 57, 60], // Dm7
        [48, 52, 55, 59], // Cmaj7
        [46, 50, 53, 57], // Bbmaj7
        [45, 49, 52, 57], // A7
      ],
      scale: [62, 65, 67, 69, 72, 74],
      melodyPattern: [0, -1, 3, -1, 2, 4, -1, 1, 0, -1, 5, -1, 4, 2, -1, -1],
      bassPattern: [0, -1, 12, -1, 0, -1, 7, 0, 0, -1, 12, -1, 0, 5, -1, 0],
    },
    lyrics: [
      { time: 0, text: 'Золотые траектории света на чёрном стекле.' },
      { time: 16, text: 'Бесконечный грув до рассвета.' },
    ],
  },
  {
    id: 'tr-15',
    title: 'Проспект Вернадского',
    artist: 'Юрий Вектор',
    album: 'Огни Садового',
    albumId: 'pl-night',
    coverUrl: COVERS.nightSynth,
    duration: 205,
    genre: 'Синтвейв',
    year: 2026,
    moods: ['night', 'melancholy'],
    accentColor: '#A78BFA',
    plays: 1090000,
    synthRecipe: {
      style: 'synthwave',
      bpm: 104,
      chords: [
        [50, 53, 57, 60], // Dm7
        [46, 50, 53, 57], // Bbmaj7
        [48, 52, 55, 59], // Cmaj7
        [45, 48, 52, 55], // Am7
      ],
      scale: [62, 64, 65, 69, 72, 74, 76],
      melodyPattern: [0, -1, 2, 4, -1, 3, -1, 2, 1, -1, 0, -1, 4, 3, 2, -1],
      bassPattern: [0, 0, -1, 0, 12, 0, -1, 7, 0, 0, -1, 0, 12, 0, 7, -1],
    },
    lyrics: [
      { time: 0, text: 'Шесть полос вперёд, впереди только небо.' },
      { time: 9, text: 'Холодный ветер в приоткрытом окне.' },
      { time: 18, text: 'Каждый перекрёсток — как кадр из старого кино.' },
    ],
  },
  {
    id: 'tr-16',
    title: 'Соль и ветер',
    artist: 'Привет, Июль',
    album: 'Солнце на крыше',
    albumId: 'pl-indie',
    coverUrl: COVERS.indieSunset,
    duration: 182,
    genre: 'Дрим-поп',
    year: 2026,
    moods: ['chill', 'melancholy'],
    accentColor: '#F97316',
    plays: 960000,
    synthRecipe: {
      style: 'indie',
      bpm: 96,
      chords: [
        [52, 56, 59, 63], // Emaj7
        [49, 52, 56, 59], // C#m7
        [45, 49, 52, 56], // Amaj7
        [47, 51, 54, 59], // B6
      ],
      scale: [64, 66, 68, 71, 73, 76],
      melodyPattern: [0, -1, 2, -1, 4, 3, -1, 2, 0, -1, 1, 2, -1, 4, -1, -1],
      bassPattern: [0, -1, 0, -1, 0, -1, 7, -1, 0, -1, 0, -1, 0, 5, -1, -1],
    },
    lyrics: [
      { time: 0, text: 'Соль на губах после долгого берега,' },
      { time: 9, text: 'Мы оставили следы на мокром песке.' },
      { time: 18, text: 'Ветер листает страницы без берега,' },
      { time: 26, text: 'Лето застыло в одной строке.' },
    ],
  },
];

export const INITIAL_PLAYLISTS: Playlist[] = [
  {
    id: 'pl-daily',
    title: 'Плейлист дня',
    subtitle: 'Собрано специально для вас',
    description: 'Свежие треки и любимые композиции в одном сбалансированном потоке — обновляется каждое утро.',
    coverUrl: COVERS.cyberHouse,
    accentColor: '#FFCC00',
    curator: 'Редакция N1XMUS1C',
    trackIds: ['tr-12', 'tr-01', 'tr-08', 'tr-03', 'tr-13', 'tr-10'],
  },
  {
    id: 'pl-night',
    title: 'Огни Садового',
    subtitle: 'Синтвейв · Ночной драйв',
    description: 'Аналоговые синтезаторы, неоновые трассы и ночной мегаполис без пробок.',
    coverUrl: COVERS.nightSynth,
    accentColor: '#A78BFA',
    curator: 'N1XMUS1C Электроника',
    trackIds: ['tr-01', 'tr-02', 'tr-15', 'tr-12'],
  },
  {
    id: 'pl-lofi',
    title: 'Винил на подоконнике',
    subtitle: 'Lo-Fi · Для учёбы и работы',
    description: 'Мягкий ламповый бит, треск пластинки и ненавязчивые клавиши для глубокого фокуса.',
    coverUrl: COVERS.lofiRain,
    accentColor: '#F59E0B',
    curator: 'Фокус-редакция',
    trackIds: ['tr-03', 'tr-04', 'tr-05'],
  },
  {
    id: 'pl-indie',
    title: 'Солнце на крыше',
    subtitle: 'Инди · Тёплый закат',
    description: 'Российский и мировой инди-поп с атмосферой летних вечеров и 35-мм плёнки.',
    coverUrl: COVERS.indieSunset,
    accentColor: '#FB923C',
    curator: 'Новая сцена',
    trackIds: ['tr-08', 'tr-09', 'tr-16'],
  },
  {
    id: 'pl-house',
    title: 'Золотой импульс',
    subtitle: 'Дип-хаус · Кардио и драйв',
    description: 'Плотная прямая бочка, мелодичные арпеджио и 124–128 BPM для максимального тонуса.',
    coverUrl: COVERS.cyberHouse,
    accentColor: '#FACC15',
    curator: 'Клубная карта',
    trackIds: ['tr-12', 'tr-13', 'tr-14'],
  },
  {
    id: 'pl-ambient',
    title: 'Синий час',
    subtitle: 'Эмбиент · Медитация',
    description: 'Минималистичные северные ландшафты звука без ритма — для чтения, отдыха и сна.',
    coverUrl: COVERS.arcticAmbient,
    accentColor: '#38BDF8',
    curator: 'Тишина',
    trackIds: ['tr-06', 'tr-07'],
  },
  {
    id: 'pl-jazz',
    title: 'Вечер в подвале',
    subtitle: 'Джаз и Акустика',
    description: 'Ламповое тепло, живые гармонии и уютный вечерний соул.',
    coverUrl: COVERS.jazzClub,
    accentColor: '#EAB308',
    curator: 'Джаз-клуб',
    trackIds: ['tr-10', 'tr-11', 'tr-05'],
  },
];
