import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { AppError } from '../middleware/errorHandler.js';
import { logger } from '../utils/logger.js';

/**
 * Register new user
 */
export const register = async (req, res, next) => {
  try {
    const { email, password, name } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new AppError('User already exists with this email', 409);
    }

    // Create user
    const user = new User({
      email,
      password,
      name,
      role: 'analyst', // Default role
    });

    await user.save();

    logger.info(`New user registered: ${email}`);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Login user
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find user with password field
    const user = await User.findOne({ email }).select('+password');
    
    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    // Check if user is active
    if (!user.isActive) {
      throw new AppError('Account is disabled', 403);
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      throw new AppError('Invalid email or password', 401);
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user._id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET || 'voxguard-secret-key',
      { expiresIn: '7d' }
    );

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    logger.info(`User logged in: ${email}`);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: {
          email: user.email,
          name: user.name,
          role: user.role,
        },
      },
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Demo login (for evaluation purposes)
 */
export const demoLogin = async (req, res, next) => {
  try {
    // Create or find demo user
    let demoUser = await User.findOne({ email: 'demo@voxguard.ai' });
    
    if (!demoUser) {
      demoUser = new User({
        email: 'demo@voxguard.ai',
        password: 'demo123',
        name: 'Demo User',
        role: 'admin',
      });
      await demoUser.save();
    }

    // Generate token
    const token = jwt.sign(
      { 
        userId: demoUser._id,
        email: demoUser.email,
        role: demoUser.role,
      },
      process.env.JWT_SECRET || 'voxguard-secret-key',
      { expiresIn: '7d' }
    );

    logger.info('Demo user logged in');

    res.json({
      success: true,
      message: 'Demo login successful',
      data: {
        token,
        user: {
          email: demoUser.email,
          name: demoUser.name,
          role: demoUser.role,
        },
      },
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get current user
 */
export const getCurrentUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    
    if (!user) {
      throw new AppError('User not found', 404);
    }

    res.json({
      success: true,
      data: {
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });

  } catch (error) {
    next(error);
  }
};
