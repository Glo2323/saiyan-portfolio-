# Saiyan Portfolio

An interactive, Saiyan-themed developer portfolio for **Messie Rutayomba** — Software Developer focused on Java, DevOps, and problem solving.

Instead of a static page, the portfolio is an explorable mini solar system: each planet is a destination (About, Skills, Projects, Learning, Leadership, Career), the character flies between them with a cinematic hyperdrive sequence, and a Scouter HUD tracks orbit, form, and mission status.

---

## Features

### Heliocentric solar system
- A central **Solar Core** (sun) with layered SVG glow, corona, limb shading, and surface detail.
- Every destination planet orbits the sun on its **own separate, non-overlapping circular orbit**.
- Orbital speed follows **Kepler's laws** (inner planets move faster), and planet motion is animated continuously.
- The whole system is scaled down for readability while keeping a real-solar-system feel.

### Galaxy Overview
- Full-system strategic map with orbit paths, the sun, grid, and the explorer marker.
- **Drag to pan**, **scroll to zoom** (zoom toward the cursor), **double-click to re-center**.
- Click any planet to select it as a travel destination.
- Toggle with the header button or the **M** key; **Esc** exits.

### Scouter console
- Explorer profile, power level, current orbit, current form, and mission status.
- Galaxy destination list with visited / current / locked states.
- Quick actions: Resume, GitHub, LinkedIn, Transformations, Galaxy Overview.
- Live **Scouter Radar** canvas showing the sun, orbit rings, planets, current location, and locked target.
- Boot sequence and first-time **Field Guide** (reopen any time), with the "seen" flag persisted in `localStorage`.

### Travel & character
- Target lock → power-up charge → launch → hyperspace cruise → arrival landing sequence.
- Character stays anchored to the destination planet and inherits its orbital motion after landing.
- Seven transformable forms with distinct hair, aura, and eye colors:

  | Form | Name |
  | --- | --- |
  | `base` | Base Form |
  | `ssj` | Super Saiyan |
  | `ssj2` | Super Saiyan 2 (with lightning arcs) |
  | `ssj3` | Super Saiyan 3 |
  | `god` | Super Saiyan God |
  | `blue` | Super Saiyan Blue |
  | `ui` | Ultra Instinct |

### Polish
- Custom Saiyan avatar (SVG) with idle bounce, hair physics, aura, speed glow, and landing impact effects.
- Starfield with twinkle/parallax layers and nebula backdrops.
- Responsive layout (Scouter panel, panels, and transform panel adapt to mobile).
- Accessibility: semantic landmarks, ARIA labels, keyboard focus handling, dialog focus trap, and `prefers-reduced-motion` support that freezes orbit motion and shortens animations.
- All external links open in a new tab with `rel="noopener noreferrer"`.

---

## Destinations

| Planet | ID | Section |
| --- | --- | --- |
| Origin Prime | `about` | About Me / explorer profile |
| Tech Nexus | `skills` | Skills and capabilities |
| Innovation Prime | `projects` | Project archive |
| Training Grounds | `learning` | Learning journey |
| Leadership Core | `leadership` | Leadership experience |
| Career Mission | `career` | Career goals |

---

## Controls

| Action | Input |
| --- | --- |
| Travel to a planet | Click a planet, or a destination in the Scouter |
| Open the Scouter | `Scouter` button (header) |
| Galaxy Overview | `Galaxy Overview` button or `M` |
| Exit Galaxy Overview | `Esc` or the toggle again |
| Pan in Galaxy Overview | Drag empty space |
| Zoom in Galaxy Overview | Scroll wheel / trackpad |
| Re-center Galaxy Overview | Double-click empty space |
| Transform | Bottom-right **Saiyan Transformations** panel |
| Close panels / guide | `Esc` |

---

## Tech stack

- **HTML5** — single-page structure in `index.html`
- **CSS3** — custom properties, gradients, keyframes, responsive layout in `styles.css`
- **Vanilla JavaScript** (ES modules-free IIFE) — animation loop, state machine, SVG character, canvas radar/starfield/particles in `app.js`
- **Node.js** — zero-dependency static server (`server.mjs`)
- **Render** — deployment via `render.yaml`

No frameworks, no build step, no bundler.

---

## Project structure

```
saiyan-portfolio/
├── index.html                  # Page shell: HUD, Scouter, viewport, character, panels
├── styles.css                  # Theme, layout, planets, sun, avatar, responsive rules
├── app.js                      # State, solar system, travel, galaxy view, radar, character
├── server.mjs                  # Zero-dependency static file server (Node)
├── package.json                # npm start / dev scripts
├── render.yaml                 # Render web service blueprint
├── assets/
│   ├── Messie_Rutayomba_Resume.html
│   └── Messie_Rutayomba_Resume.docx
└── README.md
```

---

## Run locally

Requires **Node.js 18+** (or any static file server).

```bash
# from the project folder
npm start
# Saiyan portfolio running on port 3000
```

Open <http://localhost:3000>.

Alternative without npm:

```bash
python -m http.server 8765 --bind 127.0.0.1
```

then open <http://127.0.0.1:8765/index.html>.

### Welcome brief options

The boot/field guide can be controlled with a query parameter:

| URL | Behavior |
| --- | --- |
| `?brief=1` | Force the welcome brief |
| `?brief=0` | Skip the welcome brief |
| `?brief=reset` | Clear the "seen" flag and show it again |

The "seen" flag is stored under `saiyanPortfolio.briefSeen.v1` in `localStorage`.

---

## Deploy

The repo includes `render.yaml` for a **Render** web service:

- Runtime: Node
- Build command: none
- Start command: `npm start`
- Port: `process.env.PORT` (defaults to `3000`)

Push to `main` and let Render deploy the latest commit (or trigger a manual deploy from the Render dashboard).

---

## Customization

Most content lives at the top of `app.js`:

- **`PROFILE`** — name, title, bio, mission, values, facts, power level, and GitHub / LinkedIn / resume links.
- **`locations`** — one entry per planet: title, labels, category, orbit index, size, and panel HTML content.
- **`CHARACTER_CONFIG`** / `formProfiles` — avatar look and per-form colors, aura, hair pose.
- **`WORLD_W` / `WORLD_H` / `SUN`** — world size and sun position.
- **`SOLAR_MU` / `SOLAR_ORBIT`** — orbital radii and speed scaling (Kepler-style).

When you change `app.js` or `styles.css`, bump the cache-busting query in `index.html`:

```html
<link rel="stylesheet" href="styles.css?v=21.6" />
...
<script src="app.js?v=21.6"></script>
```

---

## Author

**Messie Rutayomba**

- GitHub: [@Glo2323](https://github.com/Glo2323)
- LinkedIn: [messie-rutayomba](https://www.linkedin.com/in/messie-rutayomba/)
- Location: Corinth, Texas

---

## Notes

This is a personal portfolio project. The "Saiyan" theme (forms, auras, Scouter, planets) is inspired by *Dragon Ball* and is used here as a playful interface metaphor for a developer portfolio.
