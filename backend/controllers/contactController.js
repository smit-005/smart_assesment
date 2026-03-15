const Contact = require('../models/Contact');

// Submit contact form
const submitContact = async (req, res) => {
    try {
        const { name, email, role, subject, message } = req.body;

        // Validate required fields
        if (!name || !email || !role || !subject || !message) {
            return res.status(400).json({ 
                message: "All fields are required" 
            });
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ 
                message: "Please enter a valid email address" 
            });
        }

        // Create new contact message
        const newContact = new Contact({
            name,
            email,
            role,
            subject,
            message
        });

        await newContact.save();

        res.status(201).json({ 
            message: "Your message has been sent successfully! We'll get back to you soon.",
            contactId: newContact._id
        });

    } catch (error) {
        console.error("Contact submission error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Get all contact messages (admin only)
const getAllContacts = async (req, res) => {
    try {
        const contacts = await Contact.find()
            .sort({ createdAt: -1 })
            .select('-__v');

        res.json(contacts);
    } catch (error) {
        console.error("Get contacts error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Update contact status (admin only)
const updateContactStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!['pending', 'replied', 'resolved'].includes(status)) {
            return res.status(400).json({ 
                message: "Invalid status" 
            });
        }

        const contact = await Contact.findByIdAndUpdate(
            id,
            { status },
            { new: true }
        );

        if (!contact) {
            return res.status(404).json({ 
                message: "Contact message not found" 
            });
        }

        res.json(contact);
    } catch (error) {
        console.error("Update contact status error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Delete contact message (admin only)
const deleteContact = async (req, res) => {
    try {
        const { id } = req.params;

        const contact = await Contact.findByIdAndDelete(id);

        if (!contact) {
            return res.status(404).json({ 
                message: "Contact message not found" 
            });
        }

        res.json({ message: "Contact message deleted successfully" });
    } catch (error) {
        console.error("Delete contact error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Reply to contact message (admin only)
const replyToContact = async (req, res) => {
    try {
        const { id } = req.params;
        const { replyMessage } = req.body;

        if (!replyMessage || replyMessage.trim().length === 0) {
            return res.status(400).json({ 
                message: "Reply message is required" 
            });
        }

        const contact = await Contact.findById(id);
        if (!contact) {
            return res.status(404).json({ 
                message: "Contact message not found" 
            });
        }

        // Update contact record
        contact.adminReply = replyMessage;
        contact.adminReplyDate = new Date();
        contact.status = 'replied';

        await contact.save();

        res.json({ 
            message: "Reply saved successfully",
            contact
        });

    } catch (error) {
        console.error("Reply to contact error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Get contact statistics
const getContactStats = async (req, res) => {
    try {
        const totalContacts = await Contact.countDocuments();
        const pendingContacts = await Contact.countDocuments({ status: 'pending' });
        const repliedContacts = await Contact.countDocuments({ status: 'replied' });
        const resolvedContacts = await Contact.countDocuments({ status: 'resolved' });
        const emailErrors = await Contact.countDocuments({ emailError: { $exists: true, $ne: null } });

        res.json({
            total: totalContacts,
            pending: pendingContacts,
            replied: repliedContacts,
            resolved: resolvedContacts,
            emailErrors: emailErrors
        });

    } catch (error) {
        console.error("Get contact stats error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

module.exports = {
    submitContact,
    getAllContacts,
    updateContactStatus,
    deleteContact,
    replyToContact,
    getContactStats
};
