// Socket.IO: live seat hold, event chat room aur "kitne log dekh rahe hain" counter.
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const Event = require('../models/Event');
const Message = require('../models/Message');
const seatLocks = require('../utils/seatLocks');
const { isValidSeat, MAX_PER_BOOKING } = require('../utils/seats');

let io;

const room = (eventId) => `event:${eventId}`;
const getIO = () => io;

function broadcastLocks(eventId) {
  if (!io) return;
  io.to(room(eventId)).emit('seats:locks', { eventId: String(eventId), locks: seatLocks.snapshot(eventId) });
}

function broadcastCount(eventId) {
  if (!io) return;
  const size = io.sockets.adapter.rooms.get(room(eventId))?.size || 0;
  io.to(room(eventId)).emit('room:count', { eventId: String(eventId), count: size });
}

function initSocket(server, allowedOrigins) {
  io = new Server(server, {
    cors: { origin: allowedOrigins, credentials: true },
  });

  // Token ho aur sahi ho to user attach karo, warna anonymous viewer (seats dekh sakta hai, lock/chat nahi)
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth && socket.handshake.auth.token;
      if (token) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('name role');
        if (user) socket.data.user = { id: String(user._id), name: user.name, role: user.role };
      }
    } catch (e) {
      // invalid/expired token: anonymous maan lo
    }
    next();
  });

  io.on('connection', (socket) => {
    socket.data.rooms = new Set();
    let lastChatAt = 0;

    socket.on('room:join', (eventId, ack) => {
      if (!mongoose.isValidObjectId(eventId)) return ack && ack({ ok: false });
      socket.join(room(eventId));
      socket.data.rooms.add(String(eventId));
      broadcastCount(eventId);
      if (ack) ack({ ok: true, locks: seatLocks.snapshot(eventId) });
    });

    socket.on('room:leave', (eventId) => {
      socket.leave(room(eventId));
      socket.data.rooms.delete(String(eventId));
      broadcastCount(eventId);
    });

    socket.on('seat:lock', async ({ eventId, seat } = {}, ack) => {
      const reply = (payload) => typeof ack === 'function' && ack(payload);
      try {
        const user = socket.data.user;
        if (!user) return reply({ ok: false, reason: 'Please log in to select seats' });
        if (!mongoose.isValidObjectId(eventId) || typeof seat !== 'string') return reply({ ok: false, reason: 'Invalid request' });

        const event = await Event.findById(eventId).select('totalSeats bookedSeats date');
        if (!event) return reply({ ok: false, reason: 'Event not found' });
        if (!isValidSeat(event.totalSeats, seat)) return reply({ ok: false, reason: 'Invalid seat' });
        if (event.bookedSeats.includes(seat)) return reply({ ok: false, reason: 'Seat already booked' });

        const alreadyMine = seatLocks.snapshot(eventId).some((l) => l.seat === seat && l.by === user.id);
        if (!alreadyMine && seatLocks.countHeldBy(eventId, user.id) >= MAX_PER_BOOKING) {
          return reply({ ok: false, reason: `You can select at most ${MAX_PER_BOOKING} seats` });
        }

        const ok = seatLocks.lock(eventId, seat, user.id, socket.id);
        if (!ok) return reply({ ok: false, reason: 'Someone else is selecting this seat' });

        broadcastLocks(eventId);
        reply({ ok: true });
      } catch (error) {
        reply({ ok: false, reason: 'Could not hold this seat' });
      }
    });

    socket.on('seat:unlock', ({ eventId, seat } = {}, ack) => {
      const user = socket.data.user;
      if (user && seatLocks.unlock(eventId, seat, user.id)) broadcastLocks(eventId);
      if (typeof ack === 'function') ack({ ok: true });
    });

    socket.on('chat:send', async ({ eventId, text } = {}, ack) => {
      const reply = (payload) => typeof ack === 'function' && ack(payload);
      try {
        const user = socket.data.user;
        if (!user) return reply({ ok: false, reason: 'Please log in to chat' });
        if (!socket.data.rooms.has(String(eventId))) return reply({ ok: false, reason: 'Join the room first' });

        const clean = String(text || '').trim().slice(0, 300);
        if (!clean) return reply({ ok: false, reason: 'Message is empty' });

        // Spam rokne ke liye simple throttle
        const now = Date.now();
        if (now - lastChatAt < 600) return reply({ ok: false, reason: 'Slow down a little' });
        lastChatAt = now;

        const message = await Message.create({
          event: eventId,
          user: user.id,
          name: user.name,
          role: user.role,
          text: clean,
        });
        io.to(room(eventId)).emit('chat:message', message.toJSON());
        reply({ ok: true });
      } catch (error) {
        reply({ ok: false, reason: 'Message could not be sent' });
      }
    });

    socket.on('disconnect', () => {
      seatLocks.releaseSocket(socket.id).forEach((eventId) => broadcastLocks(eventId));
      socket.data.rooms.forEach((eventId) => broadcastCount(eventId));
    });
  });

  // Expire ho chuke locks ko har 15 second mein saaf karke sabko batao
  const sweeper = setInterval(() => {
    seatLocks.purgeExpired().forEach((eventId) => broadcastLocks(eventId));
  }, 15000);
  sweeper.unref();

  return io;
}

module.exports = { initSocket, getIO, broadcastLocks };
