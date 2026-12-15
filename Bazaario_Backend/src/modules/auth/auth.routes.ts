import { Router } from 'express';
import * as authController from './auth.controller';
import { validateBody } from '../../middleware/validate';
import { authLimiter } from '../../middleware/rateLimiter';
import {
  registerSchema, loginSchema, otpSendSchema,
  otpVerifySchema, googleLoginSchema, forgotPasswordSchema, resetPasswordSchema,
} from './auth.schema';

const router = Router();

router.post('/register', authLimiter, validateBody(registerSchema), authController.register);
router.post('/login', authLimiter, validateBody(loginSchema), authController.login);
router.post('/login/otp/send', authLimiter, validateBody(otpSendSchema), authController.sendOtp);
router.post('/login/otp/verify', authLimiter, validateBody(otpVerifySchema), authController.verifyOtp);
router.post('/login/google', authLimiter, validateBody(googleLoginSchema), authController.googleLogin);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.post('/forgot-password', authLimiter, validateBody(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', authLimiter, validateBody(resetPasswordSchema), authController.resetPassword);

export default router;
