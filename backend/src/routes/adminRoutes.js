const express = require('express');
const { protect, authorise } = require('../middleware/auth');
const { getUsers, updateUserRole, deactivateUser, getStats } = require('../controllers/adminController');

const router = express.Router();

// All admin routes require authentication + admin role
router.use(protect, authorise('admin'));

router.get('/users', getUsers);
router.patch('/users/:id/role', updateUserRole);
router.patch('/users/:id/deactivate', deactivateUser);
router.get('/stats', getStats);

module.exports = router;
