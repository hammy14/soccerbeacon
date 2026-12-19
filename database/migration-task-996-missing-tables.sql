-- Migration 996: create tables referenced by the code but missing from the schema.
-- Columns/types derived from the actual INSERT/UPDATE/SELECT statements in
-- controllers, routes, and services. Without these, the corresponding endpoints
-- fail with ER_NO_SUCH_TABLE. Idempotent (CREATE TABLE IF NOT EXISTS).

-- Match events (matchEventsController: createMatchEvent)
CREATE TABLE IF NOT EXISTS match_events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  match_id INT NOT NULL,
  team_id INT NULL,
  player_id INT NULL,
  event_type VARCHAR(50) NOT NULL,
  minute INT NULL,
  extra_minute INT NULL,
  related_player_id INT NULL,
  description TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_match (match_id),
  CONSTRAINT fk_me_match FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE
);

-- Match statistics (matchEventsController: upsertMatchStatistics — upsert on match_id)
CREATE TABLE IF NOT EXISTS match_statistics (
  id INT AUTO_INCREMENT PRIMARY KEY,
  match_id INT NOT NULL UNIQUE,
  home_possession INT DEFAULT 50, away_possession INT DEFAULT 50,
  home_shots INT DEFAULT 0, away_shots INT DEFAULT 0,
  home_shots_on_target INT DEFAULT 0, away_shots_on_target INT DEFAULT 0,
  home_corners INT DEFAULT 0, away_corners INT DEFAULT 0,
  home_fouls INT DEFAULT 0, away_fouls INT DEFAULT 0,
  home_offsides INT DEFAULT 0, away_offsides INT DEFAULT 0,
  home_yellow_cards INT DEFAULT 0, away_yellow_cards INT DEFAULT 0,
  home_red_cards INT DEFAULT 0, away_red_cards INT DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ms_match FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE
);

-- Article comments (comments route/controller)
CREATE TABLE IF NOT EXISTS comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  article_id INT NOT NULL,
  user_id INT NULL,
  user_name VARCHAR(100) NULL,
  user_email VARCHAR(255) NULL,
  content TEXT NOT NULL,
  parent_id INT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_article (article_id),
  INDEX idx_parent (parent_id),
  CONSTRAINT fk_c_article FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE
);

-- Newsletter templates + send log (services/routes newsletter)
CREATE TABLE IF NOT EXISTS newsletter_templates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  subject VARCHAR(255) NOT NULL,
  html_content LONGTEXT NULL,
  text_content LONGTEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS newsletter_sends (
  id INT AUTO_INCREMENT PRIMARY KEY,
  subject VARCHAR(255) NOT NULL,
  recipient_count INT DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'sent',
  sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Affiliate links + click tracking (services/routes affiliates)
CREATE TABLE IF NOT EXISTS affiliate_links (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100) NULL,
  url VARCHAR(500) NOT NULL,
  commission_rate DECIMAL(5,2) NULL,
  description TEXT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS affiliate_clicks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  affiliate_id INT NOT NULL,
  user_id INT NULL,
  source VARCHAR(255) NULL,
  clicked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_affiliate (affiliate_id),
  CONSTRAINT fk_ac_affiliate FOREIGN KEY (affiliate_id) REFERENCES affiliate_links(id) ON DELETE CASCADE
);

-- Analytics (services/routes analytics)
CREATE TABLE IF NOT EXISTS analytics_events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_name VARCHAR(255) NOT NULL,
  event_category VARCHAR(100) NULL,
  event_value VARCHAR(255) NULL,
  page_path VARCHAR(500) NULL,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_event_name (event_name),
  INDEX idx_ts (timestamp)
);

CREATE TABLE IF NOT EXISTS analytics_pageviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  page_path VARCHAR(500) NOT NULL,
  referrer VARCHAR(500) NULL,
  user_agent VARCHAR(500) NULL,
  ip_address VARCHAR(45) NULL,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_path (page_path(191)),
  INDEX idx_ts (timestamp)
);
