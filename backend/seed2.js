require('dotenv').config();
const db = require('./models');
const User = db.users;

async function seedUsers() {
  try {
    await User.bulkCreate([
      { name: 'Vidhi Rathi', email: 'vidhi@example.com', contact: '1234567890' }
    ]);
    console.log('Users seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding users:', error);
    process.exit(1);
  }
}

seedUsers();