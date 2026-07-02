import { Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';

const JWT_SECRET = process.env.JWT_SECRET || 'aetherhome-super-secret-key-12345';
const JWT_EXPIRY = '24h';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(2),
  role: z.enum(['ADMIN', 'MEMBER', 'GUEST']),
  guestHours: z.number().optional(), // standard guest access duration
});

export const login = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // Check guest expiration
    if (user.role === 'GUEST' && user.guestExpiresAt) {
      if (new Date() > new Date(user.guestExpiresAt)) {
        return res.status(403).json({ error: 'This guest account has expired.' });
      }
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role, email: user.email },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRY }
    );

    // Write audit log
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: `Logged in to AetherHome`,
      },
    });

    return res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        guestExpiresAt: user.guestExpiresAt,
      },
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const register = async (req: AuthenticatedRequest, res: Response) => {
  try {
    // Only ADMIN or first-time registration
    const userCount = await prisma.user.count();
    if (userCount > 0 && (!req.user || req.user.role !== 'ADMIN')) {
      return res.status(403).json({ error: 'Only admins can create users.' });
    }

    const { email, password, name, role, guestHours } = registerSchema.parse(req.body);

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already in use.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    let guestExpiresAt: Date | null = null;
    if (role === 'GUEST' && guestHours) {
      guestExpiresAt = new Date(Date.now() + guestHours * 60 * 60 * 1000);
    }

    const newUser = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name,
        role,
        guestExpiresAt,
      },
    });

    if (req.user) {
      await prisma.auditLog.create({
        data: {
          userId: req.user.id,
          action: `Created new user ${name} (${role})`,
        },
      });
    }

    return res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
        role: newUser.role,
        guestExpiresAt: newUser.guestExpiresAt,
      },
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    return res.status(500).json({ error: 'Internal server error', details: error.message });
  }
};

export const getMe = async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  return res.json({ user: req.user });
};

export const createGuestInvite = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const inviteSchema = z.object({
      name: z.string().min(2),
      hours: z.number().min(1).max(168), // Max 1 week
    });

    const { name, hours } = inviteSchema.parse(req.body);

    const email = `guest_${Date.now()}@smarthome.io`;
    const temporaryPassword = Math.random().toString(36).substring(2, 10);
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(temporaryPassword, salt);
    
    const guestExpiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);

    const guestUser = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash,
        role: 'GUEST',
        guestExpiresAt,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: `Generated Guest Invitation for ${name} valid for ${hours} hours`,
      },
    });

    return res.status(201).json({
      email,
      password: temporaryPassword,
      expiresAt: guestExpiresAt,
      url: `/guest-portal?email=${encodeURIComponent(email)}&password=${encodeURIComponent(temporaryPassword)}`,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
};
