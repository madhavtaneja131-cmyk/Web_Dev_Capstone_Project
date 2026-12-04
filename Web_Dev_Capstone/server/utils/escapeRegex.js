// User ke search text ko regex mein daalne se pehle special characters escape karo
// (warna "(.*)+" jaisa input server ko hang kar sakta hai).
module.exports = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
