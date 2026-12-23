# Saiyan Portfolio

An interactive, Saiyan-themed developer portfolio for **Messie Rutayomba** — Software Developer focused on Java, DevOps, and problem solving.

Instead of a static page, the portfolio is an explorable **3D solar system**. Each planet is a destination (About, Skills, Projects, Learning, Leadership, Career), you can fly freely between them, fly into a planet and explore the world inside, and a Scouter HUD tracks orbit, form, and mission status. A 2D world view remains as a fallback for browsers without WebGL.

---

## Features

### 3D solar system
- Central sun with orbiting portfolio planets on inclined elliptical paths (sun at a focus).
- Each planet has its own orbit lane and a distinct look (surface recipe, rings, atmosphere, moons).
- Starfield and nebula sky, baked planet surfaces, and orbit guide lines.
- Orbit speed follows **Kepler's laws** (inner planets move faster).
- Built with **Three.js** (vendored in `vendor/three.min.js`).

### Free flight
- Third-person flight with a chase camera: thrust, brake, turn, climb/descend, and boost.
- Keyboard, mouse (drag to steer, right-drag to look), touch stick, and pinch zoom.
- Flying near a planet shows a prompt; press **E** to enter it, or just fly in.

### Planet worlds
- All six planets are round worlds you fly into: curved horizon, clouds, sea or rivers, streets, traffic, and one landmark per section of the page. Nothing man-made shows from orbit.

  | Planet | World | What moves |
  | --- | --- | --- |
  | Origin Prime | Turquoise islands joined by sea bridges | Boats, gliders, floating isles |
  | Tech Nexus | Violet circuit-board city | Data highways, crystal core |
  | Innovation Prime | Rail-linked cities | Trains, cars, ships |
  | Training Grounds | Green valley with pagodas and an arena | River, falls, a ring course that flares as you fly through |
  | Leadership Core | Golden capital with liquid-gold canals | Sky barges, traffic |
  | Career Mission | Crimson canyon spaceport | Launching rockets, maglev, dishes |

- The planet's menu opens whenever you enter. Pick a place under **Fly to**, or click its section, and the character flies there by itself at an easy pace (at most about a third of the speed used between planets). Steering or **Esc** hands control back.
- Displays and landmarks are generated from the existing portfolio content (single source of truth).

### Galaxy Overview
- Strategic map mode of the whole system with the explorer marker.
- Drag to pan, scroll/pinch to zoom, and enter planets or lock travel targets.
- Toggle with the header button or the **M** key; **Esc** exits.

### Scouter console
- Explorer profile, power level, current orbit, current form, and mission status.
- Galaxy destination list with visited / current / locked states.
- Quick actions: Resume, GitHub, LinkedIn, Transformations, Galaxy Overview.
- Live **Scouter Radar** canvas showing the sun, orbit rings, planets, current location, and locked target.
- Boot sequence and first-time **Field Guide** (reopen any time), with the "seen" flag persisted in `localStorage`.

### Travel & character
- Travel to any destination from the Scouter or Overview: target lock, charge, launch, cruise, and landing sequence.
- After landing, the character stays anchored to the planet and inherits its orbital motion.
- The Saiyan exists in both worlds: the detailed 2D SVG avatar in the fallback view and a jointed 3D rig in space, sharing the same skin tone, middle-parted two-strand twists, outfit, and form profiles. The outfit is Goku Black's: a dark grey wrap tunic over a black high-necked undershirt, a red sash, loose black trousers, white boots, one green Potara earring and a Time Ring. Its colours are in `outfit` in `CHARACTER_CONFIG` (`app.js`); in 3D the tunic's hem and the ends of the sash move with the legs, the flight and the aura. The twists (`space/hair.js`) are simulated: each one has weight and spring, so they swing when the character turns, stream in flight and bounce on the beat of the aura. Every form gives the same twists another shape and rhythm (`hair` in `space/forms.js`).
- The face is modelled on Messi's own proportions, measured in face-widths from the point between the eyes (`space/face.js`): soft jaw, wide almond eyes, rounded nose, open smile. It blinks, looks around, frowns when power builds and shouts at the peak. The Scouter portrait in `index.html` uses the same measurements.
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

### Transformations (3D view)
- Pick a form from the panel or press **1** to **7**. The sequence runs build-up, surge, change, reveal, then hands control back; **Esc** cancels before the change.
- Each form has its own hair shape, stance, flame aura, camera move, shockwaves and sound (`space/forms.js`, `space/audio.js`).
- Near the ground: dust, floating rocks, glowing cracks, and an energy wave that lights buildings, flickers streetlights, pulses railway lights, rattles loose props and parts the clouds. In open space: spherical shockwaves, energy streams, and a ripple along a nearby planet's atmosphere.
- On autopilot, during planet entry and in the Galaxy Overview the form changes without taking over the camera.
- **Effects & sound** in the panel sets cinematic camera, shake, flashes, sound, volume and quality. `prefers-reduced-motion` starts with camera, shake and flashes off.
- Sound is synthesised in the browser. `RECORDED` in `space/audio.js` can name a recording for a form, kept in `assets/audio/`. It plays in place of the synthesised burst, lined up so its hit lands on the change, and the synthesised burst plays whenever the file is missing. To put a form back on the synthesised sound, remove it from `RECORDED`; to change a recording, replace its file and set `hit` to the second where its burst starts.
- To make something in a new scene react in a special way, tag its material: `material.userData.surge = 'lamp' | 'rail' | 'loose' | 'machine' | 'leaf'`. Everything else catches the light automatically.

### Charge-up button
- Hold the lightning button (touch or mouse), or **F**, and the aura builds for about three seconds up to **MAX**; let go and the energy bursts outward, as strong as what was gathered. The form never changes.
- It plays the Saiyan recording (`assets/audio/saiyan.mp3`) in every form: its burst as the aura lights, its steady roar round and round while you hold, louder and higher as the energy climbs, and the burst again when you let go. `HELD` in `space/audio.js` names the file and the seconds that repeat. If the file is missing, the button uses the synthesised sound.
- Hands-on, the character stops, braces and the camera comes round to the front. Keep flying, or stay on autopilot, and the aura builds on the move instead.
- Charge first and transform while still holding: the energy already gathered shortens the build-up.
- With the button focused, **Space** or **Enter** can be held too, and a plain click (voice or switch control) charges and releases by itself. Shake, flashes, camera and sound follow **Effects & sound**. The 2D map has a simple version.

### Polish
- Form-reactive aura, rim light, speed glow, landing impact, and energy particle effects.
- Responsive layout; the Scouter, info panel, and transform panel adapt to mobile.
- Accessibility: semantic landmarks, ARIA labels, focus handling, dialog focus trap, and `prefers-reduced-motion` support (orbit motion freezes, animations shorten).
- All external links open in a new tab with `rel="noopener noreferrer"`.
- Automatic fallback: if WebGL is unavailable, the site continues in the 2D world view (`?view=2d`). If the browser takes the 3D view away for a moment, it is rebuilt and you carry on from the same spot.

### Phones and tablets
- Same planets, scenery, forms and controls as on a computer, with lighter textures and no shadow maps (`space/device.js` picks the quality).
- Phone browsers close pages that use too much memory, so only one planet is held at a time. It is built and uploaded in small steps while you approach, and the last one is freed (`space/engine.js`, `space/upload.js`). If you arrive first, you stay in the clouds until it is ready.
- Anything a planet draws must therefore be its own copy: clone a shape that lives outside the planet's build function before putting it in a mesh.
- If the browser still runs out of memory, the next load uses less; after a second crash the 2D view opens with a link back to 3D.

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

### In space / interiors

| Action | Input |
| --- | --- |
| Fly forward | `W` / `↑` |
| Brake | `S` / `↓` |
| Turn | `A` `D` / `←` `→` |
| Climb / descend | `Space` / `C` (or `Q`) |
| Boost | `Shift` |
| Steer the view | Drag |
| Look around | Right-drag |
| Camera distance | Scroll / pinch |
| Enter planet / read display | `E` or `Enter` |
| Fly to a place on this planet | Click it in the planet's menu (`Esc` or steering cancels) |
| Return to space | `X` |
| Controls help | `H` |
| Galaxy Overview | `M` |
| Touch | Left stick to fly/turn/brake, drag to steer, on-screen boost |

### Everywhere

| Action | Input |
| --- | --- |
| Travel to a planet | Click a planet, or a destination in the Scouter |
| Open the Scouter | `Scouter` button (header) |
| Transform | **Saiyan Transformations** panel, or keys `1` to `7` (`Esc` cancels) |
| Close panels / guide | `Esc` |

---

## Tech stack

- **Three.js** (vendored, no CDN) for the 3D solar system, planet interiors, and flight
- **HTML5** single-page shell in `index.html`
- **CSS3** theme/layout in `styles.css` and `space/space.css`
- **Vanilla JavaScript** (ES modules) organized in `space/` and driven by `app.js`
- **Node.js** zero-dependency static server (`server.mjs`) with gzip compression and ETag revalidation
- **Render** deployment via `render.yaml`

No framework, no bundler, no build step.

---

## Project structure

```
saiyan-portfolio/
├── index.html              # Page shell: HUD, Scouter, viewport, panels, guide
├── app.js                  # Portfolio data, UI, state, and the 2D fallback world
├── styles.css              # Theme, layout, 2D planets, avatar, responsive rules
├── server.mjs              # Static file server (gzip + ETag)
├── package.json            # npm start / dev scripts
├── render.yaml             # Render web service blueprint
├── space/                  # 3D space experience (ES modules)
│   ├── index.js            # Public exports
│   ├── engine.js           # Renderer, scenes, planet entry/exit, overview camera
│   ├── device.js           # Quality per device, and what to do after a crash
│   ├── upload.js           # Hands a planet to the graphics chip in steps, and frees it
│   ├── solar-system.js     # Sun, planets, orbits, sky
│   ├── flight.js           # Flight model and chase camera
│   ├── controls.js         # Keyboard, mouse, and touch input
│   ├── saiyan.js           # Jointed 3D Saiyan character
│   ├── face.js             # The face: shape, eyes, brows, mouth and expressions
│   ├── hair.js             # The two-strand twists: layout, motion and shading
│   ├── forms.js            # How each form powers up: timing, pose, hair, aura, camera
│   ├── powerup.js          # Transformation director: timeline, camera, world and screen effects
│   ├── aura.js             # Flame aura, motes, electrical arcs
│   ├── surge.js            # Makes any scene react to a transformation
│   ├── audio.js            # Transformation sound: synthesiser and recordings
│   ├── interiors.js        # Sky, light and colours per planet; the holo-displays
│   ├── round-world.js      # Shared base of every planet: ground, clouds, collisions, displays, flight paths
│   ├── themed-world.js     # Builds a themed planet from its description
│   ├── worlds/             # The descriptions: origin-prime, tech-nexus, training-grounds, leadership-core, career-mission
│   ├── innovation-prime.js # Innovation Prime: its cities, railway and traffic
│   ├── innovation-cities.js # Ledger City, Transfer Station, Automation Labs
│   ├── innovation-layout.js # Site map and railway routes
│   ├── innovation-map.js   # Coastlines, districts and parks around the cities
│   ├── innovation-kit.js   # Track, train, window and street building blocks
│   ├── effects.js          # Trail, sparks, speed dust, cloud veil
│   ├── hud.js              # Planet tags, prompts, flight readout
│   ├── glsl.js             # Shared shader helpers
│   └── space.css           # 3D view styling
├── vendor/
│   ├── three.min.js        # Three.js (vendored)
│   └── three.LICENSE.txt
├── assets/
│   ├── audio/              # Recordings for the transformations
│   ├── Messie_Rutayomba_Resume.html
│   └── Messie_Rutayomba_Resume.docx
└── README.md
```

---

## Run locally

Requires **Node.js 18+** (or any static file server that serves the folder).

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

### URL options

| URL | Behavior |
| --- | --- |
| `?view=2d` | Force the 2D world view (no WebGL) |
| `?view=3d` | Try the 3D view again after a phone fell back to 2D |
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

- **`PROFILE`** (`app.js`) — name, title, bio, mission, values, facts, power level, and GitHub / LinkedIn / resume links.
- **`locations`** (`app.js`) — one entry per planet: title, labels, category, orbit index, size, and panel content. The 3D scenes and interiors are generated from these.
- **`CHARACTER_CONFIG` / `formProfiles`** (`app.js`) — avatar look and per-form colors, aura, and hair pose, shared by the 2D avatar and the 3D Saiyan.
- **`space/worlds/*.js`** — each themed planet: map, districts, colours, sites (matched to the sections of the page, in order), landmarks, and traffic.
- **`FUTURE_FACILITIES`** (`app.js`) — Innovation Prime sites still being built. Cloud Station and DevOps Outpost are parked here; set `active: true` to bring one back.
- **`WORLD_W` / `WORLD_H` / `SUN`** (`app.js`) and **`ORBIT_SCALE` / `SUN_RADIUS` / `PLANET_LOOK`** (`space/solar-system.js`) — world scale, sun, orbits, and planet appearance.
- **`SOLAR_MU` / `SOLAR_ORBIT`** (`app.js`) — orbital radii and speed scaling.

When you change `app.js`, `styles.css`, or the `space/` modules, bump the cache-busting query in `index.html`:

```html
<link rel="stylesheet" href="space/space.css?v=27.0" />
...
<script src="app.js?v=27.0"></script>
```

---

## Author

**Messie Rutayomba**

- GitHub: [@Glo2323](https://github.com/Glo2323)
- LinkedIn: [messie-rutayomba](https://www.linkedin.com/in/messie-rutayomba/)


---

## Notes

This is a personal portfolio project. The "Saiyan" theme (forms, auras, Scouter, planets) is inspired by *Dragon Ball* and is used here as a playful interface metaphor for a developer portfolio.

Three.js is distributed under the MIT license; see `vendor/three.LICENSE.txt`.
