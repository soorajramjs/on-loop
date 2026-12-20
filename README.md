<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.svg">
    <img src="docs/assets/banner-light.svg" alt="On Loop: your music has a story" width="100%">
  </picture>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-ff5a1f?style=flat-square" alt="MIT License"></a>
  <img src="https://img.shields.io/badge/Next.js-16-111111?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16">
  <img src="https://img.shields.io/badge/API%20keys-none%20needed-ff5a1f?style=flat-square" alt="No API keys needed">
  <img src="https://img.shields.io/badge/languages-Tamil%20%C2%B7%20Hindi%20%C2%B7%20Telugu%20%C2%B7%20Punjabi%20%C2%B7%20English%20%2B-111111?style=flat-square" alt="Indian languages and English">
</p>

<p align="center">
  <b>Tell it the five artists you can't stop playing. It tells you what they say about you.</b><br>
  Your playlist sign, drawn from how your music sounds. And a second page for two people who've just started talking.
</p>

<p align="center"><sub>by <b>Sooraj Ram</b></sub></p>

<p align="center">
  <a href="#how-it-works">How it works</a> ·
  <a href="#what-you-get">What you get</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#run-it">Run it</a> ·
  <a href="docs/setup.md">Setup guide</a>
</p>

<br>

## What is this

People love showing what they listen to. Wrapped proves it once a year. On Loop does it any day, in a minute, with no login.

You add five artists or bands, or drop a screenshot of your listening history or a playlist. Or just tell it the song you're playing right now. It looks them up, works out how each one sounds (calm or loud, bright or bittersweet, simple or layered), their languages, how rare they are and whether they make film music, then reads your **playlist sign**: **The Quiet Romantic**, **The Spark**, **The Storm Chaser**, **The Crate Digger**, **The Daydreamer** and seven more. There are twelve, like the zodiac, tuned so no one sign hogs the results. Like a horoscope, it comes with a B-side (your second sign), a strength, a watch-out, a green flag, a red flag, a best match and a clash.

The point is to send it on: your sign comes as a story-sized card with your **sound print**, a ring for each artist drawn from how they sound.

The second page, **Do our playlists match?**, is for two people who've just started talking. You add your five and the five you asked them for. It shows where your music meets and where it doesn't, three questions to ask them (each about one of their artists), a song for the two of you and who gets the aux on the first road trip. Nothing is saved or sent to them.

It's built to start a conversation, not to be a personality test.

## Why

Most music-taste apps assume you listen in English. A lot of India doesn't. A Tamil film composer and a Punjabi rapper shouldn't both come out as "World music".

So language comes first. Apple's India catalogue labels songs Tamil, Telugu, Bollywood, Punjabi Pop and more, and the read is built on that, not on Western genre buckets.

## Caveats

- **A horoscope, not a diagnosis.** Research links music taste to personality only weakly. The copy is written like a friend teasing you, never like a test result, and it never treats sad songs as a sign of anything.
- **Rarity is global.** Listener counts come from the top 5,000 artists on Spotify worldwide (via kworb.net, an unofficial mirror). Anyone outside that list counts as a deep cut, which is true globally but not always in your city.
- **Language is a best guess.** It comes from Apple's genre labels. "Bollywood" is stamped on any film song, so a few artists can land in the wrong language.
- **Screenshot reading is English-script only.** It reads artist names printed in Latin letters. Names shown only in Tamil, Hindi or other scripts are skipped, so add those by name.
- **Share links are read from public pages.** Spotify's embed page and YouTube's oEmbed are unofficial for this use and can change; if a link fails, typing the song name always works.

## How it works

```
 screenshot ──► text read in your browser ──► smaller lines under each song = artists ──┐
                                                                                    ▼
 five artists ──► iTunes Search (India)  ──► language · era · film share · top song
              └─► kworb listener list     ──► how rare each one is
                                   │
                                   ▼
              Switchboard (or genre rules) ──► how each artist sounds
                                   │
                                   ▼
                 scores pick 1 of 12 signs + B-side + receipts
                                   │
          ┌────────────────────────┼─────────────────────────┐
          ▼                        ▼                         ▼
    result page            sound-print card (canvas)        7-slide video (GSAP + preview)

 "How are you feeling?" ──► chip or keywords ──► Switchboard (optional) ──► hand-picked songs
                                                                           in your languages
```

No AI writes the read. Every line is written by hand for each sign, and the receipts come from the data. AI is used in three small places, and only if Switchboard is set up: rating how an artist sounds (once per artist, then remembered), understanding a feeling someone types that no keyword matches, and writing the pair line and questions on the match page. That text is kept only if it names a real artist from the two lists and passes a few checks; otherwise hand-written templates are used. Without it, genre rules rate the artists, which works well for Western genres and less well for Indian film music, where the store genre only names the language.

## What you get

| | |
|---|---|
| **Artist search** in any language, with covers | **Screenshot reader**: history or playlist, read in your browser, never uploaded |
| **Loading screen**: "Listening to your music on loop…" | **Works with** Spotify, YouTube Music, JioSaavn, Apple Music, Amazon Music screenshots |
| **Playing now**: type a song or paste its link, get a one-song read | **Links** from Spotify, YouTube, YouTube Music, Apple Music, JioSaavn |
| **Playlist sign** from 12, with a B-side | **Why we think so**: three receipts from your artists |
| **Your five, one by one**: each artist's own sign, plus the heart of it, your B-side and the odd one out | **Share links** for signs and matches, with a WhatsApp preview image. Nothing stored: the link carries the result |
| **Strength, watch-out, green flag, red flag** | **Best match and clash** with the other signs |
| **Song of the week**, picked for your sign, new every Monday | |
| **Sound-print share card**, story-sized PNG, one tap | **Video**: seven animated slides over your own top song |
| **Feelings**: five chips plus "Something else…" | **Songs** in your languages, with 30-second previews |
| **Chart rail**: 80% Apple Music India, 20% global picks, daily | **No login, no keys, nothing stored** |

## Screenshots

**Your playlist sign.** The sound print draws one ring per artist from how they sound.

<img src="docs/assets/screens/sign.jpg" alt="The sign page: The Storm Chaser, with the sound print of five artists" width="100%">

<img src="docs/assets/screens/sign-reading.jpg" alt="Why we think so, your reading, and your people" width="100%">

**Do our playlists match?** Your five and theirs, side by side.

<img src="docs/assets/screens/match-input.jpg" alt="The match page with two lists of five artists" width="100%">

<img src="docs/assets/screens/match.jpg" alt="A 78% match between The Storm Chaser and The Maximalist" width="100%">

<img src="docs/assets/screens/match-questions.jpg" alt="Where you meet, where you don't, questions to ask, a song and the first road trip" width="100%">

**On a phone, and the cards you share.**

<p>
  <img src="docs/assets/screens/phone-sign.jpg" alt="The sign page on a phone" width="32%">
  <img src="docs/assets/screens/card-sign.jpg" alt="The story-sized sign card" width="32%">
  <img src="docs/assets/screens/card-match.jpg" alt="The story-sized match card" width="32%">
</p>

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. No keys are needed. To let typed feelings fall back to AI, copy `.env.example` to `.env.local` and fill in your Switchboard URL and key. More in the [setup guide](docs/setup.md).

## Files that matter

| File | What it does |
|---|---|
| `src/lib/signs.ts` | The twelve signs: every line of their copy, glyphs and matches |
| `src/lib/match.ts` | Do our playlists match?: score, where you meet, questions, road trip |
| `src/lib/soundprint.ts` | Draws the sound-print rings from each artist's sound |
| `src/lib/read.ts` | The read engine: language, rarity, sign scores, receipts, song of the week |
| `src/lib/vibe.ts` | How each artist sounds: Switchboard ratings, with genre rules as the fallback |
| `src/lib/moods.ts` | Feeling keywords, the Switchboard fallback, the song pool per mood and language |
| `src/lib/itunes.ts` | Artist search, artist songs and song lookup on the iTunes India store |
| `src/lib/kworb.ts` | Spotify monthly listeners for the top 5,000 artists, cached |
| `src/lib/screenshot.ts` | Picks artist names out of screenshot text: smaller lines, separators, app buttons |
| `src/components/ScreenshotDrop.tsx` | Drop, paste or pick a screenshot; reads it in the browser with Tesseract.js |
| `src/lib/link.ts` | Share links: packs a sign or a match into a short URL and reads it back |
| `src/lib/nowplaying.ts` | Share link → song, and the one-song read (moments and receipts) |
| `src/lib/chart.ts` | Apple Music's most-played charts: India's for Playing now, an 80/20 India and global mix for the home page |
| `src/components/` | Home, Result, SoundPrint, the match pages and cards, Share, Video, and the shared audio player |

## License

MIT © 2026 Sooraj Ram. Song previews and artwork belong to their owners and are streamed from Apple; nothing is stored or rehosted.
