# On Loop copy guide

## Voice

1. **Receipt first, tease second.** Every line names something real: an artist, a year, a count, a language. Then one light jab.
2. **Tease how they listen, never their life.** No moods, no mental-health reads, no "you're sad".
3. **Only claim what the data shows.** If a number is shaky (like a song's rank in an artist's catalogue), leave it out.
4. **Short.** Two sentences at most. Counts as words next to "five" ("Two of your five"), "All five" when it's all of them.
5. **Plain words.** No "vibe", "curated", "sonic", "journey".

## Where the copy lives

- **Playlist signs:** every line for the twelve signs (traits, strength, watch-out, flags, B-side, best match, clash) is in `src/lib/signs.ts`.
- **Receipts ("Why we think so"):** built from the data in `src/lib/read.ts`.
- **Match page:** verdicts, "where you meet / don't", road trip and the fallback questions are in `src/lib/match.ts`.

## Rules for the match page

1. **Plain, like a friend texting.** No astrology words; it's meant to replace star signs, not copy them.
2. **No mystic dressing.** The cards stay small and quiet: no stars, glow or "the universe says".
3. **Questions open a real conversation.** Each names one of their artists and asks about a memory, a first song, a lyric or a moment. Never yes/no.
4. **AI text must earn its place.** It's kept only if it's short, names a real artist from the lists, avoids the banned words, and says "both" only about artists that really are on both lists.

## Removed

- **Personas from the first version** (Deep Diver, The Loyalist, Passport Holder…). Replaced by the playlist signs (eight at first, twelve since December 2026).
- **Year spans as insights.** "Your five sit between 2016 and 2023" says nothing about a person.
- **"Past the Hits" and the deep-cut rank.** Apple's search order called #1 songs deep cuts.
- **"Worldwide" as a genre.** It's a store label, not a sound.
- **Compatibility inside the sign page.** It has its own page now.
