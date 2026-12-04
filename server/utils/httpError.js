// Chhota helper: controller mein `throw httpError(404, 'Event not found')` likhne ke liye.
// Global errorHandler middleware isse JSON response mein badal deta hai.
module.exports = function httpError(status, message, details) {
  const err = new Error(message);
  err.status = status;
  if (details) err.details = details;
  return err;
};
