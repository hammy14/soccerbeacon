-- Migration 997: convert the players table to utf8mb4.
-- players.name was latin1_swedish_ci, which threw "Illegal mix of collations"
-- when the squad sync compared names against utf8mb4 input, skipping ~96 players
-- with accented names (Modric, Calhanoglu, Szczesny, ...). The stored data is
-- genuine latin1, so CONVERT TO is lossless here.
ALTER TABLE players CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
