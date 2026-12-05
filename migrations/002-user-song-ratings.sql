-- Run once against the project database in one session.
-- Preserve seed rating ID 0 when enabling AUTO_INCREMENT.
SET @previous_sql_mode = @@SESSION.sql_mode;
SET SESSION sql_mode = IF(FIND_IN_SET('NO_AUTO_VALUE_ON_ZERO', @previous_sql_mode),
  @previous_sql_mode, CONCAT_WS(',', NULLIF(@previous_sql_mode, ''), 'NO_AUTO_VALUE_ON_ZERO'));

ALTER TABLE rating
  MODIFY rating_id INT NOT NULL AUTO_INCREMENT,
  ADD CONSTRAINT unique_user_song_rating UNIQUE (posted_user, song_id);

SET SESSION sql_mode = @previous_sql_mode;
