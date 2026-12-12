# YUMORI PLAYGROUND — Yumori's Little World

*A Tiny Place for Little Moments of Joy.*

A mobile-first, installable PWA for **YUMORI CLAY**: customers scan the QR code in their package and play with Yumori right away, with no install, login or ads.

## What's inside

| Section | What it does |
|---|---|
| **Home** | A time-of-day greeting, a Yumori you can tap for reactions, a daily gift star, game shortcuts and a message of the day |
| **Explore** | The four mini games, each showing its progress |
| **My Collection** | Total stars, 13 badges (locked/unlocked, with how-to-unlock), the Yumori expressions you've found |
| **Little Messages** | Open envelopes to discover 40 gentle messages (EN + ID), favorite them, share them |
| **About Yumori** | Story, brand, settings (language, music, sound effects), install guide (Android and iOS), privacy, reset progress |

### Games
1. **Memory Match**: Easy (6 pairs), Normal (8) and Hard (12), with flip animations, a move counter, a timer, match/mismatch feedback, best records and 1–3 reward stars.
2. **Find the Little Stars**: 5 illustrated scenes holding 5, 6, 7, 8 and 10 stars. Each scene unlocks the next. You get 3 hints per scene, and stars twinkle gently. Every star has a tap area of at least 44px.
3. **Feed Little Yumori**: 12 treats you can drag or tap onto Yumori, each with its own reaction. You can also pet Yumori (tap or rub) and play: ball, bubbles to pop, dance, nap. 12 expressions are collectible. A friendship level only ever goes up: nothing makes Yumori hungry or sad.
4. **Yumori's Little Garden**: 34 decorations in 6 categories. Drag to move, then make an item bigger or smaller, flip it, bring it to the front, or remove it (button, or drag to the trash). Pick a day, sunset or night sky. Gardens are saved, can be reopened and edited, and are auto-saved as a draft so nothing is lost. A celebration screen can save the garden as a PNG picture.

## Tech
React 19 + TypeScript + Vite, Framer Motion, `vite-plugin-pwa` (Workbox), LocalStorage. No backend, no accounts.

* **Audio** (`src/services/audio.ts`): the music box background music and all sound effects are synthesized live with the Web Audio API. They are 100% original, need zero downloads and work offline. Nothing plays until the first tap. Music and sound effects have separate on/off toggles, both saved.
* **Translations** (`src/translations/`): `en.ts` defines the typed shape, and `id.ts` must match it, so a missing Indonesian string is a compile error.
* **Art** (`src/assets/art/art.tsx`, `src/components/Yumori.tsx`): all illustrations are original inline SVG.
* **Reduced motion** is respected (`prefers-reduced-motion`).

```
src/
  assets/art/      SVG illustration library
  components/      Yumori mascot, nav, modals, toasts, shared UI
  context/         AppContext (language, audio settings, progress, badges)
  data/            badges, foods, games, messages
  games/           memory / stars / feed / garden (logic separate from views)
  hooks/           routing, install prompt, online state, timer
  pages/           Home, Explore, Collection, Messages, About
  services/        audio engine, storage, progress model
  styles/          global styles
  translations/    en + id
```

## Run it

```bash
npm install
npm run dev        # local development
npm run build      # production build -> dist/
npm run preview    # serve the production build (test PWA/offline here)
```

`dist/` is a static site: host it anywhere with HTTPS (Netlify, Vercel, Cloudflare Pages, GitHub Pages…) and point the QR code at its URL. The build uses relative paths, so it also works from a sub-folder.

## Using the official Yumori artwork
The mascot is drawn in **`src/components/Yumori.tsx`** (12 expressions), with a small version as `yumoriMini` in `src/assets/art/art.tsx`. The app icon comes from `scripts/yumori-icon.svg`. If you replace those with the official artwork and then run `npm run icons`, which needs Playwright, the PNG icons are regenerated.

## Living World expansion

- **Living Yumori** (`src/components/living/`): a mood state machine (idle, happy, excited, curious, shy, sleepy, sleeping, dizzy, fainted, waking). Tap for reactions, tap repeatedly to get Yumori excited, press and hold 1.5 s for dizzy and 3 s for a gentle faint; releasing starts the recovery.
- **12 games**: the original four plus Puzzle House, Starry Catcher, Dress Up, Little Café, My Little Room, Sweet Tower Stack, Where Is Yumori? and Little Rhythm Parade (three original songs).
- **Progression** (`src/data/world.ts`, `src/data/badges.ts`): stars are a currency (balance = earned − spent, never negative), 28 badges with progress bars, five world places that wake up with lifetime stars, three rotating daily missions with a bonus, and treasure collections.
- **Save data** stays in LocalStorage under the same keys; old saves are migrated to version 2 without losing stars or badges. Rewards use one-time claim keys so they can't be collected twice.
- **Living Soundscape** (`src/services/audio.ts`): three channels (the original music-box music, Yumori's voice, game sounds) with their own switch and volume on the About page. Every sound is synthesized in the browser, so there are no audio files and no licensing issues.
