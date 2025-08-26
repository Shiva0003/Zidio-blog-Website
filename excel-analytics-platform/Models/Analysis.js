const mongoose = require('mongoose');

const analysisSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    upload_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'UploadHistory',
        required: true
    },
    analysis_type: {
        type: String,
        enum: ['basic', 'statistical', 'trends', 'correlations', 'predictions'],
        required: true
    },
    results: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    },
    charts_generated: [{
        chart_type: String,
        chart_config: mongoose.Schema.Types.Mixed,
        chart_data: mongoose.Schema.Types.Mixed
    }],
    insights: [{
        type: String,
        confidence: Number,
        category: String
    }],
    export_formats: [{
        format: String,
        file_path: String,
        generated_at: Date
    }],
    processing_time: {
        type: Number, // in milliseconds
        default: 0
    },
    status: {
        type: String,
        enum: ['processing', 'completed', 'failed'],
        default: 'processing'
    },
    error_message: String,
    created_at: {
        type: Date,
        default: Date.now
    }
});

analysisSchema.index({ user_id: 1, created_at: -1 });
analysisSchema.index({ upload_id: 1 });

module.exports = mongoose.model('Analysis', analysisSchema);
