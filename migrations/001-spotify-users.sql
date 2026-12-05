-- Run against the existing project database as a single session.
-- Keep seed user 0 at its existing ID when enabling AUTO_INCREMENT.
SET @previous_sql_mode = @@SESSION.sql_mode;
SET @previous_foreign_key_checks = @@SESSION.foreign_key_checks;
SET SESSION sql_mode = IF(FIND_IN_SET('NO_AUTO_VALUE_ON_ZERO', @previous_sql_mode),
  @previous_sql_mode, CONCAT_WS(',', NULLIF(@previous_sql_mode, ''), 'NO_AUTO_VALUE_ON_ZERO'));
-- The referenced uid keeps its INT type and values.
SET SESSION foreign_key_checks = 0;

ALTER TABLE user
  MODIFY uid INT NOT NULL AUTO_INCREMENT,
  ADD spotify_account_id VARCHAR(255) COLLATE utf8mb4_bin,
  ADD CONSTRAINT unique_spotify_account_id UNIQUE (spotify_account_id);

SET SESSION foreign_key_checks = @previous_foreign_key_checks;
SET SESSION sql_mode = @previous_sql_mode;
