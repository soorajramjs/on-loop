# Setup guide

## Needs

- Node.js 22 or newer
- Nothing else. Every data source is free and keyless.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # check a production build
```

## Optional: Switchboard (artist sound and typed feelings)

Switchboard is used in two places, both optional:

1. **Rating how each artist sounds.** The sign needs energy (calm to loud), mood (bittersweet to bright) and depth (simple to layered) for every artist. The app asks the `json` lane once per artist and remembers the answer. This matters most for Indian artists, where Apple's genre only names the language ("Tamil"), so Anirudh and Sid Sriram would otherwise look the same.
2. **Typed feelings.** When someone picks "Something else…" and no keyword matches, the `fast` lane picks one of the five moods.
3. **The match page.** The `json` lane writes one pair line and three questions. Each is kept only if it is short, has no emoji or exclamation mark, avoids astrology words and names an artist from the lists (the questions, one of theirs). Otherwise hand-written templates are used.

Each app gets its own key from [Inference Switchboard](../../inference-switchboard):

```
npm run new-app-key -- on-loop 300    # in the switchboard folder: a key capped at 300 calls a day
npm run sync-keys -- APP_KEYS         # tell the live switchboard about it
npx vercel --prod                     # redeploy the switchboard so the key works
```

Then put the two lines it printed in this app's `.env.local` (and Vercel's settings when you deploy):

```
SWITCHBOARD_URL=https://<your-switchboard>.vercel.app/v1
SWITCHBOARD_KEY=<the key it printed>
```

Without them, genre rules rate the artists and unmatched feelings fall back to "just vibing".

## How the playlist sign works

- Each artist gets three scores from 0 to 1: energy, brightness and depth (the three sound dimensions in Greenberg et al., 2016).
- There are twelve signs. Six come from the sound: how far your five's averages sit from a typical five, and in which direction (calm and bittersweet is The Quiet Romantic, loud and bright is The Spark, loud and layered is The Maximalist, and so on).
- Six come from facts, and grow with how strongly the fact holds: older artists (Loyal Heart), artists who only got going in the last five years (Trendsetter), film music (Storyteller), the world's 300 biggest artists with an easy, bright sound (Crowd Pleaser), artists outside the world's top 2,500 (Crate Digger), and three or more languages (Restless Explorer).
- A clear, strong sound beats a weak fact, and a strong fact beats a middling sound. The top score is your sign, and the next one is your B-side.
- The weights were tuned on 40 very different fives (Bollywood, Punjabi, Tamil and Malayalam film, ghazals, indie, pop, hip-hop, metal, K-pop, classical): every sign came up, none more than 5 times in 40.
- "Why we think so" has no "rarest pick" line: the listener chart only covers the world's top 5,000 artists, so everyone outside it ties and there is no honest way to rank them. Rarity still counts towards The Crate Digger.
- "Your five, one by one" gives each artist their own sign (from their own sound, film share, age and reach), then marks the heart of your sign, the artist pulling you to your B-side, and the odd one out (the one furthest in sound from the other four).
- If Apple only labels an artist "Rock" or "Pop", the language is read from their song titles ("Dil Mere" is Hindi), so bands like The Local Train aren't marked English.
- "Why we think so" names the two artists that pull hardest towards your sign, then your languages and your rarest pick.
- **Song of the week** comes from the mood pool for your sign, in your main language, and changes every Monday.
- All sign copy lives in `src/lib/signs.ts`. Edit it there.

## Data sources

| Source | Used for | Key | Caching |
|---|---|---|---|
| iTunes Search API (`country=IN`) | Artist search, artist songs, language labels, years, covers, 30-second previews | None | 1 hour (search), 1 day (songs), 1 week (mood songs) |
| Apple Music RSS (India, most played) | The "Top songs in India" rail | None | 1 day |
| kworb.net Spotify listener pages | Monthly listeners for the top 5,000 artists | None (unofficial; robots.txt allows) | 1 day |

Apple's Search API allows roughly 20 calls a minute per server. Caching keeps normal use well inside that. If many people use it at once, results can come back thin for a minute and then recover.

## How the screenshot reader works

1. The image never leaves the browser. Tesseract.js reads its text there; its English model (about 2 MB) downloads once from a CDN on first use.
2. Dark-mode screenshots are flipped to dark-on-light and enlarged before reading, which makes the text much easier to read.
3. Real screenshots carry row numbers, text printed on cover art, and icons. The song text all starts at one left edge, so `src/lib/screenshot.ts` keeps confident words from that column only. Short words like "QQ" (a heart icon) need extra confidence.
4. Every app lays a song out as a tight pair: title, then artist just below, then a bigger gap. The second line of each pair is read as the artist. In "Artist · Album" lines (Amazon Music, YouTube Music) the part after the dot barely counts, and names cut off with "…" are dropped.
5. Misread copies of one name are merged, and only names seen on an artist line go to `/api/match`, which keeps a name only if the catalogue has an artist spelled almost the same way. OCR slips like "Ravichandar" still match, and a near-miss on a famous name ("The Weekend") goes to the famous artist.
6. The names that appear most often fill the top 5. If fewer than three are found, the app offers to add the rest by name.

Sample screenshots for testing go in `data/samples/` (git-ignored).

## How "Playing now" works

- **Typed:** iTunes song search on the India store; you pick the right version.
- **Links:** Spotify links are read from Spotify's public embed page (title and artists), YouTube and YouTube Music from YouTube's free oEmbed (video title and channel), Apple Music links carry the track id, and JioSaavn links spell the song name in the address. Each becomes a song search; one clear match goes straight to the read.
- **The read** (`src/lib/nowplaying.ts`) checks the release year, language (from the artist's whole catalogue), whether it's on Apple Music India's chart this week, and the artist's Spotify listeners. The first rule that fits picks the headline: On the Pulse, The Comfort Rewind, The Interval Scene, The Early Finder, Fresh Off the Press, Main Character Moment or On Your Loop.
- "Get your full read" puts the song's artist into the top 5.

## Deploy

It's a standard Next.js 16 app and runs on Vercel's Hobby plan. Add the two Switchboard variables in the project settings if you want AI ratings for artists' sound.

Share links (`/s/…` for a sign, `/m/…` for a match) need absolute URLs for their preview images. On Vercel the production URL is picked up on its own; on a custom domain, set `NEXT_PUBLIC_SITE_URL` (for example `https://onloop.example`).

## How share links work

- Nothing is stored. The link itself carries the result: the sign, the B-side, each artist's three sound ratings and their Apple ids (and for a match, the score, both signs and the names typed).
- Opening a link looks the artists up again by id and shows the result as it was shared, with buttons to read your own sign or to match your playlist with theirs (their five come pre-filled).
- Each link has its own 1200 × 630 preview image (`opengraph-image.tsx`), so WhatsApp, iMessage and X show the sign or the score, not just a URL.
- Song reads ("Playing now") share the card only, with a link to the home page.

## Tuning the read

- **Personas** live in `src/lib/read.ts` (`P`), and the rule order that picks one is in `readMusic()`.
- **Language labels** map in `LANG`; add a label there if an artist lands in the wrong language.
- **Mood songs** live in `POOL` in `src/lib/moods.ts`, as `[title, artist]` pairs per language. Use an artist name that appears only on the version you want; for example, "Naatu Naatu" is keyed on Kaala Bhairava so it finds RRR, not an older film's song of the same name.

## How "Do our playlists match?" works

- Both fives get a full sign read. The score is 30 + up to 68 points: how alike the two sound (35%), shared languages (25%), shared artists (20%) and how the two signs get on (20%).
- "Where you meet" and "where you don't" come from shared artists and languages, and from the gaps in loudness and brightness.
- The road-trip aux goes to the louder, brighter five; the skip-button fight is each side's artist furthest from the other's sound.
- The song for the two of you is a "falling for someone" pick in a language you share, not by any of your ten artists.

