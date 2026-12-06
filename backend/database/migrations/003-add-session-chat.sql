-- Run once on databases created before the session chat existed.
CREATE TABLE IF NOT EXISTS game_session_chat_messages (
  message_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  session_code CHAR(6) NOT NULL,
  player_id TINYINT UNSIGNED NOT NULL,
  player_name VARCHAR(20) NOT NULL DEFAULT '',
  message_text VARCHAR(100) NOT NULL,
  sent_at_ms BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (message_id),
  KEY idx_game_session_chat_messages_session (session_code, message_id),
  CONSTRAINT fk_game_session_chat_messages_session FOREIGN KEY (session_code)
    REFERENCES game_sessions (session_code) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
