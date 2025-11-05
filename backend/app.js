const express = require('express');
const axios = require('axios');
const qs = require('qs');
const cookieParser = require('cookie-parser');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cookieParser());
app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));

const PORT = process.env.PORT || 3001;
const CLIENT_ID = process.env.CLIENT_ID;
const CLIENT_SECRET = process.env.CLIENT_SECRET;
const REDIRECT_URI = process.env.REDIRECT_URI;
console.log('REDIRECT_URI:', REDIRECT_URI);
console.log('CLIENT_ID:', CLIENT_ID);

let tokenStore = {}; // store tokens per Spotify userId

function base64Credentials() {
    return Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64');
}

// Step 1: redirect user to Spotify auth
app.get('/auth/spotify', (req, res) => {
    const scopes = ['user-read-private', 'user-read-email'].join(' ');
    const state = Math.random().toString(36).slice(2);
    res.cookie('spotify_auth_state', state, { httpOnly: true, sameSite: 'lax' });

    const params = qs.stringify({
        response_type: 'code',
        client_id: CLIENT_ID,
        scope: scopes,
        redirect_uri: REDIRECT_URI,
        state
    });

    res.redirect(`https://accounts.spotify.com/authorize?${params}`);
});

// Step 2: Spotify redirects back here
app.get('/auth/spotify/callback', async (req, res) => {
    console.log('Callback hit', req.query);
    try {
        const { code, state } = req.query;
        const storedState = req.cookies['spotify_auth_state'];
        if (!state || state !== storedState) return res.status(400).send('State mismatch');

        const tokenResp = await axios.post(
            'https://accounts.spotify.com/api/token',
            qs.stringify({
                grant_type: 'authorization_code',
                code,
                redirect_uri: REDIRECT_URI
            }),
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    Authorization: 'Basic ' + base64Credentials()
                }
            }
        );

        const { access_token, refresh_token, expires_in } = tokenResp.data;

        const profileResp = await axios.get('https://api.spotify.com/v1/me', {
            headers: { Authorization: `Bearer ${access_token}` }
        });

        const spotifyUserId = profileResp.data.id;

        tokenStore[spotifyUserId] = {
            accessToken: access_token,
            refreshToken: refresh_token,
            expiresAt: Date.now() + expires_in * 1000
        };
        console.log("token stored in token", tokenStore)
        // redirect frontend with user id
        res.redirect(
            `http://localhost:3000/?spotifyUserId=${spotifyUserId}&displayName=${encodeURIComponent(
                profileResp.data.display_name
            )}`
        );
    } catch (err) {
        console.error(err.response?.data || err.message || err);
        res.status(500).send('Authorization failed');
    }
});

// Helper to get a valid access token
async function getValidAccessToken(spotifyUserId) {
    const tokenData = tokenStore[spotifyUserId];
    if (!tokenData) throw new Error('Artist not authorized');

    const now = Date.now();
    if (now < tokenData.expiresAt) return tokenData.accessToken;

    // refresh access token
    const resp = await axios.post(
        'https://accounts.spotify.com/api/token',
        qs.stringify({
            grant_type: 'refresh_token',
            refresh_token: tokenData.refreshToken
        }),
        {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Authorization: 'Basic ' + base64Credentials()
            }
        }
    );

    tokenData.accessToken = resp.data.access_token;
    tokenData.expiresAt = now + resp.data.expires_in * 1000;
    return tokenData.accessToken;
}

// Endpoint to get real streams (simulated for prototype)
app.get('/artist/:artistId/streams', async (req, res) => {
    try {
        const spotifyUserId = req.query.spotifyUserId;
        if (!spotifyUserId) return res.status(400).json({ error: 'spotifyUserId required' });

        const token = await getValidAccessToken(spotifyUserId);
        console.log(token)

        // Simulated private API response
        const totalStreams = Math.floor(Math.random() * 1000000);

        res.json({
            artistId: req.params.artistId,
            totalStreams,
            spotifyUserId
        });
    } catch (err) {
        console.error(err.response?.data || err);
        res.status(500).json({ error: 'Failed to fetch artist analytics' });
    }
});

app.listen(PORT, () => console.log(`Backend listening on ${PORT}`));
