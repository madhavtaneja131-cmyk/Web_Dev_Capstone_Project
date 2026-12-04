const mongoose = require('mongoose');

const CATEGORIES = ['Movie', 'Concert', 'Sports', 'Comedy', 'Theater', 'Other'];

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: [120, 'Title can be at most 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [2000, 'Description can be at most 2000 characters'],
    },
    category: { type: String, enum: CATEGORIES, default: 'Movie' },
    language: { type: String, trim: true, default: '' },
    duration: { type: Number, min: 0, default: 0 }, // minutes
    venue: { type: String, required: [true, 'Venue is required'], trim: true },
    city: { type: String, required: [true, 'City is required'], trim: true },
    date: { type: Date, required: [true, 'Event date is required'] },
    time: {
      type: String,
      required: [true, 'Event time is required'],
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be in HH:MM format'],
    },
    ticketPrice: {
      type: Number,
      required: [true, 'Ticket price is required'],
      min: [0, 'Ticket price cannot be negative'],
    },
    totalSeats: {
      type: Number,
      required: [true, 'Total seats are required'],
      min: [1, 'There must be at least 1 seat'],
      max: [500, 'At most 500 seats are supported'],
      validate: { validator: Number.isInteger, message: 'Total seats must be a whole number' },
    },
    availableSeats: { type: Number },
    // Booked seat ids, jaise ["A1","A2"]. Double booking rokne ke liye atomic update isi par chalta hai.
    bookedSeats: { type: [String], default: [] },
    posterUrl: {
      type: String,
      default: '',
      trim: true,
      match: [/^$|^https?:\/\/.+/i, 'Poster must be a valid http(s) URL'],
    },
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

eventSchema.virtual('soldSeats').get(function () {
  return this.totalSeats - (this.availableSeats ?? this.totalSeats);
});

// Search/filter fast karne ke liye indexes (syllabus: Indexing)
eventSchema.index({ city: 1, category: 1, date: 1 });
eventSchema.index({ organizer: 1, date: -1 });
eventSchema.index({ date: 1 });

// Naya event banne par availableSeats = totalSeats
eventSchema.pre('validate', async function () {
  if (this.isNew && (this.availableSeats === undefined || this.availableSeats === null)) {
    this.availableSeats = this.totalSeats;
  }
});

const Event = mongoose.model('Event', eventSchema);
Event.CATEGORIES = CATEGORIES;
module.exports = Event;
