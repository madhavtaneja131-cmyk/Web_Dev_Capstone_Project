const mongoose = require('mongoose');
const crypto = require('crypto');

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    seats: { type: [String], default: [] },
    seatsBooked: {
      type: Number,
      required: [true, 'Number of seats is required'],
      min: [1, 'At least 1 seat must be booked'],
    },
    totalAmount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['confirmed', 'cancelled'], default: 'confirmed' },
    bookingCode: { type: String, unique: true, sparse: true },
    cancelledAt: { type: Date },
    cancelReason: { type: String, default: '' },
  },
  { timestamps: true }
);

bookingSchema.index({ user: 1, createdAt: -1 });
bookingSchema.index({ event: 1, status: 1 });

// Har booking ko ek readable code milta hai (crypto module se)
bookingSchema.pre('validate', async function () {
  if (!this.bookingCode) {
    this.bookingCode = `BMS-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  }
});

module.exports = mongoose.model('Booking', bookingSchema);
