import React from 'react';
import './GenericButton.css';

function GenericButton({children, onClick}) {
    return (
        <button 
            className = "generic-button"
            onClick = {onClick}
            type = "button">
            {children}
        </button>
    );
}

export default GenericButton;
