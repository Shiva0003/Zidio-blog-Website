const express = require('express');
const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');
const { authenticate } = require('../Middleware/auth');
const { upload, handleUploadError } = require('../Middleware/upload');
const UploadHistory = require('../Models/UploadHistory');
const Analysis = require('../Models/Analysis');

const router = express.Router();

// Upload Excel/CSV files
router.post('/', authenticate, upload.array('files', 5), handleUploadError, async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ error: 'No files uploaded' });
        }

        const uploadResults = [];

        for (const file of req.files) {
            try {
                // Process the Excel/CSV file
                const workbook = XLSX.readFile(file.path);
                const sheetNames = workbook.SheetNames;
                const firstSheet = workbook.Sheets[sheetNames[0]];
                const jsonData = XLSX.utils.sheet_to_json(firstSheet);

                // Create upload record
                const uploadRecord = new UploadHistory({
                    user_id: req.user._id,
                    file_name: file.originalname,
                    file_size: file.size,
                    upload_date: new Date(),
                    file_path: file.path,
                    row_count: jsonData.length,
                    status: 'processed',
                    sheet_names: sheetNames,
                    columns: Object.keys(jsonData[0] || {}),
                    preview_data: jsonData.slice(0, 5)
                });

                await uploadRecord.save();

                uploadResults.push({
                    uploadId: uploadRecord._id,
                    fileName: file.originalname,
                    fileSize: file.size,
                    rowCount: jsonData.length,
                    sheetNames: sheetNames,
                    columns: Object.keys(jsonData[0] || {}),
                    previewData: jsonData.slice(0, 5),
                    status: 'success'
                });
            } catch (fileError) {
                console.error(`Error processing file ${file.originalname}:`, fileError);

                if (fs.existsSync(file.path)) {
                    fs.unlinkSync(file.path);
                }

                uploadResults.push({
                    fileName: file.originalname,
                    status: 'error',
                    error: 'Failed to process file. Please ensure it is a valid Excel or CSV file.'
                });
            }
        }

        res.json({
            message: 'Files processed',
            results: uploadResults,
            totalFiles: req.files.length,
            successCount: uploadResults.filter(r => r.status === 'success').length,
            errorCount: uploadResults.filter(r => r.status === 'error').length
        });
    } catch (error) {
        console.error('Upload error:', error);

        if (req.files) {
            req.files.forEach(file => {
                if (fs.existsSync(file.path)) {
                    fs.unlinkSync(file.path);
                }
            });
        }

        res.status(500).json({ error: 'Server error during file upload' });
    }
});

// Get upload history
router.get('/history', authenticate, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const uploads = await UploadHistory.find({ user_id: req.user._id })
            .sort({ upload_date: -1 })
            .skip(skip)
            .limit(limit)
            .select('-preview_data');

        const total = await UploadHistory.countDocuments({ user_id: req.user._id });

        res.json({
            uploads,
            pagination: {
                current: page,
                pages: Math.ceil(total / limit),
                total,
                limit
            }
        });
    } catch (error) {
        console.error('Upload history error:', error);
        res.status(500).json({ error: 'Server error retrieving upload history' });
    }
});

// ✅ Get upload statistics (must be above `/:uploadId`)
router.get('/stats/summary', authenticate, async (req, res) => {
    try {
        const stats = await UploadHistory.aggregate([
            { $match: { user_id: req.user._id } },
            {
                $group: {
                    _id: null,
                    totalUploads: { $sum: 1 },
                    totalRows: { $sum: '$row_count' },
                    totalSize: { $sum: '$file_size' },
                    avgRowsPerFile: { $avg: '$row_count' }
                }
            }
        ]);

        const recentUploads = await UploadHistory.countDocuments({
            user_id: req.user._id,
            upload_date: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
        });

        const result = stats[0] || {
            totalUploads: 0,
            totalRows: 0,
            totalSize: 0,
            avgRowsPerFile: 0
        };

        res.json({ ...result, recentUploads });
    } catch (error) {
        console.error('Upload stats error:', error);
        res.status(500).json({ error: 'Server error retrieving upload statistics' });
    }
});

// Get specific upload details
router.get('/:uploadId', authenticate, async (req, res) => {
    try {
        const upload = await UploadHistory.findOne({
            _id: req.params.uploadId,
            user_id: req.user._id
        });

        if (!upload) {
            return res.status(404).json({ error: 'Upload not found' });
        }

        res.json(upload);
    } catch (error) {
        console.error('Upload details error:', error);
        res.status(500).json({ error: 'Server error retrieving upload details' });
    }
});

// Get full data from upload
router.get('/:uploadId/data', authenticate, async (req, res) => {
    try {
        const upload = await UploadHistory.findOne({
            _id: req.params.uploadId,
            user_id: req.user._id
        });

        if (!upload) {
            return res.status(404).json({ error: 'Upload not found' });
        }

        if (!fs.existsSync(upload.file_path)) {
            return res.status(404).json({ error: 'File not found on server' });
        }

        const workbook = XLSX.readFile(upload.file_path);
        const sheetName = req.query.sheet || workbook.SheetNames[0];

        if (!workbook.Sheets[sheetName]) {
            return res.status(400).json({ error: 'Sheet not found' });
        }

        const jsonData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);

        res.json({
            sheetName,
            availableSheets: workbook.SheetNames,
            data: jsonData,
            rowCount: jsonData.length,
            columns: Object.keys(jsonData[0] || {})
        });
    } catch (error) {
        console.error('Upload data error:', error);
        res.status(500).json({ error: 'Server error retrieving upload data' });
    }
});

// Delete upload
router.delete('/:uploadId', authenticate, async (req, res) => {
    try {
        const upload = await UploadHistory.findOne({
            _id: req.params.uploadId,
            user_id: req.user._id
        });

        if (!upload) {
            return res.status(404).json({ error: 'Upload not found' });
        }

        if (fs.existsSync(upload.file_path)) {
            fs.unlinkSync(upload.file_path);
        }

        await Analysis.deleteMany({ upload_id: upload._id });
        await UploadHistory.findByIdAndDelete(upload._id);

        res.json({ message: 'Upload deleted successfully' });
    } catch (error) {
        console.error('Upload delete error:', error);
        res.status(500).json({ error: 'Server error deleting upload' });
    }
});

module.exports = router;
