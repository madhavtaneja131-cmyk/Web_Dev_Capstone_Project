const User = require('../models/User');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const httpError = require('../utils/httpError');
const escapeRegex = require('../utils/escapeRegex');

// GET /api/admin/stats
exports.getStats = async (req, res) => {
  const [users, events, bookings, revenue, roles, topEvents] = await Promise.all([
    User.countDocuments(),
    Event.countDocuments(),
    Booking.countDocuments({ status: 'confirmed' }),
    Booking.aggregate([
      { $match: { status: 'confirmed' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' }, tickets: { $sum: '$seatsBooked' } } },
    ]),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Booking.aggregate([
      { $match: { status: 'confirmed' } },
      { $group: { _id: '$event', revenue: { $sum: '$totalAmount' }, tickets: { $sum: '$seatsBooked' } } },
      { $sort: { revenue: -1 } },
      { $limit: 5 },
      { $lookup: { from: 'events', localField: '_id', foreignField: '_id', as: 'event' } },
      { $unwind: '$event' },
      { $project: { _id: 1, revenue: 1, tickets: 1, title: '$event.title' } },
    ]),
  ]);

  res.json({
    users,
    events,
    bookings,
    tickets: revenue[0]?.tickets || 0,
    revenue: revenue[0]?.total || 0,
    roles: roles.reduce((acc, r) => ({ ...acc, [r._id]: r.count }), {}),
    topEvents,
  });
};

// GET /api/admin/users?search=&page=
exports.getUsers = async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = 20;
  const filter = {};
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ users, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
};

// PATCH /api/admin/users/:id/role
exports.updateUserRole = async (req, res) => {
  const { role } = req.body || {};
  if (!['user', 'organizer', 'admin'].includes(role)) throw httpError(400, 'Invalid role');
  if (req.params.id === req.user._id.toString()) throw httpError(400, 'You cannot change your own role');

  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true, runValidators: true });
  if (!user) throw httpError(404, 'User not found');
  res.json(user);
};

// DELETE /api/admin/users/:id
exports.deleteUser = async (req, res) => {
  if (req.params.id === req.user._id.toString()) throw httpError(400, 'You cannot delete your own account');
  const user = await User.findById(req.params.id);
  if (!user) throw httpError(404, 'User not found');

  const owns = await Event.countDocuments({ organizer: user._id });
  if (owns > 0) throw httpError(409, `This user organizes ${owns} event(s). Delete or reassign them first.`);

  await user.deleteOne();
  res.json({ message: 'User deleted' });
};
