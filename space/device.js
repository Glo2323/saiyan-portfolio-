// Decides how much this device is given to draw, and remembers when a phone's browser killed the page.
//   quality 1    computers
//   quality 0.7  phones and tablets: lighter textures, no shadow maps, and one planet in memory at a time (engine.js)
//   quality 0.5  phones with little memory, and any phone after its browser ran out of memory once
// A browser that runs out of memory reloads the page without a word. While the 3D view is on screen we keep a time stamp
// in the tab's own storage and clear it whenever the page is left normally, so finding a fresh one at start means the last
// visit ended in a crash. The first crash lowers the quality; the second switches to the 2D galaxy, so the page can never
// get stuck reloading. `?view=3d` starts over.
const KEY = 'saiyan-3d', BEAT = 5000, FRESH = 60000;
const read = () => { try { return JSON.parse(window.sessionStorage.getItem(KEY)) || {}; } catch (_) { return {}; } };
const write = (v) => { try { window.sessionStorage.setItem(KEY, JSON.stringify(v)); } catch (_) {} };

export function readDevice() {
  const phone = window.matchMedia('(pointer: coarse)').matches || Math.min(window.innerWidth, window.innerHeight) < 600;
  if (!phone) return { quality: 1, crashes: 0, usable: true, watch() {} };
  const record = new URLSearchParams(window.location.search).get('view') === '3d' ? {} : read();
  let crashes = record.crashes || 0;
  if (record.beat && Date.now() - record.beat < FRESH) crashes++;
  write({ crashes });
  const small = (navigator.deviceMemory || 8) <= 3; // Android reports this; iPhones do not
  return {
    quality: small || crashes ? 0.5 : 0.7,
    crashes,
    usable: crashes < 2,
    // Call once the 3D view is running.
    watch() {
      const beat = () => write(document.hidden ? { crashes } : { crashes, beat: Date.now() });
      beat();
      window.setInterval(beat, BEAT);
      document.addEventListener('visibilitychange', beat);
      window.addEventListener('pagehide', () => write({ crashes }));
      window.addEventListener('pageshow', (e) => { if (e.persisted) beat(); });
    },
  };
}
