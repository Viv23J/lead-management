const express = require('express');
const { body, query } = require('express-validator');
const leadController = require('../controllers/leadController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

const leadBodyValidation = [
  body('name').trim().notEmpty().withMessage('Lead name is required'),
  body('email').optional().isEmail().withMessage('Valid email required'),
  body('phone').optional().isMobilePhone().withMessage('Valid phone required'),
  body('source')
    .optional()
    .isIn(['website', 'referral', 'cold_call', 'social_media', 'email_campaign', 'other'])
    .withMessage('Invalid source'),
  body('status')
    .optional()
    .isIn(['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'])
    .withMessage('Invalid status'),
];

// Create lead — managers and admins only (auto-assigns)
router.post(
  '/',
  authorize('admin', 'manager'),
  leadBodyValidation,
  validate,
  leadController.createLead
);

// List leads — all roles (agents see their own)
router.get('/', leadController.getLeads);

// Get single lead
router.get('/:id', leadController.getLeadById);

// Update lead
router.put(
  '/:id',
  [
    body('email').optional().isEmail().withMessage('Valid email required'),
    body('status')
      .optional()
      .isIn(['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'])
      .withMessage('Invalid status'),
    body('source')
      .optional()
      .isIn(['website', 'referral', 'cold_call', 'social_media', 'email_campaign', 'other'])
      .withMessage('Invalid source'),
  ],
  validate,
  leadController.updateLead
);

// Delete lead — admin/manager only
router.delete('/:id', authorize('admin', 'manager'), leadController.deleteLead);

// Manual reassign — admin/manager only
router.patch('/:id/assign', authorize('admin', 'manager'), leadController.reassignLead);

// Activity logs for a lead
router.get('/:id/activity', leadController.getLeadActivity);

module.exports = router;
