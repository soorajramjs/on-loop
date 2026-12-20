import type { SignKey } from './signs';

export type Artist = { id: number; name: string; genre: string; art: string };

export type Song = {
  title: string;
  artist: string;
  year: number;
  genre: string;
  art: string;
  preview: string | null;
  id?: number;       // iTunes track id
  artistId?: number;
  album?: string;
  where?: 'India' | 'Global'; // only on home-page chart songs
  rank?: number;              // its place on that chart
};

export type ArtistFacts = Artist & {
  language: string;
  year: number; // the artist's era (25th-percentile release year of their top songs)
  firstYear: number;
  filmShare: number; // share of top songs that come from a film
  listeners: number | null; // Spotify monthly listeners, from kworb (null = outside the top 5,000)
  topSong: Song | null;
  v?: { energy: number; bright: number; depth: number; src: 'ai' | 'genre' }; // how the artist sounds, 0 to 1
};

export type Insight = { n: string; label: string; line: string; art: string }; // song read receipts

export type Receipt = { line: string; art: string };
/** One of your five artists: their own sign on their own, and the part they play in yours. */
export type FiveRole = { name: string; art: string; sign: SignKey; role: 'heart' | 'bside' | 'odd' | null; line: string };

export type Read = {
  sign: SignKey;
  rising: SignKey;
  receipts: Receipt[];         // "why we think so"
  five: FiveRole[];            // your five, one by one
  weekSong: Song | null;       // song of the week, changes every Monday
  vibe: { energy: number; bright: number; depth: number; source: 'ai' | 'genre' | 'mixed' };
  artists: ArtistFacts[];
  languages: { name: string; share: number }[];
  deepCut: ArtistFacts | null;
  filmCount: number;
  genres: string[];
  soundtrack: Song | null;
};

export const MOODS = ['new city', 'heartbreak', 'grinding at work', 'falling for someone', 'just vibing'] as const;
export type Mood = (typeof MOODS)[number];

export type SongRead = {
  song: Song;
  artist: Artist;           // the song's main artist, to start a full read with
  moment: { key: string; title: string; line: string; color: string };
  language: string;
  film: string | null;
  chartRank: number | null;
  receipts: Insight[];
};

/** "Do our playlists match?": one person enters both fives */
export type Side = { name: string; sign: SignKey; artists: ArtistFacts[]; languages: string[]; vibe: { energy: number; bright: number; depth: number } };
export type MatchRead = {
  me: Side; them: Side;
  score: number;
  verdict: string;
  pairTitle: string;          // "The Quiet Romantic × The Spark"
  pairLine: string;
  meet: string[];             // where your music overlaps
  apart: string[];            // where it doesn't
  questions: string[];        // things to ask them
  song: Song | null;          // a song for the two of you
  roadTrip: { aux: string; fight: string };
  ai: boolean;                // whether Switchboard wrote the pair line and questions
};
