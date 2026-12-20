-- Migration 998: user favorites / follow (teams & leagues).
-- Backs the #2215 "follow" feature. Rows are keyed by the Auth-DB user id
-- (tex7275_Auth.users.id, carried in the JWT) — the users table lives in a
-- different database, so there is no cross-DB foreign key; the app enforces
-- ownership via the authenticated user id. entity_type is kept VARCHAR (not an
-- ENUM) so new followable types can be added without a schema change.
-- Idempotent (CREATE TABLE IF NOT EXISTS).
CREATE TABLE IF NOT EXISTS user_favorites (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  entity_type VARCHAR(20) NOT NULL,   -- 'team' | 'league'
  entity_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_entity (user_id, entity_type, entity_id),
  KEY idx_user (user_id),
  KEY idx_entity (entity_type, entity_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
