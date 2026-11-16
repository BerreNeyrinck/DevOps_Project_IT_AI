const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors({ origin: 'http://localhost:4200' }));

// DOCKER LOCAL != normale localhost dus doe die process.env dinges (mongo_url is in de env file)
mongoose.connect(process.env.MONGO_URL || 'mongodb://localhost:27017/pokemon');

// strict:false = accept whatever fields are in the documents (type, evolutions, ...)
// Third argument = the exact collection name in your database
const Pokemon = mongoose.model('Pokemon', new mongoose.Schema({}, { strict: false }), 'pokemon');

app.get('/api/pokemon', async (req, res) => {
  const doc = await Pokemon.findOne().select('-_id').lean();
  res.json(doc.pokemon);
});

app.get('/api/pokemon/:id', async (req, res) => {
  const doc = await Pokemon.findOne().select('-_id').lean();
  const pokemon = doc.pokemon.find(p => p.id === Number(req.params.id));
  if (!pokemon) return res.status(404).json({ message: 'Pokemon not found' });
  res.json(pokemon);
});

app.listen(3000, () => console.log('API running on http://localhost:3000'));    