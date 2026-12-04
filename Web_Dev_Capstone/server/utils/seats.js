// Seat layout ka single source of truth.
// totalSeats se rows (A, B, C ...) aur har row mein 10 seats (A1..A10) banti hain.
const COLS = 10;
const MAX_PER_BOOKING = 8;
const MAX_TOTAL_SEATS = 500;

const rowLabel = (index) => {
  let n = index + 1;
  let label = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    label = String.fromCharCode(65 + rem) + label;
    n = Math.floor((n - 1) / 26);
  }
  return label;
};

function buildLayout(totalSeats) {
  const rows = [];
  let remaining = Number(totalSeats) || 0;
  let r = 0;
  while (remaining > 0) {
    const count = Math.min(COLS, remaining);
    const label = rowLabel(r);
    const seats = [];
    for (let c = 1; c <= count; c += 1) seats.push(`${label}${c}`);
    rows.push({ label, seats });
    remaining -= count;
    r += 1;
  }
  return { cols: COLS, rows };
}

function allSeatIds(totalSeats) {
  return buildLayout(totalSeats).rows.flatMap((row) => row.seats);
}

function isValidSeat(totalSeats, seatId) {
  return allSeatIds(totalSeats).includes(seatId);
}

module.exports = { COLS, MAX_PER_BOOKING, MAX_TOTAL_SEATS, buildLayout, allSeatIds, isValidSeat };
