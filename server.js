const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// In-memory store for game rooms
const rooms = {};

// Get the current state of a room
app.get('/api/room/:code', (req, res) => {
    const code = req.params.code;
    res.json(rooms[code] || null);
});

// Update or create the state of a room
app.post('/api/room/:code', (req, res) => {
    const code = req.params.code;
    rooms[code] = req.body;
    res.json({ success: true });
});

const PORT = 3000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Privilege Walk server running on port ${PORT}`);
    console.log(`To play with a friend on your Wi-Fi, find your local IP address (e.g., 192.168.x.x) and update the API_URL in your index.html!`);
});