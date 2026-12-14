import jwt from 'jsonwebtoken';

export const generateTokens = (userId, tokenVersion = 0) => {
  // Short-lived access token: 15 minutes by default (SEC-V2-10)
  const accessToken = jwt.sign(
    { id: userId, tokenVersion },
    process.env.JWT_SECRET || 'secret-access',
    { expiresIn: process.env.JWT_EXPIRE || '15m' }
  );

  // Refresh token with rotation: 7 days
  const refreshToken = jwt.sign(
    { id: userId, tokenVersion },
    process.env.JWT_REFRESH_SECRET || 'secret-refresh',
    { expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d' }
  );

  return { accessToken, refreshToken };
};

export const verifyToken = (token, isRefresh = false) => {
  try {
    const secret = isRefresh
      ? process.env.JWT_REFRESH_SECRET || 'secret-refresh'
      : process.env.JWT_SECRET || 'secret-access';
    return jwt.verify(token, secret);
  } catch (error) {
    console.error('verifyToken Error:', error.message);
    return null;
  }
};
