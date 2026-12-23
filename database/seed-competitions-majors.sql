-- Task #2441: add missing major competitions. Idempotent (insert only if the
-- name isn't already present; competitions has no unique key on name).
INSERT INTO competitions (name, competition_type, confederation, frequency, founded_year, description)
SELECT * FROM (SELECT 'UEFA European Championship' AS a,'international' AS b,'UEFA' AS c,'Every 4 years' AS d,1960 AS e,'The primary association football tournament contested by UEFA national teams.' AS f) t
WHERE NOT EXISTS (SELECT 1 FROM competitions WHERE name='UEFA European Championship');

INSERT INTO competitions (name, competition_type, confederation, frequency, founded_year, description)
SELECT * FROM (SELECT 'UEFA Nations League','international','UEFA','Every 2 years',2018,'A biennial international football competition contested by the senior mens national teams of UEFA.') t
WHERE NOT EXISTS (SELECT 1 FROM competitions WHERE name='UEFA Nations League');

INSERT INTO competitions (name, competition_type, confederation, frequency, founded_year, description)
SELECT * FROM (SELECT 'UEFA Europa Conference League','continental','UEFA','Annual',2021,'UEFAs third-tier club competition for European football.') t
WHERE NOT EXISTS (SELECT 1 FROM competitions WHERE name='UEFA Europa Conference League');

INSERT INTO competitions (name, competition_type, confederation, frequency, founded_year, description)
SELECT * FROM (SELECT 'FIFA Club World Cup','international',NULL,'Varies',2000,'An international club football competition contested by the champion clubs from each confederation.') t
WHERE NOT EXISTS (SELECT 1 FROM competitions WHERE name='FIFA Club World Cup');
