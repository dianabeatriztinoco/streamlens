import React, { useEffect, useState } from 'react';
import ConnectSpotifyButton from './components/ConnectSpotifyButton';

function App() {
    const [spotifyUserId, setSpotifyUserId] = useState(null);
    const [displayName, setDisplayName] = useState('');
    const [streamsData, setStreamsData] = useState(null);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const userId = params.get('spotifyUserId');
        const name = params.get('displayName');
        if (userId) {
            setSpotifyUserId(userId);
            setDisplayName(name);

            // Fetch streams using environment variable for backend URL
            fetch(`${process.env.REACT_APP_BACKEND_URL}/artist/TEST_ARTIST_ID/streams?spotifyUserId=${userId}`)
                .then(res => res.json())
                .then(data => setStreamsData(data))
                .catch(err => console.error('Error fetching streams:', err));
        }
    }, []);

    return (
        <div style={{ textAlign: 'center', marginTop: '100px' }}>
            <h1>Spotify Analytics Prototype</h1>
            {!spotifyUserId ? (
                <>
                    <p>Click below to connect your Spotify account:</p>
                    <ConnectSpotifyButton connectUrl={`${process.env.REACT_APP_BACKEND_URL}/auth/spotify`} />
                </>
            ) : (
                <>
                    <h2>Welcome, {displayName}!</h2>
                    <h3>Streams Data:</h3>
                    <pre>{JSON.stringify(streamsData, null, 2)}</pre>
                </>
            )}
        </div>
    );
}

export default App;
