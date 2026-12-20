// The eight playlist signs. Pure data, safe to import on the client.
// Voice: warm, two-sided, about who you are and how you listen. Never a mood or health read.

export type SignKey = 'romantic' | 'spark' | 'storm' | 'thinker' | 'explorer' | 'loyal' | 'crowd' | 'storyteller';

export type Sign = {
  key: SignKey;
  title: string;
  numeral: string;   // tarot-style card number
  color: string;
  ink: string;       // text colour on top of `color`
  glyph: string;     // SVG path on a 24x24 grid (drawn on the page and on the canvas card)
  traits: [string, string, string];
  line: string;      // the reading
  rising: string;    // finishes "B-side: The X. …"
  strength: string;
  watch: string;
  green: string;
  red: string;
  match: SignKey;
  clash: SignKey;
  matchWhy: string;  // why your best match works
  clashWhy: string;  // why your clash doesn't
};

export const SIGNS: Record<SignKey, Sign> = {
  romantic: {
    key: 'romantic', title: 'The Quiet Romantic', numeral: 'XVIII', color: '#ff7a9c', ink: '#1a0a10',
    glyph: 'M15.5 2.5A9.5 9.5 0 1 0 21.5 19 8 8 0 0 1 15.5 2.5z',
    traits: ['Deep feeler', 'Private', 'Sentimental'],
    line: "You feel things fully and show them slowly. People trust you with the things they don't say out loud.",
    rising: 'Underneath it all, you\'re softer than you let on.',
    strength: 'You remember exactly how everything felt.',
    watch: 'Picking the sad song when a happy one would do.',
    green: 'Remembers the song that was playing when you met.',
    red: 'Has a playlist for every person they\'ve ever missed.',
    match: 'storyteller', clash: 'spark',
    matchWhy: 'They get the feeling without you explaining it.',
    clashWhy: 'They\'ll skip your favourite song before the first chorus.',
  },
  spark: {
    key: 'spark', title: 'The Spark', numeral: 'XVII', color: '#ffc21a', ink: '#1a1300',
    glyph: 'M12 1.5l2.8 7.7 7.7 2.8-7.7 2.8-2.8 7.7-2.8-7.7L1.5 12l7.7-2.8z',
    traits: ['Social', 'Restless', 'Warm'],
    line: "You walk in and the room gets louder. You'd rather dance badly than sit still well.",
    rising: 'Around the right people, you get loud.',
    strength: 'You can turn any Tuesday into a plan.',
    watch: 'Skipping every song before it gets good.',
    green: 'Always has the aux ready for the road trip.',
    red: 'Has never once let a quiet moment stay quiet.',
    match: 'explorer', clash: 'thinker',
    matchWhy: 'They\'ll say yes to the plan before you finish saying it.',
    clashWhy: 'They\'ll want to talk about the lyrics. You\'ll want to dance.',
  },
  storm: {
    key: 'storm', title: 'The Storm Chaser', numeral: 'XVI', color: '#ff4a2b', ink: '#1a0500',
    glyph: 'M13.5 1.5L4 13.5h6.5L9 22.5l10-13h-6.5z',
    traits: ['Intense', 'All-in', 'Honest'],
    line: "You don't do half-measures. If you're in, everyone knows, and if you're out, everyone knows that too.",
    rising: 'Push the wrong button and you\'ll find out.',
    strength: 'You say what everyone else is only thinking.',
    watch: 'Turning a small thing into a very big chorus.',
    green: 'Will scream every word with you at the gig.',
    red: 'Thinks "calm music" is a personal insult.',
    match: 'thinker', clash: 'crowd',
    matchWhy: 'They\'ll go as deep as you go loud.',
    clashWhy: 'They\'ll ask you to turn it down. You won\'t.',
  },
  thinker: {
    key: 'thinker', title: 'The Night Thinker', numeral: 'II', color: '#8f9bff', ink: '#0b0d22',
    glyph: 'M12 4.5C5.5 4.5 1.5 12 1.5 12s4 7.5 10.5 7.5S22.5 12 22.5 12 18.5 4.5 12 4.5zm0 12a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm0-2.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    traits: ['Curious', 'Sharp', 'Overthinks'],
    line: 'You notice the line everyone else missed. Your brain gets louder after midnight.',
    rising: 'You\'re always reading between the lines.',
    strength: 'You find meaning in things other people skim past.',
    watch: 'Reading a whole story into a two-word text.',
    green: 'Sends you a song with "listen to the second verse".',
    red: 'Will explain the lyrics. All of them.',
    match: 'romantic', clash: 'spark',
    matchWhy: 'They\'ll stay up with you and actually listen.',
    clashWhy: 'They\'ll put on a party song mid-sentence.',
  },
  explorer: {
    key: 'explorer', title: 'The Restless Explorer', numeral: 'O', color: '#1fd1a5', ink: '#00170f',
    glyph: 'M12 1.5l4.5 10.5L12 22.5 7.5 12zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
    traits: ['Curious', 'Open', 'Easily bored'],
    line: "You'd rather try something new and hate it than never know. Your taste has no borders, and neither do you.",
    rising: 'You\'ll always try the new place.',
    strength: 'You make every friend group a little bigger.',
    watch: 'Leaving before the good part because something newer showed up.',
    green: 'Will always have a song you\'ve never heard.',
    red: 'Gets bored of a song the day you start liking it.',
    match: 'spark', clash: 'loyal',
    matchWhy: 'They\'re up for anything, and so are you.',
    clashWhy: 'They\'ve had the same playlist since school.',
  },
  loyal: {
    key: 'loyal', title: 'The Loyal Heart', numeral: 'IV', color: '#e8a96b', ink: '#1a0f04',
    glyph: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4a5 5 0 1 1 0 10 5 5 0 0 1 0-10z',
    traits: ['Steady', 'Faithful', 'Grounded'],
    line: 'You find what you love and you keep it. Your friends from school are probably still your friends.',
    rising: 'Once you\'re in, you\'re in for life.',
    strength: 'People always know where they stand with you.',
    watch: 'Saying no to something new before one full listen.',
    green: 'Still remembers your favourite song from years ago.',
    red: 'Has said "they don\'t make music like this anymore".',
    match: 'romantic', clash: 'explorer',
    matchWhy: 'They hold on to things the way you do.',
    clashWhy: 'They\'ll have a new favourite artist by Friday.',
  },
  crowd: {
    key: 'crowd', title: 'The Crowd Pleaser', numeral: 'XIX', color: '#c6f432', ink: '#121a00',
    glyph: 'M12 6.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM11 0h2v4h-2zM11 20h2v4h-2zM0 11h4v2H0zM20 11h4v2h-4zM3.5 5l1.4-1.4 2.8 2.8-1.4 1.4zM16.3 17.6l1.4-1.4 2.8 2.8-1.4 1.4zM3.5 19l2.8-2.8 1.4 1.4-2.8 2.8zM16.3 6.4l2.8-2.8 1.4 1.4-2.8 2.8z',
    traits: ['Easygoing', 'Warm', 'Fun'],
    line: "You like what makes people happy, and you're never embarrassed about it. Everyone wants you making the playlist.",
    rising: 'You\'ll always pick the song that gets everyone up.',
    strength: 'You can read a room in ten seconds.',
    watch: 'Letting the room pick when you know a better song.',
    green: 'Knows every word to the song everyone\'s singing.',
    red: 'Has never heard of the band you\'re about to recommend.',
    match: 'spark', clash: 'thinker',
    matchWhy: 'Together you\'re the whole party.',
    clashWhy: 'They\'ll call your favourite song "a bit obvious".',
  },
  storyteller: {
    key: 'storyteller', title: 'The Storyteller', numeral: 'X', color: '#ff8a3d', ink: '#1a0b00',
    glyph: 'M2 6h20v4a2 2 0 0 0 0 4v4H2v-4a2 2 0 0 0 0-4zM9 9.5v5l5-2.5z',
    traits: ['Nostalgic', 'Dramatic', 'Big-hearted'],
    line: 'You live in scenes. Every song you love comes with a place, a person and a camera angle.',
    rising: 'You remember everything like a scene.',
    strength: 'You make ordinary moments feel like a movie.',
    watch: 'Waiting for the background music before saying the big thing.',
    green: 'Knows exactly which song would play when you walk in.',
    red: 'Has cried at a song because of a film from 2012.',
    match: 'romantic', clash: 'storm',
    matchWhy: 'They\'ll feel the scene with you.',
    clashWhy: 'They\'ll turn your slow-motion moment into a mosh pit.',
  },
};

export const SIGN_KEYS = Object.keys(SIGNS) as SignKey[];
