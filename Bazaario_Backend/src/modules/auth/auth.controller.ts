import { Request, Response, NextFunction } from 'express';
import * as authService from './auth.service';
import { success } from '../../utils/response';
import { env } from '../../config/env';
import type { GoogleSellerDocumentType } from './auth.schema';

function refreshCookieOptions() {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
    // Only the auth endpoints that need the refresh cookie ever receive it.
    path: '/api/v1/auth',
    maxAge: 30 * 24 * 60 * 60 * 1000,
  };
}

// CSRF defence for cookie-authenticated POSTs (SameSite=None in production):
// browsers always send Origin on fetch POSTs, so reject cross-origin calls
// whose Origin is not in the CORS allowlist. Non-browser clients (no Origin)
// still need to present a valid refresh token below.
function isAllowedOrigin(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  const allowed = new Set<string>([
    'https://www.bazaario.online',
    'https://bazaario.online',
    'http://localhost:3000',
    'http://localhost:5173',
    ...env.CORS_ORIGIN.split(',').map((o) => o.trim().replace(/\/+$/, '')).filter(Boolean),
  ]);
  try {
    return allowed.has(new URL(origin).origin);
  } catch {
    return false;
  }
}

function rejectBadOrigin(req: Request, res: Response): boolean {
  if (isAllowedOrigin(req)) return false;
  res.status(403).json({ success: false, error: { code: 'FORBIDDEN_ORIGIN', message: 'Cross-origin request rejected' } });
  return true;
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await authService.register(req.body);
    res.cookie('refreshToken', result.refreshToken, refreshCookieOptions());
    success(res, { user: result.user, accessToken: result.accessToken }, undefined, 201);
  } catch (err) { next(err); }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await authService.login(req.body);
    res.cookie('refreshToken', result.refreshToken, refreshCookieOptions());
    success(res, { user: result.user, accessToken: result.accessToken, must_change_password: result.must_change_password });
  } catch (err) { next(err); }
}

export async function sendOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const otpMeta = await authService.sendLoginOtp(req.body.phone as string);
    success(res, { message: 'OTP sent successfully', ...otpMeta });
  } catch (err) { next(err); }
}

export async function verifyOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { phone, otp, role } = req.body as { phone: string; otp: string; role: 'shopper' | 'seller' | 'admin' };
    const result = await authService.verifyLoginOtp(phone, otp, role);
    res.cookie('refreshToken', result.refreshToken, refreshCookieOptions());
    success(res, { user: result.user, accessToken: result.accessToken });
  } catch (err) { next(err); }
}

export async function sendEmailOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await authService.sendEmailVerificationOtp(req.body);
    success(res, result);
  } catch (err) { next(err); }
}

export async function verifyEmailOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, otp, role } = req.body as { email: string; otp: string; role: 'shopper' | 'seller' };
    const result = await authService.verifyEmailLoginOtp(email, otp, role);
    res.cookie('refreshToken', result.refreshToken, refreshCookieOptions());
    success(res, { user: result.user, accessToken: result.accessToken });
  } catch (err) { next(err); }
}

export async function googleLogin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { idToken, role } = req.body as { idToken: string; role: 'shopper' | 'seller' };
    const result = await authService.googleLogin(idToken, role);
    res.cookie('refreshToken', result.refreshToken, refreshCookieOptions());
    success(res, { user: result.user, accessToken: result.accessToken });
  } catch (err) { next(err); }
}

export async function registerGoogleSeller(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await authService.registerGoogleSeller(req.body);
    res.cookie('refreshToken', result.refreshToken, refreshCookieOptions());
    success(
      res,
      { user: result.user, accessToken: result.accessToken },
      undefined,
      result.applicationCreated ? 201 : 200
    );
  } catch (err) { next(err); }
}

export async function uploadGoogleSellerDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { idToken, doc_type } = req.body as {
      idToken: string;
      doc_type: GoogleSellerDocumentType;
    };
    const result = await authService.uploadGoogleSellerDocument(idToken, doc_type, req.file);
    success(res, result, undefined, 201);
  } catch (err) { next(err); }
}

export async function refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (rejectBadOrigin(req, res)) return;
    const token = req.cookies?.refreshToken as string | undefined;
    if (!token) {
      res.status(401).json({ success: false, error: { code: 'NO_REFRESH_TOKEN', message: 'Refresh token missing' } });
      return;
    }
    const result = await authService.refreshToken(token);
    res.cookie('refreshToken', result.refreshToken, refreshCookieOptions());
    success(res, { accessToken: result.accessToken });
  } catch (err) { next(err); }
}

export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (rejectBadOrigin(req, res)) return;
    const token = req.cookies?.refreshToken as string | undefined;
    if (token) await authService.logout(token);
    const { maxAge: _maxAge, ...clearOpts } = refreshCookieOptions();
    res.clearCookie('refreshToken', clearOpts);
    success(res, { message: 'Logged out successfully' });
  } catch (err) { next(err); }
}

export async function forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await authService.forgotPassword(req.body.email as string);
    success(res, { message: 'If the email exists, a reset link has been sent' });
  } catch (err) { next(err); }
}

export async function resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await authService.resetPassword(req.body.token as string, req.body.password as string);
    success(res, { message: 'Password reset successful' });
  } catch (err) { next(err); }
}

export async function requestSellerConversion(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await authService.requestSellerConversion(req.user!.id)); } catch (err) { next(err); }
}

export async function setPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await authService.setPasswordAfterApproval(
      req.user!.id,
      req.body.current_password as string,
      req.body.new_password as string
    );
    success(res, { message: 'Password updated successfully. Please sign in again.' });
  } catch (err) { next(err); }
}
