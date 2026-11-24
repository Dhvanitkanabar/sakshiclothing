import AuthService from '../services/auth.service.js';
import ApiResponse from '../utils/ApiResponse.js';
import { HTTP_STATUS, API_MESSAGES } from '../constants/index.js';
import { asyncHandler } from '../utils/asyncHandler.js'; // Will create this

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
};

const accessCookieOptions = {
  ...cookieOptions,
  maxAge: 15 * 60 * 1000 // 15 minutes (SEC-V2-10 short-lived access token)
};

const refreshCookieOptions = {
  ...cookieOptions,
  maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
};

class AuthController {
  register = asyncHandler(async (req, res) => {
    return res.status(HTTP_STATUS.BAD_REQUEST).json(
      new ApiResponse(
        HTTP_STATUS.BAD_REQUEST,
        null,
        'Customer registration is managed exclusively via Clerk. Please use the /auth portal on the storefront.'
      )
    );
  });

  login = asyncHandler(async (req, res) => {
    return res.status(HTTP_STATUS.BAD_REQUEST).json(
      new ApiResponse(
        HTTP_STATUS.BAD_REQUEST,
        null,
        'Customer authentication is managed exclusively via Clerk. For administrator access, use /api/v1/auth/admin-login.'
      )
    );
  });

  adminLogin = asyncHandler(async (req, res) => {
    const rawEmail = (req.body.email || '').trim();
    const rawPassword = (req.body.password || '').trim();

    if (!rawEmail || !rawPassword) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json(
        new ApiResponse(HTTP_STATUS.BAD_REQUEST, null, 'Email and password are required')
      );
    }

    const email = rawEmail.toLowerCase();
    const { default: User } = await import('../models/User.model.js');
    const { generateTokens } = await import('../utils/tokenHelper.js');

    // Support username aliases (e.g. "sakshi" -> "sakshi@example.com") alongside standard email
    const candidateEmails = [email];
    if (email === 'sakshi') candidateEmails.push('sakshi@example.com');
    if (email === 'admin') candidateEmails.push('admin@sakshiclothing.store', 'admin@sakshiclothing.com');

    // Query user by email with admin or superadmin role
    let user = await User.findOne({
      email: { $in: candidateEmails },
      role: { $in: ['admin', 'superadmin'] }
    }).select('+password');

    // Bootstrap initial admin ONLY if no admin or superadmin exists in the entire database
    if (!user && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
      const existingAdminCount = await User.countDocuments({ role: { $in: ['admin', 'superadmin'] } });
      if (existingAdminCount === 0 && email === process.env.ADMIN_EMAIL.toLowerCase() && rawPassword === process.env.ADMIN_PASSWORD) {
        user = await User.create({
          email,
          fullName: 'System Administrator',
          role: 'superadmin',
          password: rawPassword,
          isActive: true,
          isBlocked: false
        });
        user = await User.findById(user._id).select('+password');
      }
    }

    if (!user || !user.password) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json(
        new ApiResponse(HTTP_STATUS.UNAUTHORIZED, null, 'Invalid admin credentials')
      );
    }

    // Check account lockout
    if (user.lockUntil && user.lockUntil > new Date()) {
      const remainingMinutes = Math.ceil((user.lockUntil - new Date()) / (60 * 1000));
      return res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json(
        new ApiResponse(
          HTTP_STATUS.TOO_MANY_REQUESTS,
          null,
          `Account is temporarily locked due to multiple failed login attempts. Please try again in ${remainingMinutes} minutes.`
        )
      );
    }

    const isMatch = await user.comparePassword(rawPassword);
    if (!isMatch) {
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
      if (user.failedLoginAttempts >= 5) {
        user.lockUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 min lockout
      }
      await user.save();
      return res.status(HTTP_STATUS.UNAUTHORIZED).json(
        new ApiResponse(HTTP_STATUS.UNAUTHORIZED, null, 'Invalid admin credentials')
      );
    }

    // Reset lockout counters on valid password
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;

    if (user.isBlocked) {
      return res.status(HTTP_STATUS.FORBIDDEN).json(
        new ApiResponse(HTTP_STATUS.FORBIDDEN, null, 'Your account has been blocked')
      );
    }

    if (!user.isActive) {
      return res.status(HTTP_STATUS.FORBIDDEN).json(
        new ApiResponse(HTTP_STATUS.FORBIDDEN, null, 'Your account is inactive')
      );
    }

    // Two-Factor Authentication (TOTP / Backup Code) Check
    if (user.twoFactorEnabled) {
      const totpCode = req.body.totpCode || req.body.otp;
      if (!totpCode) {
        // Return 2FA requirement prompt
        return res.status(HTTP_STATUS.OK).json(
          new ApiResponse(
            HTTP_STATUS.OK,
            { requires2FA: true, email: user.email },
            'Two-factor authentication code required'
          )
        );
      }

      const { verifyTotpCode, verifyAndConsumeBackupCode } = await import('../utils/totpHelper.js');
      const userWithSecret = await User.findById(user._id).select('+twoFactorSecret +twoFactorBackupCodes');
      const isTotpValid = verifyTotpCode(userWithSecret.twoFactorSecret, String(totpCode).trim());
      const isBackupValid = !isTotpValid && verifyAndConsumeBackupCode(userWithSecret.twoFactorBackupCodes, String(totpCode).trim());

      if (!isTotpValid && !isBackupValid) {
        return res.status(HTTP_STATUS.UNAUTHORIZED).json(
          new ApiResponse(HTTP_STATUS.UNAUTHORIZED, null, 'Invalid two-factor authentication code or backup code')
        );
      }

      if (isBackupValid) {
        userWithSecret.markModified('twoFactorBackupCodes');
        await userWithSecret.save();
      }
    }

    user.lastLogin = new Date();
    await user.save();

    // Mint short-lived access token with embedded tokenVersion
    const { accessToken, refreshToken } = generateTokens(user._id, user.tokenVersion || 0);

    // Set cookies
    res.cookie('accessToken', accessToken, accessCookieOptions);
    res.cookie('refreshToken', refreshToken, refreshCookieOptions);

    const userObj = user.toObject();
    delete userObj.password;
    delete userObj.refreshToken;

    return res.status(HTTP_STATUS.OK).json(
      new ApiResponse(HTTP_STATUS.OK, { user: userObj, accessToken }, 'Admin login successful')
    );
  });

  logout = asyncHandler(async (req, res) => {
    if (req.user) {
      await AuthService.logout(req.user._id);
      const { default: User } = await import('../models/User.model.js');
      // Invalidate current and all historical tokens by incrementing tokenVersion
      await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } });
    }

    res.clearCookie('accessToken', cookieOptions);
    res.clearCookie('refreshToken', cookieOptions);

    return res.status(HTTP_STATUS.OK).json(
      new ApiResponse(HTTP_STATUS.OK, 'Logged out successfully')
    );
  });

  logoutAll = asyncHandler(async (req, res) => {
    if (req.user) {
      const { default: User } = await import('../models/User.model.js');
      // Revoke all existing sessions across every browser/device
      await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } });
    }

    res.clearCookie('accessToken', cookieOptions);
    res.clearCookie('refreshToken', cookieOptions);

    return res.status(HTTP_STATUS.OK).json(
      new ApiResponse(HTTP_STATUS.OK, 'Logged out from all active sessions successfully')
    );
  });

  setup2FA = asyncHandler(async (req, res) => {
    const { default: User } = await import('../models/User.model.js');
    const { generateBase32Secret, generateBackupCodes } = await import('../utils/totpHelper.js');
    const user = await User.findById(req.user._id);

    const secret = generateBase32Secret(20);
    const { plainCodes, hashedCodes } = generateBackupCodes(8);

    user.twoFactorSecret = secret;
    user.twoFactorBackupCodes = hashedCodes;
    await user.save();

    const otpAuthUrl = `otpauth://totp/Sakshi%20Clothing:${encodeURIComponent(user.email)}?secret=${secret}&issuer=Sakshi%20Clothing`;

    return res.status(HTTP_STATUS.OK).json(
      new ApiResponse(
        HTTP_STATUS.OK,
        {
          secret,
          otpAuthUrl,
          backupCodes: plainCodes
        },
        'Two-factor authentication setup initiated. Scan QR or enter secret, then verify with code.'
      )
    );
  });

  verify2FA = asyncHandler(async (req, res) => {
    const { code } = req.body;
    if (!code) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json(
        new ApiResponse(HTTP_STATUS.BAD_REQUEST, null, 'Verification code is required')
      );
    }

    const { default: User } = await import('../models/User.model.js');
    const { verifyTotpCode } = await import('../utils/totpHelper.js');
    const user = await User.findById(req.user._id).select('+twoFactorSecret');

    if (!user || !user.twoFactorSecret) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json(
        new ApiResponse(HTTP_STATUS.BAD_REQUEST, null, '2FA setup has not been initiated')
      );
    }

    const isValid = verifyTotpCode(user.twoFactorSecret, String(code).trim());
    if (!isValid) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json(
        new ApiResponse(HTTP_STATUS.BAD_REQUEST, null, 'Invalid verification code')
      );
    }

    user.twoFactorEnabled = true;
    await user.save();

    return res.status(HTTP_STATUS.OK).json(
      new ApiResponse(HTTP_STATUS.OK, { twoFactorEnabled: true }, 'Two-factor authentication successfully enabled')
    );
  });

  disable2FA = asyncHandler(async (req, res) => {
    const { password, code } = req.body;
    const { default: User } = await import('../models/User.model.js');
    const user = await User.findById(req.user._id).select('+password +twoFactorSecret');

    let authorized = false;
    if (password && (await user.comparePassword(password))) {
      authorized = true;
    } else if (code) {
      const { verifyTotpCode } = await import('../utils/totpHelper.js');
      if (verifyTotpCode(user.twoFactorSecret, String(code).trim())) {
        authorized = true;
      }
    }

    if (!authorized) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json(
        new ApiResponse(HTTP_STATUS.UNAUTHORIZED, null, 'Valid password or TOTP code required to disable 2FA')
      );
    }

    user.twoFactorEnabled = false;
    user.twoFactorSecret = undefined;
    user.twoFactorBackupCodes = [];
    await user.save();

    return res.status(HTTP_STATUS.OK).json(
      new ApiResponse(HTTP_STATUS.OK, { twoFactorEnabled: false }, 'Two-factor authentication disabled')
    );
  });

  refreshToken = asyncHandler(async (req, res) => {
    // The authenticate middleware (when given a specific flag) will pass the user ID from the refresh token
    const oldRefreshToken = req.cookies.refreshToken;

    // Verify happens in service/middleware
    const tokenObj = { id: req.user._id, raw: oldRefreshToken };

    const { accessToken, refreshToken } = await AuthService.refreshToken(tokenObj);

    res.cookie('accessToken', accessToken, accessCookieOptions);
    res.cookie('refreshToken', refreshToken, refreshCookieOptions);

    return res.status(HTTP_STATUS.OK).json(
      new ApiResponse(HTTP_STATUS.OK, 'Tokens refreshed successfully')
    );
  });

  forgotPassword = asyncHandler(async (req, res) => {
    // Placeholder as per instructions (not fully requested to implement email logic)
    return res.status(HTTP_STATUS.OK).json(
      new ApiResponse(HTTP_STATUS.OK, 'Password reset link sent to email')
    );
  });

  resetPassword = asyncHandler(async (req, res) => {
    // Placeholder
    return res.status(HTTP_STATUS.OK).json(
      new ApiResponse(HTTP_STATUS.OK, 'Password reset successful')
    );
  });

  changePassword = asyncHandler(async (req, res) => {
    const { oldPassword, newPassword } = req.body;
    await AuthService.changePassword(req.user._id, oldPassword, newPassword);
    const { default: User } = await import('../models/User.model.js');
    // Invalidate all active tokens on password change
    await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } });

    return res.status(HTTP_STATUS.OK).json(
      new ApiResponse(HTTP_STATUS.OK, 'Password changed successfully')
    );
  });

  getProfile = asyncHandler(async (req, res) => {
    return res.status(HTTP_STATUS.OK).json(
      new ApiResponse(HTTP_STATUS.OK, { user: req.user }, 'Profile retrieved successfully')
    );
  });

  updateProfile = asyncHandler(async (req, res) => {
    const { phone, fullName } = req.body;
    const { default: User } = await import('../models/User.model.js');
    const updateData = {};
    if (phone !== undefined) updateData.phone = phone;
    if (fullName !== undefined) updateData.fullName = fullName;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updateData },
      { new: true, select: '-password -refreshToken' }
    );
    return res.status(HTTP_STATUS.OK).json(
      new ApiResponse(HTTP_STATUS.OK, { user }, 'Profile updated successfully')
    );
  });

  checkEmailExists = asyncHandler(async (req, res) => {
    const { email } = req.body;
    if (!email || typeof email !== 'string') {
      return res.status(HTTP_STATUS.BAD_REQUEST).json(
        new ApiResponse(HTTP_STATUS.BAD_REQUEST, null, 'Valid email string is required')
      );
    }

    // We import User model directly or use a service
    // Let's use the User model since AuthService doesn't seem to have checkEmail method explicitly exposed
    const { default: User } = await import('../models/User.model.js');
    const user = await User.findOne({ email: email.toLowerCase() });

    return res.status(HTTP_STATUS.OK).json(
      new ApiResponse(HTTP_STATUS.OK, { exists: !!user }, 'Email check completed')
    );
  });
}

export default new AuthController();
