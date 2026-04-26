const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const { sendOtpEmail } = require('../services/emailService');

// ─── Helpers ─────────────────────────────────────────────────────────────────

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

const generateOtp = () =>
  String(crypto.randomInt(100000, 999999));

const hashOtp = (otp) =>
  crypto.createHash('sha256').update(otp).digest('hex');

const OTP_TTL_MS   = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 5;

// ─── Shared: attach OTP to user and send email ────────────────────────────────

const sendOtp = async (user) => {
  const otp    = generateOtp();
  user.otp = {
    code:      hashOtp(otp),
    expiresAt: new Date(Date.now() + OTP_TTL_MS),
    attempts:  0,
  };
  await user.save();
  await sendOtpEmail(user.email, otp, user.name);
};

// ─── Register (step 1) ────────────────────────────────────────────────────────

// @route  POST /api/auth/register
// @access Public
const register = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ message: errors.array()[0].msg });

    const { name, email, password } = req.body;

    // If email already exists and is verified → reject
    const existing = await User.findOne({ email });
    if (existing && existing.isVerified)
      return res.status(400).json({ message: 'Email already registered' });

    // If a previous unverified attempt exists, reuse that document
    let user = existing;
    if (user) {
      user.name     = name;
      user.password = password; // will be re-hashed by pre-save hook
    } else {
      user = new User({ name, email, password, isVerified: false });
    }

    // Send OTP (saves user with otp fields)
    try {
      await sendOtp(user);
    } catch (mailErr) {
      console.error('Email send error:', mailErr.message);
      return res.status(500).json({ message: 'Failed to send OTP email. Check server email config.' });
    }

    res.status(201).json({
      message: 'OTP sent to your email. Please verify to complete registration.',
      otpRequired: true,
      purpose: 'register',
      email: user.email,
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
};

// ─── Login (step 1) ───────────────────────────────────────────────────────────

// @route  POST /api/auth/login
// @access Public
const login = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ message: errors.array()[0].msg });

    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ message: 'Invalid email or password' });

    if (!user.isVerified)
      return res.status(403).json({ message: 'Please verify your email before logging in.' });

    try {
      await sendOtp(user);
    } catch (mailErr) {
      console.error('Email send error:', mailErr.message);
      return res.status(500).json({ message: 'Failed to send OTP email. Check server email config.' });
    }

    res.json({
      message: 'OTP sent to your email',
      otpRequired: true,
      purpose: 'login',
      email: user.email,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
};

// ─── Verify OTP (step 2 — handles both register & login) ─────────────────────

// @route  POST /api/auth/verify-otp
// @access Public
const verifyOtp = async (req, res) => {
  try {
    const { email, otp, purpose } = req.body; // purpose: 'register' | 'login'

    if (!email || !otp)
      return res.status(400).json({ message: 'Email and OTP are required' });

    const user = await User.findOne({ email });
    if (!user)
      return res.status(404).json({ message: 'User not found' });

    if (!user.otp?.code || !user.otp?.expiresAt)
      return res.status(400).json({ message: 'No OTP requested. Please try again.' });

    if (new Date() > user.otp.expiresAt) {
      user.otp = { code: null, expiresAt: null, attempts: 0 };
      await user.save();
      return res.status(400).json({ message: 'OTP has expired. Please try again.' });
    }

    if (user.otp.attempts >= MAX_ATTEMPTS) {
      user.otp = { code: null, expiresAt: null, attempts: 0 };
      await user.save();
      return res.status(429).json({ message: 'Too many incorrect attempts. Please try again.' });
    }

    if (hashOtp(otp.trim()) !== user.otp.code) {
      user.otp.attempts += 1;
      await user.save();
      const remaining = MAX_ATTEMPTS - user.otp.attempts;
      return res.status(400).json({
        message: `Incorrect OTP. ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.`,
      });
    }

    // ✅ OTP correct
    user.otp       = { code: null, expiresAt: null, attempts: 0 };
    user.isVerified = true; // mark verified for both register and login flows
    await user.save();

    const successMessage = purpose === 'register'
      ? 'Account verified successfully!'
      : 'Login successful';

    res.json({
      message: successMessage,
      token: generateToken(user._id),
      user: user.toJSON(),
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ message: 'Server error during OTP verification' });
  }
};

// ─── Resend OTP ───────────────────────────────────────────────────────────────

// @route  POST /api/auth/resend-otp
// @access Public
const resendOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email)
      return res.status(400).json({ message: 'Email is required' });

    const user = await User.findOne({ email });
    if (!user)
      return res.status(404).json({ message: 'User not found' });

    // Rate-limit: block resend if OTP was issued less than 60s ago
    if (user.otp?.expiresAt) {
      const ageMs = OTP_TTL_MS - (user.otp.expiresAt.getTime() - Date.now());
      if (ageMs < 60_000)
        return res.status(429).json({ message: 'Please wait 60 seconds before requesting a new OTP.' });
    }

    try {
      await sendOtp(user);
    } catch (mailErr) {
      console.error('Email send error:', mailErr.message);
      return res.status(500).json({ message: 'Failed to send OTP email.' });
    }

    res.json({ message: 'New OTP sent to your email' });
  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// ─── Get current user ─────────────────────────────────────────────────────────

// @route  GET /api/auth/me
// @access Private
const getMe = async (req, res) => {
  try {
    res.json({ user: req.user });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { register, login, verifyOtp, resendOtp, getMe };
