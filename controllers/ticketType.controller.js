const TicketType = require('../models/TicketType');
// Create a new ticket type
exports.createTicketType = async (req, res) => {
    try {
        const { createdAt, updatedAt, ...data } = req.body;
        const ticketType = new TicketType(data);
        await ticketType.save();
        await ticketType.populate('customForms'); // populate the full forms
        res.status(201).json(ticketType);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};
// Get all ticket types for an event
exports.getTicketTypesByEvent = async (req, res) => {
    try {
        const ticketTypes = await TicketType.find({ eventId: req.params.eventId })
            .sort({ sortOrder: 1 })
            .populate('customForms')
            .populate({
                path: 'eventId',
                select: 'title _id' // only get event title and id
            });
        res.json(ticketTypes);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
// Get single ticket type by ID
exports.getTicketTypeById = async (req, res) => {
    try {
        const ticketType = await TicketType.findById(req.params.id)
            .populate('customForms');
        if (!ticketType) return res.status(404).json({ error: 'Ticket type not found' });
        res.json(ticketType);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
// Update a ticket type
exports.updateTicketType = async (req, res) => {
    try {
        const { createdAt, updatedAt, ...data } = req.body;
        const ticketType = await TicketType.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
        if (!ticketType) return res.status(404).json({ error: 'Ticket type not found' });
        await ticketType.populate('customForms');
        res.json(ticketType);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};
// Change ticket type status
exports.updateTicketTypeStatus = async (req, res) => {
    try {
        const { status } = req.body;
        if (!['active', 'paused', 'sold_out', 'cancelled'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status value' });
        }

        const ticketType = await TicketType.findByIdAndUpdate(
            req.params.id,
            { status, updatedAt: new Date() },
            { new: true, runValidators: true }
        ).populate('customForms');

        if (!ticketType) return res.status(404).json({ error: 'Ticket type not found' });

        res.json(ticketType);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
// Delete a ticket type
exports.deleteTicketType = async (req, res) => {
    try {
        const ticketType = await TicketType.findByIdAndDelete(req.params.id);
        if (!ticketType) return res.status(404).json({ error: 'Ticket type not found' });
        res.json({ message: 'Ticket type deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
