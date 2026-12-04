// Temporary seat hold (in-memory). Jab koi user seat select karta hai to 3 minute ke liye
// "hold" ho jaati hai taaki doosra user wahi seat us time select na kare.
// Final safety database ke atomic update se hoti hai (bookingController dekho).
const LOCK_MS = 3 * 60 * 1000;

// eventId -> Map(seatId -> { userId, socketId, expiresAt })
const locks = new Map();

const getMap = (eventId) => {
  const key = String(eventId);
  if (!locks.has(key)) locks.set(key, new Map());
  return locks.get(key);
};

function purgeExpired() {
  const now = Date.now();
  const changed = new Set();
  for (const [eventId, map] of locks) {
    for (const [seat, info] of map) {
      if (info.expiresAt <= now) {
        map.delete(seat);
        changed.add(eventId);
      }
    }
    if (map.size === 0) locks.delete(eventId);
  }
  return changed;
}

function snapshot(eventId) {
  purgeExpired();
  const map = locks.get(String(eventId));
  if (!map) return [];
  return [...map.entries()].map(([seat, info]) => ({
    seat,
    by: info.userId,
    expiresAt: info.expiresAt,
  }));
}

// true => lock mil gaya (ya pehle se is user ke paas tha)
function lock(eventId, seat, userId, socketId) {
  purgeExpired();
  const map = getMap(eventId);
  const existing = map.get(seat);
  if (existing && existing.userId !== String(userId)) return false;
  map.set(seat, { userId: String(userId), socketId, expiresAt: Date.now() + LOCK_MS });
  return true;
}

function unlock(eventId, seat, userId) {
  const map = locks.get(String(eventId));
  if (!map) return false;
  const existing = map.get(seat);
  if (existing && existing.userId === String(userId)) {
    map.delete(seat);
    if (map.size === 0) locks.delete(String(eventId));
    return true;
  }
  return false;
}

function countHeldBy(eventId, userId) {
  const map = locks.get(String(eventId));
  if (!map) return 0;
  let n = 0;
  for (const info of map.values()) if (info.userId === String(userId)) n += 1;
  return n;
}

// Seats jo kisi DOOSRE user ne hold ki hui hain
function heldByOthers(eventId, seats, userId) {
  purgeExpired();
  const map = locks.get(String(eventId));
  if (!map) return [];
  return seats.filter((s) => map.has(s) && map.get(s).userId !== String(userId));
}

function releaseSeats(eventId, seats) {
  const map = locks.get(String(eventId));
  if (!map) return;
  seats.forEach((s) => map.delete(s));
  if (map.size === 0) locks.delete(String(eventId));
}

// Socket disconnect hone par uske saare locks hata do. Affected eventIds return karta hai.
function releaseSocket(socketId) {
  const changed = new Set();
  for (const [eventId, map] of locks) {
    for (const [seat, info] of map) {
      if (info.socketId === socketId) {
        map.delete(seat);
        changed.add(eventId);
      }
    }
    if (map.size === 0) locks.delete(eventId);
  }
  return changed;
}

module.exports = {
  LOCK_MS,
  purgeExpired,
  snapshot,
  lock,
  unlock,
  countHeldBy,
  heldByOthers,
  releaseSeats,
  releaseSocket,
};
