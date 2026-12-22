-- Launch content pack for Soccer Beacon (Project 66 / task #1549).
-- Adds 14 articles across the four launch content types — league previews,
-- team guides, match previews, and player profiles — all tagged to real league
-- rows (PL=1, La Liga=2, Serie A=3, Bundesliga=4, Ligue 1=5, Eredivisie=6,
-- Primeira Liga=7). Match previews reference real scheduled fixtures and link to
-- their match page. Idempotent on re-run via the UNIQUE slug + INSERT IGNORE.
--
-- Also repairs 5 pre-existing articles mis-tagged to Bundesliga (4) / Ligue 1 (5):
-- they are about MLS and the Champions League, neither of which is a league row,
-- so they are set to NULL (uncategorised) rather than shown under the wrong league.

UPDATE articles SET league_id = NULL
 WHERE slug IN (
   'mls-growth-american-footballs-rising-star',   -- defensive: match by likely slug
   'lafc-ambitions-building-championship-team',
   'champions-league-europes-elite-battle',
   'tactical-evolution-modern-football',
   'young-talents-to-watch-future-of-football'
 );
-- Fallback by id for the known mislabeled rows (MLS=13,14 as Bundesliga; CL=15,16,17 as Ligue 1).
UPDATE articles SET league_id = NULL WHERE id IN (13,14,15,16,17) AND league_id IN (4,5);

INSERT IGNORE INTO articles (title, slug, content, excerpt, author_id, league_id, featured_image, status, published_at, created_at) VALUES

-- ── League previews ─────────────────────────────────────────────────────────
('Bundesliga Season Preview: Can Anyone Break the Bavarian Grip?', 'bundesliga-season-preview-bavarian-grip',
'<h2>Bundesliga Season Preview</h2><p>Germany''s top flight remains one of Europe''s most entertaining divisions, blending relentless attacking football with some of the continent''s best-run clubs and loudest terraces. As a new campaign gets underway, the familiar question returns: can the chasing pack finally close the gap at the top?</p><h3>The title picture</h3><p>Bayern Munich begin as favourites once again, backed by squad depth and financial muscle that no domestic rival can match. But Bayer Leverkusen, RB Leipzig and Borussia Dortmund all have the talent to punish any slip, and recent seasons have shown the race is tighter than the record books suggest.</p><h3>What to watch</h3><p>Expect goals. The Bundesliga regularly posts the highest goals-per-game average of Europe''s big five leagues, driven by high defensive lines and coaches who prize pressing and quick transitions. Keep an eye on the division''s production line of young talent, too, with clubs like Stuttgart and Freiburg once again punching above their weight.</p><h3>The verdict</h3><p>Bayern are the team to beat, but the Bundesliga''s unpredictability lower down the table makes it essential viewing from the opening whistle to the final day.</p>',
'A new Bundesliga season brings the same question: can Leverkusen, Leipzig or Dortmund finally challenge Bayern Munich at the top of Germany''s most entertaining division?',
NULL, 4, NULL, 'published', NOW(), NOW()),

('Ligue 1 Season Preview: PSG''s Reign and the Chasing Pack', 'ligue-1-season-preview-psg-reign',
'<h2>Ligue 1 Season Preview</h2><p>French football has never been in better shape as a talent factory, and Ligue 1 is where many of the world''s brightest prospects announce themselves before the giants of Europe come calling.</p><h3>Paris and the rest</h3><p>Paris Saint-Germain remain the dominant force, with resources and ambition that set them apart domestically. Yet the post-galactico era has seen PSG lean more heavily on youth and collective structure, which has made them both more sustainable and, at times, more vulnerable.</p><h3>The challengers</h3><p>Marseille, Monaco, Lille and Lyon form a competitive second tier, each capable of a European push and the occasional upset in the Classique or against the champions. Monaco in particular continue to blend elite recruitment with a fearless approach to playing young players.</p><h3>The verdict</h3><p>PSG start as clear favourites, but Ligue 1''s depth of attacking talent and its reputation for springing surprises make the chase well worth following.</p>',
'PSG remain the team to beat in France, but Marseille, Monaco and Lille head a competitive chasing pack in a league renowned for producing world-class young talent.',
NULL, 5, NULL, 'published', NOW(), NOW()),

('Eredivisie Preview: Dutch Football''s Three-Way Battle', 'eredivisie-preview-dutch-three-way-battle',
'<h2>Eredivisie Preview</h2><p>The Eredivisie has long been the spiritual home of attacking, academy-driven football, a league where total-football principles are still taught and where the next generation of stars is given room to shine.</p><h3>The traditional powers</h3><p>Ajax, PSV Eindhoven and Feyenoord continue to set the standard, and the title typically runs through this trio. Each combines a storied academy with shrewd recruitment, and the rivalry between them produces some of the most charged fixtures in Dutch sport.</p><h3>Why it matters</h3><p>For scouts and neutrals alike, the Eredivisie is essential viewing. Its emphasis on technical development and front-foot football means breakout seasons are common, and the division remains one of the most reliable springboards to Europe''s elite.</p><h3>The verdict</h3><p>Expect a tight race at the top and a steady stream of future household names emerging below it.</p>',
'Ajax, PSV and Feyenoord headline a league built on attacking football and elite youth development, making the Eredivisie one of Europe''s best watches for emerging talent.',
NULL, 6, NULL, 'published', NOW(), NOW()),

('Primeira Liga Preview: Portugal''s Big Three Battle for Supremacy', 'primeira-liga-preview-portugal-big-three',
'<h2>Primeira Liga Preview</h2><p>Portugal''s top division punches far above its weight. A hotbed of tactical innovation and a renowned selling league, the Primeira Liga consistently produces coaches and players who go on to define the game at the highest level.</p><h3>Benfica, Porto and Sporting</h3><p>The title is almost always a three-horse race between Benfica, Porto and Sporting CP. Their academies rank among the most productive in world football, and their European pedigree keeps Portuguese football firmly on the map.</p><h3>Beyond the giants</h3><p>Braga have established themselves as credible disruptors, regularly qualifying for Europe and developing players of genuine quality. Below them, a competitive mid-table ensures few easy nights for the big three.</p><h3>The verdict</h3><p>A fiercely contested title race and a conveyor belt of talent make the Primeira Liga one of Europe''s most rewarding leagues to follow.</p>',
'Benfica, Porto and Sporting CP renew their three-way rivalry in a selling league famed for producing elite players and coaches — with Braga ready to disrupt.',
NULL, 7, NULL, 'published', NOW(), NOW()),

-- ── Team guides ─────────────────────────────────────────────────────────────
('Club Guide: Bayern Munich, Germany''s Relentless Champions', 'club-guide-bayern-munich',
'<h2>Club Guide: Bayern Munich</h2><p>Few clubs in world football combine sustained dominance with financial stability quite like Bayern Munich. The Bavarian giants have set the standard in Germany for decades and remain a fixture in the latter stages of the Champions League.</p><h3>Identity and style</h3><p>Bayern are defined by control: high possession, aggressive pressing and relentless attacking pressure. The club''s "Mia san mia" ("We are who we are") ethos captures a culture of expectation where only trophies are considered success.</p><h3>Strengths</h3><p>Squad depth, elite recruitment and a world-class academy give Bayern the ability to reload rather than rebuild. The club''s member-owned structure also keeps it financially grounded while competing with Europe''s biggest spenders.</p><h3>Outlook</h3><p>Domestically, Bayern remain the benchmark. The challenge, as ever, is converting that dominance into European glory against the continent''s elite.</p>',
'Bayern Munich combine decades of German dominance with financial stability, a world-class academy and a trophy-or-nothing culture built on relentless attacking football.',
NULL, 4, NULL, 'published', NOW(), NOW()),

('Club Guide: Paris Saint-Germain, France''s Superpower', 'club-guide-paris-saint-germain',
'<h2>Club Guide: Paris Saint-Germain</h2><p>Transformed into a global brand over the past decade, Paris Saint-Germain are the undisputed heavyweight of French football and one of the most recognisable clubs on the planet.</p><h3>Identity and style</h3><p>PSG play with flair and ambition, blending technical quality with pace in the final third. Recent seasons have seen a deliberate shift towards a younger, more collective squad rather than a reliance on individual superstars.</p><h3>Strengths</h3><p>Financial power, a magnetic pull for talent and a strong academy give PSG unmatched resources in France. The Parc des Princes provides one of the great European atmospheres on big nights.</p><h3>Outlook</h3><p>Domestic dominance is expected; the defining measure of this era remains sustained success in the Champions League, the trophy the club covets most.</p>',
'PSG are France''s global superpower — financial muscle, elite talent and a shift towards youth, all chasing the one prize that has defined the project: the Champions League.',
NULL, 5, NULL, 'published', NOW(), NOW()),

-- ── Match previews (real scheduled fixtures) ────────────────────────────────
('Match Preview: Aston Villa vs Leeds United', 'match-preview-aston-villa-vs-leeds-united',
'<h2>Match Preview: Aston Villa vs Leeds United</h2><p>Boxing Day football returns to Villa Park as Aston Villa host Leeds United in a Premier League clash with plenty riding on it for both sides. Kick-off is set for the traditional festive early slot.</p><h3>Aston Villa</h3><p>Villa will fancy their chances on home soil, where their energetic, front-foot approach has made them a difficult proposition. Expect them to press high and look to get their creative players on the ball early.</p><h3>Leeds United</h3><p>Leeds travel with their usual intensity and a vocal travelling support. Their challenge will be to withstand the early pressure and use their transitions to hit Villa on the break.</p><h3>Verdict</h3><p>Home advantage and momentum point towards Villa, but Leeds have the spirit to make it a contest. Follow the full build-up and live updates on the <a href="/matches/22">match centre</a>.</p>',
'Aston Villa host Leeds United in a Boxing Day Premier League clash at Villa Park — a test of Villa''s front-foot football against Leeds'' trademark intensity.',
NULL, 1, NULL, 'published', NOW(), NOW()),

('Match Preview: Fulham vs Brighton & Hove Albion', 'match-preview-fulham-vs-brighton',
'<h2>Match Preview: Fulham vs Brighton &amp; Hove Albion</h2><p>Craven Cottage hosts a compelling festive fixture as Fulham welcome Brighton &amp; Hove Albion. Two sides who like to play football the right way should serve up an open Premier League encounter.</p><h3>Fulham</h3><p>Fulham are well organised and dangerous on their day, with the quality to trouble any side when their attack clicks. The Cottage remains a tough place to visit.</p><h3>Brighton</h3><p>Brighton''s possession-based, positional style makes them one of the league''s most watchable teams. Their ability to build through the thirds will test Fulham''s defensive discipline.</p><h3>Verdict</h3><p>A close game between two technical sides — expect chances at both ends. Catch the team news and live score on the <a href="/matches/24">match centre</a>.</p>',
'Fulham host Brighton at Craven Cottage in a festive Premier League meeting of two technical, football-first sides — expect an open game with chances at both ends.',
NULL, 1, NULL, 'published', NOW(), NOW()),

('Match Preview: Sporting CP vs Estoril Praia', 'match-preview-sporting-cp-vs-estoril-praia',
'<h2>Match Preview: Sporting CP vs Estoril Praia</h2><p>Sporting CP return to the Estádio José Alvalade to face Estoril Praia in a Primeira Liga fixture where the title-chasing hosts will be expected to take all three points.</p><h3>Sporting CP</h3><p>One of Portugal''s big three, Sporting carry genuine title ambitions and the attacking quality to break down stubborn opposition. In front of their own fans, they will look to set the tempo from the first whistle.</p><h3>Estoril Praia</h3><p>Estoril arrive as clear underdogs but will take heart from Portuguese football''s reputation for upsets. A disciplined, compact display and a clinical edge on the counter represent their best route to a result.</p><h3>Verdict</h3><p>Sporting are strong favourites at home, but Estoril will fancy a chance if they can frustrate the hosts. Live updates on the <a href="/matches/303">match centre</a>.</p>',
'Title-chasing Sporting CP host underdogs Estoril Praia at the Alvalade in a Primeira Liga fixture the hosts are heavily favoured to win.',
NULL, 7, NULL, 'published', NOW(), NOW()),

('Match Preview: Braga vs Académico de Viseu', 'match-preview-braga-vs-academico-viseu',
'<h2>Match Preview: Braga vs Académico de Viseu</h2><p>Braga continue their push to disrupt Portugal''s established order as they host Académico de Viseu in the Primeira Liga. The Arsenalistas will want to keep pace with the division''s leading pack.</p><h3>Braga</h3><p>Braga have built a reputation as credible challengers to Portugal''s big three, backed by smart recruitment and regular European football. At home, they are expected to dominate possession and territory.</p><h3>Académico de Viseu</h3><p>Viseu face a demanding afternoon but will relish the test. Organisation out of possession and efficiency in the final third will be key to springing a surprise.</p><h3>Verdict</h3><p>Braga''s quality should tell, though cup-tie concentration will be needed against spirited opponents. Follow it live on the <a href="/matches/302">match centre</a>.</p>',
'Europe-chasing Braga host Académico de Viseu in the Primeira Liga, aiming to keep pace with Portugal''s leading pack against spirited opposition.',
NULL, 7, NULL, 'published', NOW(), NOW()),

-- ── Player profiles (evergreen, real-world facts) ───────────────────────────
('Player Profile: Mohamed Salah', 'player-profile-mohamed-salah',
'<h2>Player Profile: Mohamed Salah</h2><p>Few forwards have redefined a club''s era quite like Mohamed Salah. The Egyptian winger has established himself as one of the finest attackers of his generation and a genuine Premier League great.</p><h3>Playing style</h3><p>Operating off the right flank, Salah is lethal cutting inside onto his stronger left foot. His blend of acceleration, close control and ruthless finishing has produced a remarkable goal return season after season, and he is equally capable of creating for teammates.</p><h3>Why he matters</h3><p>Beyond the numbers, Salah is a global icon whose influence stretches far beyond football, particularly across the Arab world and Africa. His consistency and professionalism have made him a model modern forward.</p><h3>Legacy</h3><p>Whatever comes next, Salah''s place among the Premier League''s most devastating attackers is already secure.</p>',
'Egyptian winger Mohamed Salah has redefined an era with his pace, left-footed finishing and relentless consistency, cementing his status as a Premier League great.',
NULL, 1, NULL, 'published', NOW(), NOW()),

('Player Profile: Erling Haaland', 'player-profile-erling-haaland',
'<h2>Player Profile: Erling Haaland</h2><p>A striker built for the modern game, Erling Haaland has rewritten scoring records almost everywhere he has played. The Norwegian is a phenomenon whose goal output has set new standards in the Premier League.</p><h3>Playing style</h3><p>Haaland combines extraordinary physical presence with pace, power and a predator''s instinct inside the box. His movement in the channels and clinical finishing make him almost impossible to contain one-on-one.</p><h3>Why he matters</h3><p>Still early in his career, Haaland has already become the benchmark for the modern number nine. His relentless appetite for goals and ruthless efficiency have made him a nightmare for defenders across Europe.</p><h3>Outlook</h3><p>If he maintains his trajectory, Haaland is on course to challenge some of the most storied scoring records in the game.</p>',
'Norwegian striker Erling Haaland has rewritten scoring records with a rare mix of power, pace and ruthless finishing, setting the standard for the modern number nine.',
NULL, 1, NULL, 'published', NOW(), NOW()),

('Player Profile: Kylian Mbappé', 'player-profile-kylian-mbappe',
'<h2>Player Profile: Kylian Mbappé</h2><p>A World Cup winner before his twentieth birthday, Kylian Mbappé has spent his career operating at a level few can reach. The France captain is among the most electrifying attackers the game has ever seen.</p><h3>Playing style</h3><p>Mbappé''s defining weapon is explosive speed allied to immaculate control at full tilt. Whether cutting in from the left or running in behind, his acceleration and composure in front of goal make him a constant threat.</p><h3>Why he matters</h3><p>As the face of a generation of French talent and a global marketing force, Mbappé carries influence on and off the pitch. His big-game record and leadership for the national team have only enhanced his reputation.</p><h3>Outlook</h3><p>Still in his prime, Mbappé remains one of the players most likely to define the biggest nights in European football.</p>',
'France captain Kylian Mbappé pairs explosive pace with elite finishing to rank among the most electrifying and decisive attackers in world football.',
NULL, 2, NULL, 'published', NOW(), NOW()),

('Player Profile: Harry Kane', 'player-profile-harry-kane',
'<h2>Player Profile: Harry Kane</h2><p>One of the most complete centre-forwards of his era, Harry Kane combines prolific goalscoring with the vision and range of passing more often associated with a playmaker.</p><h3>Playing style</h3><p>Kane is far more than a poacher. He drops deep to link play, dictates attacking moves and delivers assists as readily as goals, while his finishing from inside and outside the box is relentlessly reliable.</p><h3>Why he matters</h3><p>The England captain is his country''s record goalscorer and a model of consistency at the highest level. His professionalism and leadership make him a reference point for aspiring forwards.</p><h3>Legacy</h3><p>Already one of the most decorated marksmen of his generation by sheer output, Kane''s complete game ensures his influence extends well beyond the goals he scores.</p>',
'England captain Harry Kane is a complete modern forward — a prolific finisher who also creates, links play and dictates attacks like a playmaker.',
NULL, 4, NULL, 'published', NOW(), NOW());
