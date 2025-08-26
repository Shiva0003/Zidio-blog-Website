const mongoose = require('mongoose');

const uploadHistorySchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    file_name: {
        type: String,
        required: true
    },
    file_size: {
        type: Number,
        required: true
    },
    upload_date: {
        type: Date,
        default: Date.now
    },
    file_path: {
        type: String,
        required: true
    },
    row_count: {
        type: Number,
        default: 0
    },
    status: {
        type: String,
        enum: ['processing', 'processed', 'failed'],
        default: 'processing'
    },
    sheet_names: [{
        type: String
    }],
    columns: [{
        type: String
    }],
    preview_data: [{
        type: mongoose.Schema.Types.Mixed
    }],
    file_type: {
        type: String,
        enum: ['xlsx', 'xls', 'csv'],
        default: 'xlsx'
    },
    error_message: String
});

uploadHistorySchema.index({ user_id: 1, upload_date: -1 });
uploadHistorySchema.index({ status: 1 });

module.exports = mongoose.model('UploadHistory', uploadHistorySchema);
