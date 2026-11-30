import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { User } from '../models/user.model.js';

export const exchangeCode = async (req, res) => {
  try {
    const { code, redirect_uri } = req.body;
    if (!code || !redirect_uri) {
      return res.status(400).json({
        success: false,
        message: 'Missing code or redirect_uri',
      });
    }

    const hubUrl = process.env.HUB_URL || 'http://localhost:5174';
    const clientId = process.env.HUB_CLIENT_ID || 'learn';
    const clientSecret = process.env.HUB_CLIENT_SECRET;

    if (!clientSecret) {
      return res.status(500).json({
        success: false,
        message: 'Server configuration error: HUB_CLIENT_SECRET is missing',
      });
    }

    // Call Hub /api/token (do NOT log code, secret, or response body)
    const hubRes = await fetch(`${hubUrl}/api/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri,
      }),
    });

    const hubData = await hubRes.json();
    if (!hubRes.ok) {
      return res.status(hubRes.status).json({
        success: false,
        message: hubData.error || 'Authentication code exchange failed',
      });
    }

    // Rule 3: If email_verified is not true, refuse (no create, no link)
    if (!hubData.email_verified) {
      return res.status(403).json({
        success: false,
        message: 'Email is not verified. Please verify your email with Career Hub first.',
      });
    }

    // Role mapping: instructor -> instructor, student|recruiter -> student
    const mappedRole = hubData.role === 'instructor' ? 'instructor' : 'student';

    // Link existing user by verified email, or create
    let user = await User.findOne({ email: hubData.email });
    if (user) {
      user.role = mappedRole;
      if (!user.name && hubData.name) user.name = hubData.name;
      await user.save();
    } else {
      const randomPassword = crypto.randomBytes(32).toString('hex');
      const hashedPassword = await bcrypt.hash(randomPassword, 10);
      user = await User.create({
        name: hubData.name || hubData.email.split('@')[0],
        email: hubData.email,
        password: hashedPassword,
        role: mappedRole,
      });
    }

    // Generate JWT and issue first-party/cross-origin cookie
    const token = jwt.sign({ userId: user._id }, process.env.SECRET_KEY, {
      expiresIn: '1d',
    });

    const isProduction = process.env.NODE_ENV === 'production';
    return res
      .cookie('token', token, {
        httpOnly: true,
        secure: isProduction,
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000,
      })
      .status(200)
      .json({
        success: true,
        message: `Welcome back, ${user.name}`,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          photoUrl: user.photoUrl,
        },
      });
  } catch (error) {
    console.error('[Auth Exchange Error]', error?.name || 'Error', error?.message || '');
    return res.status(500).json({
      success: false,
      message: 'Failed to complete authentication exchange',
    });
  }
};

export const logout = async (req, res) => {
  try {
    const isProduction = process.env.NODE_ENV === 'production';
    res.cookie('token', '', {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'lax' : 'none',
      maxAge: 0,
    });

    const nextUrl = req.query.next;
    if (nextUrl) {
      // Basic validation for redirect URL
      try {
        const parsed = new URL(nextUrl, 'http://localhost');
        if (
          parsed.origin === 'http://localhost:5174' ||
          parsed.origin === 'http://localhost:5175' ||
          parsed.origin === 'http://localhost:3000' ||
          !nextUrl.startsWith('http')
        ) {
          return res.redirect(nextUrl);
        }
      } catch {
        // invalid URL fallback
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Logout failed',
    });
  }
};
