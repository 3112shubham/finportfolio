require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./models');
const swaggerSetup = require('./swagger');

const app = express();

// Middleware
app.use(cors({
  origin: '*', // Allow all origins for development
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Swagger documentation
swaggerSetup(app);

// Import routes
require('./routes/user.routes')(app);
require('./routes/asset.routes')(app);
require('./routes/transaction.routes')(app);

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({ message: "Portfolio Management API is working!" });
});

// Set port, listen for requests
const PORT = process.env.PORT || 8080;

// Database sync and server start
db.sequelize.sync({ force: false }).then(() => {
  console.log('Database synced');
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}.`);
  });
}).catch(err => {
  console.error('Failed to sync database:', err);
});