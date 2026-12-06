-- Run once on databases created before seats had a player name.
ALTER TABLE game_session_seats
  ADD COLUMN IF NOT EXISTS player_name VARCHAR(20) NOT NULL DEFAULT '' AFTER is_ready;
