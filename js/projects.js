/*
 * Portfolio projects catalog (paginated at 6 projects per page).
 * To connect a newly deployed Cloudflare Pages or GitHub Pages app,
 * simply add or update its `live` URL below.
 */
globalThis.PORTFOLIO_PROJECTS = [
  {
    num: "01",
    id: "ashburton-field-notes",
    name: "Ashburton Field Notes",
    category: "web",
    thumb: "assets/thumbs/01-ashburton.jpg",
    summary:
      "Illustrated Mid Canterbury field guide with living canvas animations, 15 mapped places, synthesized audio, and a WebGL shader lab.",
    detail:
      "Zero-dependency static site celebrating Ashburton & Mid Canterbury, New Zealand. Features animated fauna anchored to painted artwork, watercolour ink-bloom transitions, an interactive 15-place isometric map with visited tracking, a 10-era history timeline, and a 60 fps WebGL shader workbench.",
    tags: ["HTML/JS", "WebGL", "Web Audio"],
    repo: "https://github.com/rimkahan888/ashburton-field-notes",
    live: "https://rimkahan888.github.io/ashburton-field-notes/",
  },
  {
    num: "02",
    id: "semesta",
    name: "Semesta",
    category: "web",
    thumb: "assets/thumbs/02-semesta.jpg",
    summary:
      "Atmospheric luxury villa & property developer website with 301 scroll-scrubbed WebP frames, WebGL foliage/lantern shaders, and Balinese rindik audio.",
    detail:
      "Zero-dependency single-page experience for Semesta, a luxury villa and residential developer. Features a 300vh scroll-scrubbed cinematic hero, real-time WebGL swaying foreground foliage, layered warm lantern lighting, drifting petals, and an ambient Balinese rindik soundtrack.",
    tags: ["WebGL", "Scroll FX", "HTML/JS"],
    repo: "https://github.com/rimkahan888/semesta",
    live: "https://rimkahan888.github.io/semesta/",
  },
  {
    num: "03",
    id: "saltwind-dune-skiff",
    name: "Saltwind Dune Skiff",
    category: "web",
    thumb: "assets/thumbs/24-saltwind.jpg",
    summary:
      "Interactive, 100% procedural 3D desert skiff built in pure JS & WebGL (1,127 parts, 114k triangles, 0 image files) with paint shop, flyby & hangar.",
    detail:
      "Fly, repaint, and peel back the armor of a procedural desert skiff at Saltwind Hangar 07. Features six times of day, live flight telemetry, armor & weathering sliders, cinematic flyby, wingman, weapons challenge, and photo mode—all under 1 MB with zero external textures.",
    tags: ["WebGL", "Procedural 3D", "HTML/JS"],
    repo: "https://github.com/rimkahan888/saltwind-dune-skiff",
    live: "https://rimkahan888.github.io/saltwind-dune-skiff/",
  },
  {
    num: "04",
    id: "terraform-004",
    name: "Terraform 004 Practice Lab",
    category: "tools",
    thumb: "assets/thumbs/terraform004.jpg",
    summary:
      "Interactive HashiCorp Terraform Associate (004) study dashboard with 54 scenario cards, split explanation drawer, and step-by-step terminal simulator.",
    detail:
      "Zero-dependency Terraform Associate (004) exam prep app featuring 54 challenging IaC questions, Explain & Simulate tabs with interactive CLI walk-throughs, localStorage mastery tracking, resizable card/panel sliders, and distraction-free Simple Mode.",
    tags: ["Terraform", "IaC", "HTML/JS"],
    repo: "https://github.com/rimkahan888/terraform-practice-lab",
    live: "https://rimkahan888.github.io/terraform-practice-lab/",
  },
  {
    num: "05",
    id: "pokeatlas",
    name: "PokéAtlas",
    category: "web",
    thumb: "assets/thumbs/10-pokemon.jpg",
    summary:
      "Dark editorial Pokémon spotlight, 1v1 VS Battle Arena, holographic vault, and 18-type Squad Strategy War Room.",
    detail:
      "Powered live by PokéAPI v2 with Mega/Regional form switching, interactive battle matchups, and smart counter recommendations.",
    tags: ["WebGL", "PokéAPI", "HTML/JS"],
    repo: "https://github.com/rimkahan888/pokeatlas",
    live: "https://rimkahan888.github.io/pokeatlas/",
  },
  {
    num: "06",
    id: "prompt-folio",
    name: "The Prompt Folio",
    category: "tools",
    plate: "linear-gradient(135deg, #2a241b 0%, #15171c 60%, #1f2836 100%)",
    summary:
      "Single-page prompt studio that crafts still-image backgrounds and short animation prompts in full sentences.",
    detail:
      "Keywords are optional. Generate replaces one plate, earlier prompts stay in History, and starred lines sit in Favourites. Word banks live in one file with zero build step, published via GitHub Actions.",
    tags: ["HTML", "CSS", "JavaScript"],
    repo: "https://github.com/rimkahan888/mother-of-all-prompt",
    live: "https://rimkahan888.github.io/mother-of-all-prompt/",
  },
  {
    num: "07",
    id: "ui-ux-pro-max",
    name: "UI UX Pro Max",
    category: "tools",
    plate: "linear-gradient(135deg, #1b2a33 0%, #14161b 60%, #2d2219 100%)",
    summary:
      "Interactive reference pages for design styles, curated color palettes, font pairings, and a UI/UX glossary.",
    detail:
      "Static HTML reference atlas for the UI UX Pro Max design system—covering visual style samples, palette boards, typography pairings, and terminology with zero build step.",
    tags: ["HTML", "Design Systems"],
    repo: "https://github.com/rimkahan888/skills",
    live: "https://rimkahan888.github.io/skills/ui-ux-pro-max/",
  },
  {
    num: "08",
    id: "filter-lab",
    name: "Filter Lab",
    category: "web",
    thumb: "assets/thumbs/03-filter-lab.jpg",
    summary:
      "Browser-based optical and print art studio: 106 real-time styles, live tuning controls, and full-resolution export.",
    detail:
      "Transforms any photo into print, geometric, or retro-digital artwork entirely client-side with React, Vite, and Canvas processing—no uploads required.",
    tags: ["React", "TypeScript", "Vite"],
  },
  {
    num: "09",
    id: "music-atlas",
    name: "Music Atlas",
    category: "web",
    thumb: "assets/thumbs/19-music-atlas.jpg",
    summary:
      "Interactive graph mapping 192 artists across 14 musical territories, with a mood compass, radio, and listening passport.",
    detail:
      "Built with React Flow and TypeScript to explore musical lineages, detours, and curated listening journeys on a pan-and-zoom canvas.",
    tags: ["React Flow", "TypeScript", "Vite"],
  },
  {
    num: "10",
    id: "tsukinos-treasures",
    name: "Tsukino's Treasures",
    category: "web",
    thumb: "assets/thumbs/20-tsukinos-treasures.jpg",
    summary:
      "Stylized Studio Ghibli antique storefront built in headless Blender—pairing a 360° 3D model with 2.5D parallax projection.",
    detail:
      "Scripted Blender scene exported to glTF/GLB with selective 2.5D camera projection, interactive parallax stage, and before/after fidelity wipe.",
    tags: ["Blender", "3D / 2.5D", "glTF"],
  },
  {
    num: "11",
    id: "championship-manager",
    name: "Championship Manager 26/27",
    category: "tools",
    thumb: "assets/thumbs/23-championship-manager.jpg",
    summary:
      "Modern-retro football management sim with 120 clubs across 6 European leagues, live match commentary, and transfer deadline day.",
    detail:
      "Homage to Championship Manager 98/00 featuring 2,965 players, fog-of-war scouting, tactical run arrows, boardroom negotiations, synthesized 90s broadcast audio, and Android tablet packaging.",
    tags: ["Game / Sim", "PWA", "Web Audio"],
  },
  {
    num: "12",
    id: "painterly-fandeck",
    name: "Painterly Fandeck",
    category: "web",
    thumb: "assets/thumbs/18-fandeck.jpg",
    summary:
      "Art-gallery sample board showcasing eight painterly wallpaper styles with pigment swatches and full-screen inspection.",
    detail:
      "Designed for tablet and desktop exploration with tactile swatch strips, full-bleed inspection mode, and curated art prompts.",
    tags: ["Gallery", "HTML/JS", "CSS"],
  },
  {
    num: "13",
    id: "idx-top-40",
    name: "IDX Top 40",
    category: "tools",
    thumb: "assets/thumbs/15-idx-top-40.jpg",
    summary:
      "One-screen market wall of the 40 largest stocks on the Indonesia Stock Exchange, templated for ASX, NZX, and SGX.",
    detail:
      "High-density editorial financial board built with crisp SVG sparklines and keyboard-friendly screening.",
    tags: ["Dashboard", "SVG", "HTML/JS"],
  },
  {
    num: "14",
    id: "nocturne-motion",
    name: "Nocturne Motion",
    category: "web",
    thumb: "assets/thumbs/16-nocturne.jpg",
    summary:
      "Kinetic film and motion direction studio site whose showreel renders live in procedural code.",
    detail:
      "Lightweight Canvas-driven motion sequences paired with crisp editorial typography and restrained dark staging.",
    tags: ["Canvas", "Motion", "HTML/CSS"],
  },
  {
    num: "15",
    id: "cozy-clay-solitaire",
    name: "Cozy Clay Solitaire",
    category: "tools",
    thumb: "assets/thumbs/12-solitaire.jpg",
    summary:
      "Calm Klondike solitaire with tactile clay tiles on a slate tray and a chill jazz soundtrack.",
    detail:
      "Modular ES JavaScript card engine focused on tactile physics, peaceful pacing, and distraction-free play.",
    tags: ["Game", "ES Modules", "Audio"],
  },
  {
    num: "16",
    id: "sdlc",
    name: "SDLC",
    category: "tools",
    plate: "linear-gradient(135deg, #1b2434 0%, #13151b 60%, #24211b 100%)",
    summary:
      "Cheatsheet and prompt builder for an AI-native software lifecycle, from plan through maintain.",
    detail:
      "Walks six engineering stages and assembles tailored prompts per phase. Built with a Vue + TypeScript frontend and ASP.NET Core on .NET 10.",
    tags: ["Vue", "TypeScript", ".NET 10"],
    repo: "https://github.com/rimkahan888/SDLC",
  },
  {
    num: "17",
    id: "rat-race-escape",
    name: "Rat Race Escape",
    category: "tools",
    plate: "linear-gradient(135deg, #212c22 0%, #14161a 60%, #2d2318 100%)",
    summary:
      "Original personal-finance board game built in a seven-day sprint with Vue 3 and .NET 10.",
    detail:
      "Pick a profession, manage cash flow, and acquire assets to escape the monthly track. Integer-cent financial rules live in .NET 10 with CI testing via GitHub Actions.",
    tags: ["Vue", "TypeScript", ".NET 10"],
    repo: "https://github.com/rimkahan888/rat-race-escape",
  },
];
