import express from 'express';
import { exchangeCode, logout } from '../controllers/auth.controller.js';

const router = express.Router();

router.route('/exchange').post(exchangeCode);
router.route('/logout').get(logout);

export default router;
