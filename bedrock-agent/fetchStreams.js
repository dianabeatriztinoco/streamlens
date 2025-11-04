const axios = require('axios');

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL; // or process.env.BACKEND_URL if in Node

async function fetchArtistStreams(artistId, spotifyUserId) {
    const resp = await axios.get(`${BACKEND_URL}/artist/${artistId}/streams`, {
        params: { spotifyUserId }
    });
    console.log('Bedrock agent received:', resp.data);
    return resp.data;
}

// Example usage
fetchArtistStreams('TEST_ARTIST_ID', 'AUTHORIZED_USER_ID');
