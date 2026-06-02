const express = require('express');
const userController = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

// Dashboard stats — all authenticated users
router.get('/dashboard', userController.getDashboardStats);

// Agents list — managers and admins
router.get('/agents', authorize('admin', 'manager'), userController.getAgents);

// All users — admin only
router.get('/', authorize('admin'), userController.getAllUsers);

// Toggle user active/inactive — admin only
router.patch('/:id/toggle-status', authorize('admin'), userController.toggleUserStatus);

module.exports = router;
