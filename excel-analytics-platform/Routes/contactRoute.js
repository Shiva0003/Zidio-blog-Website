const express = require('express');
const Contact = require('../Models/Contact');
const { authenticate, authorize } = require('../Middleware/auth');

const router = express.Router();

// Submit contact form
router.post('/', async (req, res) => {
    try {
        const { name, email, subject, message } = req.body;

        if (!name || !email || !subject || !message) {
            return res.status(400).json({
                error: 'All fields are required'
            });
        }

        const contact = new Contact({
            name,
            email,
            subject,
            message
        });

        await contact.save();

        res.status(201).json({
            message: 'Contact form submitted successfully',
            contactId: contact._id
        });
    } catch (error) {
        console.error('Contact submit error:', error);
        res.status(500).json({
            error: 'Server error submitting contact form'
        });
    }
});

// Get all contacts (admin only)
router.get('/', authenticate, authorize(['admin']), async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;
        const status = req.query.status;

        const filter = status ? { status } : {};

        const contacts = await Contact.find(filter)
            .sort({ created_at: -1 })
            .skip(skip)
            .limit(limit);

        const total = await Contact.countDocuments(filter);

        res.json({
            contacts,
            pagination: {
                current: page,
                pages: Math.ceil(total / limit),
                total,
                limit
            }
        });
    } catch (error) {
        console.error('Contact list error:', error);
        res.status(500).json({
            error: 'Server error retrieving contacts'
        });
    }
});

module.exports = router;
