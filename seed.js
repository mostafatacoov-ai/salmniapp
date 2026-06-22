const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./models/User');
const Project = require('./models/Project');
const Milestone = require('./models/Milestone');
const Report = require('./models/Report');

const seedDB = async () => {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected.');

    console.log('Clearing existing data...');
    await User.deleteMany({});
    await Project.deleteMany({});
    await Milestone.deleteMany({});
    await Report.deleteMany({});
    console.log('Database cleared.');

    console.log('Inserting test users...');
    const users = [
      {
        name: 'Admin User',
        email: 'admin@salimni.com',
        role: 'ADMIN',
      },
      {
        name: 'Ahmed (Client)',
        email: 'client@salimni.com',
        role: 'CLIENT',
      },
      {
        name: 'Khaled (Advisor)',
        email: 'advisor@salimni.com',
        role: 'ADVISOR',
      },
      {
        name: 'Mahmoud (Contractor)',
        email: 'contractor@salimni.com',
        role: 'CONTRACTOR',
      }
    ];

    await User.insertMany(users);
    console.log('Test users inserted successfully!');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedDB();
