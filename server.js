require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/biotech-lab';

mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

const db = mongoose.connection;
db.on('error', console.error.bind(console, 'MongoDB connection error:'));
db.once('open', () => {
  console.log('Connected to MongoDB');
});

const Sample = require('./models/Sample');
const User = require('./models/User');
const { authenticateToken, generateToken } = require('./middleware/auth');

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.post('/api/register', async (req, res) => {
  try {
    const user = new User(req.body);
    await user.save();
    const token = generateToken(user);
    res.status(201).json({ message: 'User created successfully', token, user: { username: user.username, role: user.role } });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username });
    
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    const token = generateToken(user);
    res.json({ message: 'Login successful', token, user: { username: user.username, role: user.role } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/samples', authenticateToken, async (req, res) => {
  try {
    const samples = await Sample.find();
    res.json(samples);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/samples', authenticateToken, async (req, res) => {
  try {
    const sampleData = {
      ...req.body,
      createdBy: req.user.username,
      custodyChain: [{
        handler: req.user.username,
        action: 'created',
        timestamp: new Date(),
        notes: 'Sample initially created and stored'
      }]
    };
    
    const sample = new Sample(sampleData);
    const newSample = await sample.save();
    res.status(201).json(newSample);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.get('/api/samples/search', authenticateToken, async (req, res) => {
  try {
    const { patient, experiment, type } = req.query;
    let query = {};
    
    if (patient) query.patientId = new RegExp(patient, 'i');
    if (experiment) query.experimentId = new RegExp(experiment, 'i');
    if (type) query.sampleType = new RegExp(type, 'i');
    
    const samples = await Sample.find(query);
    res.json(samples);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.put('/api/samples/:id/custody', authenticateToken, async (req, res) => {
  try {
    const { action, notes } = req.body;
    const sample = await Sample.findById(req.params.id);
    
    if (!sample) {
      return res.status(404).json({ message: 'Sample not found' });
    }
    
    sample.custodyChain.push({
      handler: req.user.username,
      action: action,
      timestamp: new Date(),
      notes: notes
    });
    
    await sample.save();
    res.json(sample);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});