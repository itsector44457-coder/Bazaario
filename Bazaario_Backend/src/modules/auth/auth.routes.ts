import { Router } from 'express';
import * as authController from './auth.controller';
import { validateBody } from '../../middleware/validate';
import { authLimiter } from '../../middleware/rateLimiter';
import { parseSingleFile } from '../../middleware/upload';
import { verifyToken } from '../../middleware/auth';
import {
  registerSchema, loginSchema, otpSendSchema,
  otpVerifySchema, emailOtpSendSchema, emailOtpVerifySchema,
  googleLoginSchema, googleSellerRegistrationSchema,
  googleSellerDocumentUploadSchema,
  forgotPasswordSchema, resetPasswordSchema,
} from './auth.schema';

const router = Router();

router.post('/register', authLimiter, validateBody(registerSchema), authController.register);
router.post(
  '/register/google/seller/document',
  authLimiter,
  parseSingleFile,
  validateBody(googleSellerDocumentUploadSchema),
  authController.uploadGoogleSellerDocument
);
router.post('/register/google/seller', authLimiter, validateBody(googleSellerRegistrationSchema), authController.registerGoogleSeller);
router.post('/login', authLimiter, validateBody(loginSchema), authController.login);
router.post('/login/otp/send', authLimiter, validateBody(otpSendSchema), authController.sendOtp);
router.post('/login/otp/verify', authLimiter, validateBody(otpVerifySchema), authController.verifyOtp);
router.post('/email-otp/send', authLimiter, validateBody(emailOtpSendSchema), authController.sendEmailOtp);
router.post('/email-otp/verify', authLimiter, validateBody(emailOtpVerifySchema), authController.verifyEmailOtp);
router.post('/login/google', authLimiter, validateBody(googleLoginSchema), authController.googleLogin);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.post('/forgot-password', authLimiter, validateBody(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', authLimiter, validateBody(resetPasswordSchema), authController.resetPassword);
// Set new password after first login with temporary password (requires auth)
router.post('/set-password', verifyToken(), authController.setPassword);

export default router;
