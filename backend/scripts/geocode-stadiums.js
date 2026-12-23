/**
 * One-off: geocode team stadiums to lat/lng via free OpenStreetMap Nominatim.
 * Rate-limited to <=1 req/sec with a descriptive User-Agent per Nominatim policy.
 * Only fills rows missing coordinates; safe to re-run.
 */
const pool = require('../config/database');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function geocode(q) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, { headers: { 'User-Agent': 'SoccerBeacon/1.0 (stadium geocoder; admin@soccerbeacon.com)' } });
  if (!res.ok) return null;
  const data = await res.json();
  if (!Array.isArray(data) || data.length === 0) return null;
  return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
}

async function main() {
  const [teams] = await pool.query(
    `SELECT id, name, stadium, city FROM teams
     WHERE latitude IS NULL AND (stadium IS NOT NULL OR city IS NOT NULL)`
  );
  console.log(`Geocoding ${teams.length} teams…`);
  let ok = 0, miss = 0;
  for (const t of teams) {
    // Try the most specific query first, then fall back.
    const queries = [
      t.stadium && t.city ? `${t.stadium}, ${t.city}` : null,
      t.stadium || null,
      t.city || null,
    ].filter(Boolean);
    let hit = null;
    for (const q of queries) {
      hit = await geocode(q);
      await sleep(1100); // Nominatim: max 1 req/sec
      if (hit) break;
    }
    if (hit) {
      await pool.query('UPDATE teams SET latitude=?, longitude=? WHERE id=?', [hit.lat, hit.lon, t.id]);
      ok++;
    } else {
      miss++;
    }
    if ((ok + miss) % 20 === 0) console.log(`  …${ok + miss}/${teams.length} (ok=${ok} miss=${miss})`);
  }
  console.log(`Done. Geocoded ${ok}, missed ${miss}.`);
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
