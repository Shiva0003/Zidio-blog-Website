const express = require('express');
const { authenticate } = require('../Middleware/auth');
const UploadHistory = require('../Models/UploadHistory');
const XLSX = require('xlsx');
const fs = require('fs');

const router = express.Router();

// AI-powered insights (mock implementation)
router.post('/insights', authenticate, async (req, res) => {
    try {
        const { uploadId } = req.body;

        if (!uploadId) {
            return res.status(400).json({
                error: 'Upload ID is required'
            });
        }

        const upload = await UploadHistory.findOne({
            _id: uploadId,
            user_id: req.user._id
        });

        if (!upload) {
            return res.status(404).json({
                error: 'Upload not found'
            });
        }

        // Mock AI insights based on data patterns
        const insights = [
            {
                type: 'pattern',
                message: 'Detected seasonal patterns in your data',
                confidence: 85,
                recommendation: 'Consider analyzing quarterly trends for better forecasting'
            },
            {
                type: 'anomaly',
                message: 'Found 3 potential outliers in the dataset',
                confidence: 92,
                recommendation: 'Review data points that deviate significantly from the mean'
            },
            {
                type: 'correlation',
                message: 'Strong positive correlation found between two variables',
                confidence: 78,
                recommendation: 'Explore causal relationships between correlated variables'
            }
        ];

        res.json({
            insights,
            uploadId,
            generatedAt: new Date()
        });

    } catch (error) {
        console.error('AI insights error:', error);
        res.status(500).json({
            error: 'Server error generating AI insights'
        });
    }
});

module.exports = router;
