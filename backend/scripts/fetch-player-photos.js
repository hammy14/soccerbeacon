/**
 * One-off: backfill player photo_url from Wikipedia (free, CC-licensed thumbnails).
 * Conservative on purpose — a wrong photo is worse than initials — so it only
 * stores an image when the matched page is clearly about a footballer and has a
 * thumbnail, and never for disambiguation pages. Rate-limited & resumable.
 */
const pool = require('../config/database');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = 'SoccerBeacon/1.0 (player photo backfill; admin@soccerbeacon.com)';
const FOOT = /footballer|football|soccer/i;

async function summary(title) {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}?redirect=true`;
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if (!res.ok) return null;
  return res.json();
}

// Try "<name> (footballer)" first (disambiguated), then the bare name.
async function findPhoto(name) {
  for (const title of [`${name} (footballer)`, name]) {
    const s = await summary(title);
    await sleep(250);
    if (!s) continue;
    if (s.type === 'disambiguation') continue;
    const text = `${s.description || ''} ${s.extract || ''}`;
    if (!FOOT.test(text)) continue;
    const src = s.thumbnail?.source || s.originalimage?.source;
    if (src) return src;
  }
  return null;
}

async function main() {
  const [players] = await pool.query(
    'SELECT id, name FROM players WHERE (photo_url IS NULL OR photo_url = "") AND name IS NOT NULL'
  );
  console.log(`Looking up photos for ${players.length} players…`);
  let ok = 0, miss = 0;
  for (const p of players) {
    let src = null;
    try { src = await findPhoto(p.name); } catch { /* skip on error */ }
    if (src && src.length <= 1000) {
      try {
        await pool.query('UPDATE players SET photo_url=? WHERE id=?', [src, p.id]);
        ok++;
      } catch { miss++; }
    } else {
      miss++;
    }
    if ((ok + miss) % 100 === 0) console.log(`  …${ok + miss}/${players.length} (found=${ok})`);
  }
  console.log(`Done. Found ${ok}, none for ${miss}.`);
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
