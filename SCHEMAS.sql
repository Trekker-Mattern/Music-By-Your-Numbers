CREATE DATABASE IF NOT EXISTS spotifyRating;

USE spotifyRating;

CREATE TABLE IF NOT EXISTS user (
    uid INT PRIMARY KEY,
    name VARCHAR(20),
    number_of_ratings INT,
    spotify_account VARCHAR(30)
);

CREATE TABLE IF NOT EXISTS rating (
    rating_id INT PRIMARY KEY AUTO_INCREMENT,
    val INT NOT NULL,
    rating_comment VARCHAR(100),
    posted_user INT NOT NULL,
    FOREIGN KEY (posted_user)
        REFERENCES user (uid)
    UNIQUE (posted_user, song_id)
);

CREATE TABLE IF NOT EXISTS artist (
    artist_id INT PRIMARY KEY AUTO_INCREMENT,
    artist_name VARCHAR(255) NOT NULL,
    founded_date DATE,
    founded_city VARCHAR(30)
);

CREATE TABLE IF NOT EXISTS album (
    album_id INT PRIMARY KEY AUTO_INCREMENT,
    album_name VARCHAR(255),
    ADD spotify_album_id VARCHAR(22) COLLATE utf8mb4_bin UNIQUE,
    artist_id INT NOT NULL,
    song_count INT NOT NULL,
    year_produced YEAR,
    producer VARCHAR(30),
    FOREIGN KEY (artist_id)
        REFERENCES artist (artist_id)
);

CREATE TABLE IF NOT EXISTS song (
    song_id INT PRIMARY KEY AUTO_INCREMENT,
    song_name VARCHAR(255),
    spotify_track_id VARCHAR(22) COLLATE utf8mb4_bin UNIQUE,
    album_id INT,
    artist_id INT NOT NULL,
    duration_seconds INT,
    FOREIGN KEY (album_id)
        REFERENCES album (album_id),
    FOREIGN KEY (artist_id)
        REFERENCES artist (artist_id)
);


CREATE TABLE IF NOT EXISTS playlist (
    playlist_id INT PRIMARY KEY AUTO_INCREMENT,
    playlist_name VARCHAR(255),
    spotify_playlist_id VARCHAR(22) COLLATE utf8mb4_bin,
    imported_by INT,
    FOREIGN KEY (imported_by)
        REFERENCES user (uid),
        UNIQUE (imported_by, spotify_playlist_id)
);

CREATE TABLE IF NOT EXISTS playlist_songs (
    playlist_id INT,
    song_id INT,
    FOREIGN KEY (playlist_id)
        REFERENCES playlist (playlist_id),
    FOREIGN KEY (song_id)
        REFERENCES song (song_id)
);

------------------------------------------------------------------------------
-- Adding Constraints
------------------------------------------------------------------------------
-- Song
ALTER TABLE song ADD CONSTRAINT duration_constraint CHECK (duration_seconds > 0);

-- Album
--ALTER TABLE album ADD CONSTRAINT song_count_constraint CHECK (song_count > 1);
ALTER TABLE album ADD CONSTRAINT year_produced_constraint CHECK (year_produced BETWEEN '1700' AND '2027'); -- using fixed year for Current Date Valid until class ends


-- User
ALTER TABLE user ADD CONSTRAINT number_of_ratings_constraint CHECK (number_of_ratings >= 0);

-- Artist
ALTER TABLE artist ADD CONSTRAINT artist_name_constraint UNIQUE (artist_name);

-- Rating
ALTER TABLE rating ADD song_id INT;
ALTER TABLE rating ADD FOREIGN KEY song_key(song_id) references song(song_id) ON DELETE CASCADE;
ALTER TABLE rating ADD song_name VARCHAR(50);  
ALTER TABLE rating DROP COLUMN song_name;

ALTER TABLE rating DROP FOREIGN KEY user_key;
ALTER TABLE rating ADD FOREIGN KEY user_key(posted_user) REFERENCES user(uid) ON DELETE CASCADE;


---------------------------------------------------------------------------
-- Adding Indexes
---------------------------------------------------------------------------

CREATE OR REPLACE INDEX idx_artist_name ON artist (artist_name);
CREATE OR REPLACE INDEX idx_album_name ON album (album_name);
CREATE OR REPLACE INDEX idx_song_name ON song (song_name);
CREATE OR REPLACE INDEX idx_playlist_name ON playlist (playlist_name);
CREATE OR REPLACE INDEX idx_rating_user ON rating (posted_user);
CREATE OR REPLACE INDEX idx_rating_song ON rating (song_id);
