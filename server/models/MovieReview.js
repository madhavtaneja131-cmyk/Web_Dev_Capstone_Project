const mongoose = require('mongoose');
const movieReviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  movieId: { type: Number, required: true, index: true },
  userName: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 10 },
  comment: { type: String, required: true, trim: true, minlength: 3, maxlength: 1000 },
}, { timestamps: true });
movieReviewSchema.index({ user: 1, movieId: 1 }, { unique: true });
module.exports = mongoose.model('MovieReview', movieReviewSchema);
