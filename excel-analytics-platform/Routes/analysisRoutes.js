const express = require('express');
const XLSX = require('xlsx');
const fs = require('fs');
const { authenticate } = require('../Middleware/auth');
const UploadHistory = require('../Models/UploadHistory');
const Analysis = require('../Models/Analysis');

const router = express.Router();

// Helper function to calculate basic statistics
const calculateBasicStats = (data, column) => {
    const values = data.map(row => parseFloat(row[column])).filter(val => !isNaN(val));
    if (values.length === 0) return null;

    const sum = values.reduce((a, b) => a + b, 0);
    const mean = sum / values.length;
    const sortedValues = [...values].sort((a, b) => a - b);
    const median = sortedValues.length % 2 === 0
        ? (sortedValues[sortedValues.length / 2 - 1] + sortedValues[sortedValues.length / 2]) / 2
        : sortedValues[Math.floor(sortedValues.length / 2)];

    return {
        count: values.length,
        sum,
        mean: Math.round(mean * 100) / 100,
        median: Math.round(median * 100) / 100,
        min: Math.min(...values),
        max: Math.max(...values),
        range: Math.max(...values) - Math.min(...values)
    };
};

// Helper function to generate chart configurations
const generateChartConfig = (data, type, columns) => {
    switch (type) {
        case 'bar':
            return {
                type: 'bar',
                data: {
                    labels: data.map(row => row[columns[0]]),
                    datasets: [{
                        label: columns[1],
                        data: data.map(row => parseFloat(row[columns[1]]) || 0),
                        backgroundColor: '#1FB8CD',
                        borderColor: '#1FB8CD',
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: { display: true }
                    },
                    scales: {
                        y: { beginAtZero: true }
                    }
                }
            };

        case 'line':
            return {
                type: 'line',
                data: {
                    labels: data.map(row => row[columns[0]]),
                    datasets: [{
                        label: columns[1],
                        data: data.map(row => parseFloat(row[columns[1]]) || 0),
                        borderColor: '#FFC185',
                        backgroundColor: '#FFC185',
                        tension: 0.4
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: { display: true }
                    }
                }
            };

        case 'pie':
            const grouped = {};
            data.forEach(row => {
                const key = row[columns[0]];
                const value = parseFloat(row[columns[1]]) || 0;
                grouped[key] = (grouped[key] || 0) + value;
            });

            return {
                type: 'pie',
                data: {
                    labels: Object.keys(grouped),
                    datasets: [{
                        data: Object.values(grouped),
                        backgroundColor: ['#1FB8CD', '#FFC185', '#B4413C', '#ECEBD5', '#5D878F']
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: { position: 'bottom' }
                    }
                }
            };

        default:
            return null;
    }
};

// Create new analysis
router.post('/', authenticate, async (req, res) => {
    try {
        const { uploadId, analysisType, options = {} } = req.body;

        if (!uploadId || !analysisType) {
            return res.status(400).json({ error: 'Upload ID and analysis type are required' });
        }

        const upload = await UploadHistory.findOne({
            _id: uploadId,
            user_id: req.user._id
        });

        if (!upload) {
            return res.status(404).json({ error: 'Upload not found' });
        }

        if (!fs.existsSync(upload.file_path)) {
            return res.status(404).json({ error: 'File not found on server' });
        }

        const startTime = Date.now();

        const workbook = XLSX.readFile(upload.file_path);
        const sheetName = options.sheet || workbook.SheetNames[0];
        const jsonData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);

        let results = {};
        let charts = [];
        let insights = [];

        switch (analysisType) {
            case 'basic':
                const numericColumns = Object.keys(jsonData[0] || {}).filter(col =>
                    jsonData.some(row => !isNaN(parseFloat(row[col])))
                );

                results.summary = {
                    totalRows: jsonData.length,
                    totalColumns: Object.keys(jsonData[0] || {}).length,
                    numericColumns: numericColumns.length,
                    textColumns: Object.keys(jsonData[0] || {}).length - numericColumns.length
                };

                results.statistics = {};
                numericColumns.forEach(column => {
                    results.statistics[column] = calculateBasicStats(jsonData, column);
                });

                if (numericColumns.length >= 2) {
                    charts.push({
                        chart_type: 'bar',
                        chart_config: generateChartConfig(
                            jsonData.slice(0, 10),
                            'bar',
                            [Object.keys(jsonData[0])[0], numericColumns[0]]
                        ),
                        chart_data: jsonData.slice(0, 10)
                    });
                }
                break;

            case 'trends':
                const dateColumns = Object.keys(jsonData[0] || {}).filter(col =>
                    jsonData.some(row => !isNaN(Date.parse(row[col])))
                );

                const numColsTrend = Object.keys(jsonData[0] || {}).filter(col =>
                    jsonData.some(row => !isNaN(parseFloat(row[col])))
                );

                if (dateColumns.length > 0 && numColsTrend.length > 0) {
                    const timeSeriesData = jsonData.map(row => ({
                        date: new Date(row[dateColumns[0]]),
                        value: parseFloat(row[numColsTrend[0]]) || 0
                    })).sort((a, b) => a.date - b.date);

                    results.trends = {
                        dateColumn: dateColumns[0],
                        valueColumn: numColsTrend[0],
                        dataPoints: timeSeriesData.length,
                        dateRange: {
                            start: timeSeriesData[0]?.date,
                            end: timeSeriesData[timeSeriesData.length - 1]?.date
                        }
                    };

                    charts.push({
                        chart_type: 'line',
                        chart_config: generateChartConfig(
                            jsonData,
                            'line',
                            [dateColumns[0], numColsTrend[0]]
                        ),
                        chart_data: jsonData
                    });

                    insights.push({
                        type: 'Trend analysis completed',
                        confidence: 85,
                        category: 'temporal'
                    });
                } else {
                    results.error = 'No suitable date or numeric columns found for trend analysis';
                }
                break;

            case 'correlations':
                const numCols = Object.keys(jsonData[0] || {}).filter(col =>
                    jsonData.some(row => !isNaN(parseFloat(row[col])))
                );

                if (numCols.length >= 2) {
                    results.correlations = {};
                    for (let i = 0; i < numCols.length; i++) {
                        for (let j = i + 1; j < numCols.length; j++) {
                            const col1Data = jsonData.map(row => parseFloat(row[numCols[i]])).filter(val => !isNaN(val));
                            const col2Data = jsonData.map(row => parseFloat(row[numCols[j]])).filter(val => !isNaN(val));
                            const correlation = calculateCorrelation(col1Data, col2Data);
                            results.correlations[`${numCols[i]}_${numCols[j]}`] = correlation;
                        }
                    }
                    insights.push({
                        type: 'Correlation analysis completed',
                        confidence: 80,
                        category: 'statistical'
                    });
                } else {
                    results.error = 'Need at least 2 numeric columns for correlation analysis';
                }
                break;

            default:
                return res.status(400).json({ error: 'Invalid analysis type' });
        }

        const processingTime = Date.now() - startTime;

        const analysis = new Analysis({
            user_id: req.user._id,
            upload_id: uploadId,
            analysis_type: analysisType,
            results,
            charts_generated: charts,
            insights,
            processing_time: processingTime,
            status: 'completed'
        });

        await analysis.save();

        res.json({
            message: 'Analysis completed successfully',
            analysisId: analysis._id,
            results,
            charts,
            insights,
            processingTime
        });

    } catch (error) {
        console.error('Analysis error:', error);

        try {
            const analysis = new Analysis({
                user_id: req.user._id,
                upload_id: req.body.uploadId,
                analysis_type: req.body.analysisType,
                results: { error: error.message },
                processing_time: Date.now() - (req.startTime || Date.now()),
                status: 'failed',
                error_message: error.message
            });
            await analysis.save();
        } catch (saveError) {
            console.error('Failed to save error analysis:', saveError);
        }

        res.status(500).json({ error: 'Server error during analysis' });
    }
});

// Correlation helper
const calculateCorrelation = (x, y) => {
    const n = Math.min(x.length, y.length);
    if (n === 0) return 0;

    const meanX = x.reduce((a, b) => a + b, 0) / n;
    const meanY = y.reduce((a, b) => a + b, 0) / n;

    let numerator = 0;
    let sumSquareX = 0;
    let sumSquareY = 0;

    for (let i = 0; i < n; i++) {
        const diffX = x[i] - meanX;
        const diffY = y[i] - meanY;
        numerator += diffX * diffY;
        sumSquareX += diffX * diffX;
        sumSquareY += diffY * diffY;
    }

    const denominator = Math.sqrt(sumSquareX * sumSquareY);
    return denominator === 0 ? 0 : Math.round((numerator / denominator) * 1000) / 1000;
};

// History
router.get('/history', authenticate, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const analyses = await Analysis.find({ user_id: req.user._id })
            .populate('upload_id', 'file_name upload_date row_count')
            .sort({ created_at: -1 })
            .skip(skip)
            .limit(limit)
            .select('-results -charts_generated');

        const total = await Analysis.countDocuments({ user_id: req.user._id });

        res.json({
            analyses,
            pagination: {
                current: page,
                pages: Math.ceil(total / limit),
                total,
                limit
            }
        });
    } catch (error) {
        console.error('Analysis history error:', error);
        res.status(500).json({ error: 'Server error retrieving analysis history' });
    }
});

// Details
router.get('/:analysisId', authenticate, async (req, res) => {
    try {
        const analysis = await Analysis.findOne({
            _id: req.params.analysisId,
            user_id: req.user._id
        }).populate('upload_id', 'file_name upload_date row_count columns');

        if (!analysis) {
            return res.status(404).json({ error: 'Analysis not found' });
        }

        res.json(analysis);
    } catch (error) {
        console.error('Analysis details error:', error);
        res.status(500).json({ error: 'Server error retrieving analysis details' });
    }
});

// Delete
router.delete('/:analysisId', authenticate, async (req, res) => {
    try {
        const analysis = await Analysis.findOne({
            _id: req.params.analysisId,
            user_id: req.user._id
        });

        if (!analysis) {
            return res.status(404).json({ error: 'Analysis not found' });
        }

        await Analysis.findByIdAndDelete(analysis._id);
        res.json({ message: 'Analysis deleted successfully' });
    } catch (error) {
        console.error('Analysis delete error:', error);
        res.status(500).json({ error: 'Server error deleting analysis' });
    }
});

module.exports = router;
