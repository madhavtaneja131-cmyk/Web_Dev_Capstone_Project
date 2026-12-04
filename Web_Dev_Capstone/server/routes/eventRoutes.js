const express = require('express');
const {
  createEvent, getAllEvents, getEventById, updateEvent, deleteEvent,
  getFilters, getEventSeats, getEventMessages, getMyEvents, getOrganizerStats,
  getAttendees, eventRules,
} = require('../controllers/eventController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validate');

const router = express.Router();

// Public
router.get('/', getAllEvents);
router.get('/meta/filters', getFilters);

// Organizer / Admin (yeh routes '/:id' se PEHLE hone chahiye, warna "organizer" ko id samajh liya jaayega)
router.get('/organizer/mine', protect, authorize('organizer', 'admin'), getMyEvents);
router.get('/organizer/stats', protect, authorize('organizer', 'admin'), getOrganizerStats);

router.get('/:id', getEventById);
router.get('/:id/seats', getEventSeats);
router.get('/:id/messages', protect, getEventMessages);
router.get('/:id/attendees', protect, authorize('organizer', 'admin'), getAttendees);

router.post('/', protect, authorize('organizer', 'admin'), validate(eventRules), createEvent);
router.put('/:id', protect, authorize('organizer', 'admin'), validate(eventRules), updateEvent);
router.delete('/:id', protect, authorize('organizer', 'admin'), deleteEvent);

module.exports = router;
