# Johan Karjadi · Portfolio

Personal portfolio landing page, published with **GitHub Pages** from the root of `main`.

**Live site:** https://rimkahan888.github.io/

Built with plain HTML, CSS, and vanilla JavaScript—zero frameworks, zero dependencies, and no build step.

---

## Preview

![Johan Karjadi Portfolio — Misty Celadon](docs/screenshots/portfolio-home.png)
*Misty Celadon ink and watercolor portfolio featuring swimming koi fish, falling water droplets with concentric ripples, corner lotus leaves, peaceful acoustic guitar audio, and a minimal 6-per-page project grid.*

---

## Design & Features

- **Chinese Watercolor (*Shuimo*) Koi & Water-Drop Pond:** A textured celadon wash on *xuan* rice paper, articulated multi-segment koi fish swimming gently with depth shadows, falling water droplets spawning concentric surface ripples, and click-to-ripple interactivity (`js/bg-shader.js`).
- **Compact 3-column thumbnail grid (6 per page):** Responsive gallery layout capped at **6 projects per page** (`← Prev` · `01` `02` `03` · `Next →`) so each view stays curated and breathable while conveying a deep expandable archive.
- **Category filtering:** Instant client-side filtering across `All`, `Live`, `Web & 3D`, and `Games & Tools`.
- **Interactive detail modal:** Click any card (or press `Enter` / `Space`) to inspect the full description, tech stack, and links (`Launch Live App ↗` / `View on GitHub ↗`); press `Esc` or click outside to close.
- **Acoustic soundtrack & UI sounds:** Plays *"Acoustic Meditation 2"* by [Jason Shaw (Audionautix)](https://audionautix.com/) under Creative Commons CC BY 4.0 as soon as the browser allows. If audible autoplay is blocked, a tap, click or keypress starts the track. Use the header music button or `M` to mute or resume. The track loops, fades out in hidden tabs and respects manual mute when you return.
- **Accessible & resilient:** Keyboard navigable, `prefers-reduced-motion` aware, and zero external build tooling.

---

## Project Structure

```text
.
├── index.html                   # Portfolio landing page + detail modal
├── css/styles.css               # Misty Celadon theme & responsive grid
├── js/
│   ├── projects.js              # Single-file project catalog (edit here to add/link apps)
│   ├── audio.js                 # Looping guitar player and Web Audio UI effects
│   ├── bg-shader.js             # Chinese watercolor Koi & falling water-drop pond canvas
│   └── main.js                  # Grid renderer, pagination & modal controller
├── assets/
│   ├── celadon.svg                      # Static watercolor wash
│   ├── audio/acoustic-meditation-2.mp3  # CC BY 4.0 acoustic guitar track (Jason Shaw)
│   └── thumbs/                          # Compact 16:10 project preview thumbnails
├── docs/screenshots/            # README preview screenshot
└── .nojekyll                    # Serves static files directly on GitHub Pages
```

---

## How to Update

### Edit the intro
In `index.html`, update the `.hero-copy` headline and `.intro` paragraph to personalize your short bio. (By default, only your GitHub profile `https://github.com/rimkahan888` is linked—no personal email, phone, or address.)

### Add or link a live project
All projects live in `PORTFOLIO_PROJECTS` inside `js/projects.js`. Add a new entry—or simply add a `live` URL to an existing card once deployed on **Cloudflare Pages** or **GitHub Pages**:

```js
{
  num: "01",
  id: "ashburton-field-notes",
  name: "Ashburton Field Notes",
  category: "web", // "web" or "tools"
  thumb: "assets/thumbs/01-ashburton.jpg",
  summary: "One concise line shown on the card.",
  detail: "Full description shown in the detail modal.",
  tags: ["HTML/JS", "WebGL", "Web Audio"],
  repo: "https://github.com/rimkahan888/ashburton-field-notes",
  live: "https://ashburton-field-notes.pages.dev/" // adds green Live badge + Launch button
}
```

---

## Preview Locally

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080/`.

## Publish

Commit and push to `main`—GitHub Pages automatically publishes the root of `main` to **https://rimkahan888.github.io/**.
