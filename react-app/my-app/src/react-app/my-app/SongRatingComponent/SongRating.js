import React from 'react';
import './SongRating.css';

function SongRating({title, artist, album, rating}) {
    return (
        <div className = "song-rating">
            <div className = "song-rating-header">

                <div className = "song-info">
                    <h3>{title}</h3>
                    <p>{artist}</p>
                    <p className = "song-album">{album}</p>
                </div>

                <div className = "songs-rating">
                    <span>{rating}</span>
                    <p>/ 10</p>
                </div>
            </div>
        </div>
    );
}

export default SongRating;