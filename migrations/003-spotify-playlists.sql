-- Run once against the project database in one session.
SET @previous_sql_mode = @@SESSION.sql_mode;
SET @previous_foreign_key_checks = @@SESSION.foreign_key_checks;
SET SESSION sql_mode = IF(FIND_IN_SET('NO_AUTO_VALUE_ON_ZERO', @previous_sql_mode),
  @previous_sql_mode, CONCAT_WS(',', NULLIF(@previous_sql_mode, ''), 'NO_AUTO_VALUE_ON_ZERO'));
SET SESSION foreign_key_checks = 0;

ALTER TABLE artist
  MODIFY artist_id INT NOT NULL AUTO_INCREMENT,
  MODIFY artist_name VARCHAR(255) NOT NULL;
ALTER TABLE album
  MODIFY album_id INT NOT NULL AUTO_INCREMENT,
  MODIFY album_name VARCHAR(255),
  ADD spotify_album_id VARCHAR(22) COLLATE utf8mb4_bin UNIQUE,
  DROP CONSTRAINT song_count_constraint,
  ADD CONSTRAINT song_count_constraint CHECK (song_count >= 1);
ALTER TABLE song
  MODIFY song_id INT NOT NULL AUTO_INCREMENT,
  MODIFY song_name VARCHAR(255),
  ADD spotify_track_id VARCHAR(22) COLLATE utf8mb4_bin UNIQUE;
ALTER TABLE playlist
  MODIFY playlist_id INT NOT NULL AUTO_INCREMENT,
  MODIFY playlist_name VARCHAR(255),
  ADD spotify_playlist_id VARCHAR(22) COLLATE utf8mb4_bin,
  ADD imported_by INT,
  ADD CONSTRAINT playlist_importer FOREIGN KEY (imported_by) REFERENCES user(uid),
  ADD CONSTRAINT unique_playlist_import UNIQUE (imported_by, spotify_playlist_id);

SET SESSION foreign_key_checks = @previous_foreign_key_checks;
SET SESSION sql_mode = @previous_sql_mode;
