const express = require('express');
const User = require('../Models/User');
const UploadHistory = require('../Models/UploadHistory');
const Analysis = require('../Models/Analysis');
const Contact = require('../Models/Contact');
const { authenticate, authorize } = require('../Middleware/auth');

const router = express.Router();

// Get dashboard statistics
router.get('/stats', authenticate, authorize(['admin']), async (req, res) => {
    try {
        const totalUsers = await User.countDocuments();
        const totalUploads = await UploadHistory.countDocuments();
        const totalAnalyses = await Analysis.countDocuments();
        const pendingContacts = await Contact.countDocuments({ status: 'new' });

        const recentUsers = await User.countDocuments({
            createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
        });

        res.json({
            totalUsers,
            totalUploads,
            totalAnalyses,
            pendingContacts,
            recentUsers
        });
    } catch (error) {
        console.error('Admin stats error:', error);
        res.status(500).json({
            error: 'Server error retrieving statistics'
        });
    }
});

// Get all users
router.get('/users', authenticate, authorize(['admin']), async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const users = await User.find()
            .select('-password')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        const total = await User.countDocuments();

        res.json({
            users,
            pagination: {
                current: page,
                pages: Math.ceil(total / limit),
                total,
                limit
            }
        });
    } catch (error) {
        console.error('Admin users error:', error);
        res.status(500).json({
            error: 'Server error retrieving users'
        });
    }
});

module.exports = router;
