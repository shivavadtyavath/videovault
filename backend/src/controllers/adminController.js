const User = require('../models/User');
const Video = require('../models/Video');

// GET /api/admin/users — list all users in the admin's organisation
const getUsers = async (req, res, next) => {
  try {
    const users = await User.find({ organisation: req.user.organisation }).select('-password');
    res.json({ success: true, data: users });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/users/:id/role — change a user's role
const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!['viewer', 'editor', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/users/:id/deactivate — deactivate a user account
const deactivateUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true }).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, message: 'User deactivated', data: user });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/stats — dashboard stats
const getStats = async (req, res, next) => {
  try {
    const org = req.user.organisation;

    const [totalUsers, totalVideos, safeVideos, flaggedVideos, processingVideos] = await Promise.all([
      User.countDocuments({ organisation: org }),
      Video.countDocuments({ organisation: org }),
      Video.countDocuments({ organisation: org, 'sensitivityResult.classification': 'safe' }),
      Video.countDocuments({ organisation: org, 'sensitivityResult.classification': 'flagged' }),
      Video.countDocuments({ organisation: org, status: { $in: ['processing', 'analysing'] } }),
    ]);

    res.json({
      success: true,
      data: { totalUsers, totalVideos, safeVideos, flaggedVideos, processingVideos },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getUsers, updateUserRole, deactivateUser, getStats };
