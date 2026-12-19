/**
 * Sitemap Routes
 * Generates XML sitemap for SEO
 */

const express = require('express');
const router = express.Router();
const pool = require('../config/database');

/**
 * Generate XML sitemap
 */
async function generateSitemap() {
  try {
    const connection = await pool.getConnection();

    // Fetch all public pages
    const [leagues] = await connection.query('SELECT id, updated_at FROM leagues LIMIT 1000');
    const [teams] = await connection.query('SELECT id, updated_at FROM teams LIMIT 5000');
    const [players] = await connection.query('SELECT id, updated_at FROM players LIMIT 10000');
    const [matches] = await connection.query('SELECT id, match_date FROM matches WHERE status IN ("finished", "live") LIMIT 5000');
    const [articles] = await connection.query('SELECT id, published_at FROM articles WHERE status = "published" LIMIT 1000');

    connection.release();

    // Build sitemap XML
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';

    const baseUrl = process.env.BASE_URL || 'https://soccerbeacon.com';

    // Static pages
    const staticPages = [
      { url: '/', priority: 1.0, changefreq: 'daily' },
      { url: '/leagues', priority: 0.9, changefreq: 'weekly' },
      { url: '/teams', priority: 0.9, changefreq: 'weekly' },
      { url: '/players', priority: 0.9, changefreq: 'weekly' },
      { url: '/matches', priority: 0.9, changefreq: 'daily' },
      { url: '/fixtures', priority: 0.9, changefreq: 'daily' },
      { url: '/results', priority: 0.9, changefreq: 'daily' },
      { url: '/leaderboards', priority: 0.8, changefreq: 'weekly' },
      { url: '/articles', priority: 0.8, changefreq: 'weekly' },
    ];

    staticPages.forEach((page) => {
      xml += '  <url>\n';
      xml += `    <loc>${baseUrl}${page.url}</loc>\n`;
      xml += `    <changefreq>${page.changefreq}</changefreq>\n`;
      xml += `    <priority>${page.priority}</priority>\n`;
      xml += '  </url>\n';
    });

    // Dynamic pages - Leagues
    leagues.forEach((league) => {
      xml += '  <url>\n';
      xml += `    <loc>${baseUrl}/leagues/${league.id}</loc>\n`;
      xml += `    <lastmod>${new Date(league.updated_at).toISOString().split('T')[0]}</lastmod>\n`;
      xml += '    <changefreq>weekly</changefreq>\n';
      xml += '    <priority>0.8</priority>\n';
      xml += '  </url>\n';
    });

    // Dynamic pages - Teams
    teams.forEach((team) => {
      xml += '  <url>\n';
      xml += `    <loc>${baseUrl}/teams/${team.id}</loc>\n`;
      xml += `    <lastmod>${new Date(team.updated_at).toISOString().split('T')[0]}</lastmod>\n`;
      xml += '    <changefreq>weekly</changefreq>\n';
      xml += '    <priority>0.7</priority>\n';
      xml += '  </url>\n';
    });

    // Dynamic pages - Players
    players.forEach((player) => {
      xml += '  <url>\n';
      xml += `    <loc>${baseUrl}/players/${player.id}</loc>\n`;
      xml += `    <lastmod>${new Date(player.updated_at).toISOString().split('T')[0]}</lastmod>\n`;
      xml += '    <changefreq>monthly</changefreq>\n';
      xml += '    <priority>0.6</priority>\n';
      xml += '  </url>\n';
    });

    // Dynamic pages - Matches
    matches.forEach((match) => {
      xml += '  <url>\n';
      xml += `    <loc>${baseUrl}/matches/${match.id}</loc>\n`;
      xml += `    <lastmod>${new Date(match.match_date).toISOString().split('T')[0]}</lastmod>\n`;
      xml += '    <changefreq>never</changefreq>\n';
      xml += '    <priority>0.7</priority>\n';
      xml += '  </url>\n';
    });

    // Dynamic pages - Articles
    articles.forEach((article) => {
      xml += '  <url>\n';
      xml += `    <loc>${baseUrl}/articles/${article.id}</loc>\n`;
      xml += `    <lastmod>${new Date(article.published_at).toISOString().split('T')[0]}</lastmod>\n`;
      xml += '    <changefreq>never</changefreq>\n';
      xml += '    <priority>0.8</priority>\n';
      xml += '  </url>\n';
    });

    xml += '</urlset>';

    return xml;
  } catch (err) {
    console.error('Error generating sitemap:', err);
    throw err;
  }
}

/**
 * GET /api/sitemap.xml
 * Returns XML sitemap
 */
router.get('/sitemap.xml', async (req, res) => {
  try {
    const sitemap = await generateSitemap();
    res.header('Content-Type', 'application/xml');
    res.send(sitemap);
  } catch (err) {
    console.error('Error serving sitemap:', err);
    res.status(500).json({ error: 'Failed to generate sitemap' });
  }
});

/**
 * GET /api/sitemap/stats
 * Get sitemap statistics
 */
router.get('/sitemap/stats', async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const [leagueCount] = await connection.query('SELECT COUNT(*) as count FROM leagues');
    const [teamCount] = await connection.query('SELECT COUNT(*) as count FROM teams');
    const [playerCount] = await connection.query('SELECT COUNT(*) as count FROM players');
    const [matchCount] = await connection.query('SELECT COUNT(*) as count FROM matches WHERE status IN ("finished", "live")');
    const [articleCount] = await connection.query('SELECT COUNT(*) as count FROM articles WHERE status = "published"');

    connection.release();

    res.json({
      staticPages: 9,
      leagues: leagueCount[0].count,
      teams: teamCount[0].count,
      players: playerCount[0].count,
      matches: matchCount[0].count,
      articles: articleCount[0].count,
      totalUrls: 9 + leagueCount[0].count + teamCount[0].count + playerCount[0].count + matchCount[0].count + articleCount[0].count,
    });
  } catch (err) {
    console.error('Error getting sitemap stats:', err);
    res.status(500).json({ error: 'Failed to get sitemap stats' });
  }
});

module.exports = { router, generateSitemap };
