// Node ka EventEmitter (syllabus: Event-driven programming).
// bookingController sirf event emit karta hai; email bhejna aur socket update alag listeners karte hain.
const EventEmitter = require('events');

module.exports = new EventEmitter();
