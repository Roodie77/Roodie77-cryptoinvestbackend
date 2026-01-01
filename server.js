const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static files (HTML, CSS, JS)
app.use(express.static(path.join(__dirname, '..')));

// Store registrations
const registrationsFile = path.join(__dirname, 'registrations.json');

// Store user portfolios
const portfoliosFile = path.join(__dirname, 'portfolios.json');

// Ensure portfolios file exists
if (!fs.existsSync(portfoliosFile)) {
    fs.writeFileSync(portfoliosFile, JSON.stringify({}));
}

// Ensure file exists
if (!fs.existsSync(registrationsFile)) {
    fs.writeFileSync(registrationsFile, JSON.stringify([]));
}

// API endpoint for registration

// Registration with password
app.post('/api/register', (req, res) => {
    try {
        const { name, email, phone, country, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ success: false, message: 'Name, email, and password required.' });
        }
        let registrations = [];
        try {
            registrations = JSON.parse(fs.readFileSync(registrationsFile));
        } catch (e) {}
        if (registrations.find(u => u.email === email)) {
            return res.status(400).json({ success: false, message: 'Email already registered.' });
        }
        const newRegistration = {
            id: Date.now(),
            name,
            email,
            phone,
            country,
            password, // NOTE: In production, hash passwords!
            date: new Date().toISOString()
        };
        registrations.push(newRegistration);
        fs.writeFileSync(registrationsFile, JSON.stringify(registrations, null, 2));
        // Create empty portfolio for new user
        let portfolios = {};
        try {
            portfolios = JSON.parse(fs.readFileSync(portfoliosFile));
        } catch (e) {}
        portfolios[email] = { total: 0, assets: [] };
        fs.writeFileSync(portfoliosFile, JSON.stringify(portfolios, null, 2));
        res.json({ success: true, message: 'Registration successful!' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error.' });
    }
});

// Login endpoint
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    let registrations = JSON.parse(fs.readFileSync(registrationsFile));
    const user = registrations.find(u => u.email === email && u.password === password);
    if (!user) {
        return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }
    res.json({ success: true, message: 'Login successful!', user: { name: user.name, email: user.email } });
});

// Get portfolio for a user
app.get('/api/portfolio/:email', (req, res) => {
    const { email } = req.params;
    let portfolios = JSON.parse(fs.readFileSync(portfoliosFile));
    const portfolio = portfolios[email];
    if (!portfolio) {
        return res.status(404).json({ success: false, message: 'Portfolio not found.' });
    }
    res.json({ success: true, portfolio });
});

// Admin: update portfolio for a user
app.post('/api/portfolio/:email', (req, res) => {
    const { email } = req.params;
    const { total, assets } = req.body;
    let portfolios = JSON.parse(fs.readFileSync(portfoliosFile));
    portfolios[email] = { total, assets };
    fs.writeFileSync(portfoliosFile, JSON.stringify(portfolios, null, 2));
    res.json({ success: true, message: 'Portfolio updated.' });
});

// Get all registrations (for admin)
app.get('/api/registrations', (req, res) => {
    const registrations = JSON.parse(fs.readFileSync(registrationsFile));
    res.json(registrations);
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});