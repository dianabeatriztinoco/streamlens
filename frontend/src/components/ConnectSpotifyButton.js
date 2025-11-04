import React from 'react';

export default function ConnectSpotifyButton() {
    const backendUrl = process.env.REACT_APP_BACKEND_URL;
    console.log(backendUrl)
    return (
        <a
            href={`${backendUrl}/auth/spotify`}
            style={{
                display: 'inline-block',
                padding: '15px 30px',
                backgroundColor: '#1DB954',
                color: 'white',
                borderRadius: '25px',
                textDecoration: 'none',
                fontWeight: 'bold'
            }}
        >
            Connect Spotify
        </a>
    );
}
