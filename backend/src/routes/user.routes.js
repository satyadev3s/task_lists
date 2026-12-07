import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import multer from 'multer';
import * as userController from '../controllers/user.controller.js';
import * as authController from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  changePasswordSchema,
  updateProfileSchema,
} from '../validators/auth.validator.js';
import { ApiError } from '../utils/ApiError.js';

// Serverless platforms (Vercel) have a read-only project directory; /tmp is writable.
const uploadDir = process.env.VERCEL
  ? path.join('/tmp', 'uploads')
  : path.resolve(process.cwd(), 'uploads');
try {
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
} catch (error) {
  console.error('Could not create upload directory:', error.message);
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    cb(null, `avatar_${req.user._id}_${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new ApiError(400, 'Only image files are allowed.'));
    }
    cb(null, true);
  },
});

const router = Router();

router.use(authenticate);

router.get('/profile', userController.getProfile);
router.patch(
  '/profile',
  validate(updateProfileSchema),
  userController.updateProfile
);
router.post(
  '/change-password',
  validate(changePasswordSchema),
  authController.changePassword
);
router.post('/avatar', upload.single('avatar'), userController.uploadAvatar);
router.get('/team', userController.getTeamMembers);
router.delete('/me', userController.deleteMyAccount);
router.delete('/:id', userController.deleteUser);

export default router;
