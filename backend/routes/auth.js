const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { randomBytes } = require('crypto');

const router = express.Router();
const users = new Map();

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'fallback_secret', {
    expiresIn: '30d',
  });
};

const getPublicUser = (user) => {
  const publicUser = { ...user };
  delete publicUser.password;
  return publicUser;
};

// @desc    Register a new user
// @route   POST /api/register
// @access  Public
router.post('/register', async (req, res) => {
  const { phoneNumber, name, location, preferredLanguage, password } = req.body || {};

  try {
    if (typeof phoneNumber !== 'string' || !/^\d{10}$/.test(phoneNumber)
      || typeof name !== 'string' || !name
      || typeof location !== 'string' || !location
      || typeof password !== 'string' || password.length < 6
      || (preferredLanguage !== undefined
        && (typeof preferredLanguage !== 'string' || !preferredLanguage))) {
      return res.status(400).json({ message: 'Invalid user data' });
    }

    if (users.has(phoneNumber)) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const now = new Date().toISOString();
    const hashedPassword = await bcrypt.hash(password, 10);
    if (users.has(phoneNumber)) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = {
      _id: randomBytes(12).toString('hex'),
      phoneNumber,
      name,
      location,
      preferredLanguage: preferredLanguage || 'hi',
      password: hashedPassword,
      createdAt: now,
      updatedAt: now,
    };
    users.set(phoneNumber, user);

    res.status(201).json({
      ...getPublicUser(user),
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Auth user & get token
// @route   POST /api/login
// @access  Public
router.post('/login', async (req, res) => {
  const { phoneNumber, password } = req.body || {};

  try {
    const user = users.get(phoneNumber);

    if (user && typeof password === 'string' && await bcrypt.compare(password, user.password)) {
      res.json({
        _id: user._id,
        phoneNumber: user.phoneNumber,
        name: user.name,
        location: user.location,
        preferredLanguage: user.preferredLanguage,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: 'Invalid phone number or password' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get all users (for demo/testing)
// @route   GET /api/users
// @access  Public
router.get('/users', async (req, res) => {
  try {
    res.json(Array.from(users.values(), getPublicUser));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get user profile
// @route   GET /api/users/:phone
// @access  Public
router.get('/users/:phone', async (req, res) => {
  try {
    const user = users.get(req.params.phone);
    if (user) {
      res.json(getPublicUser(user));
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
