const nodemailer = require('nodemailer');

let transporter;

// SendGrid -> SMTP -> (kuch nahi) ka priority order.
// Kuch configure nahi hai to email terminal mein print ho jaata hai, app crash nahi hoti.
function getTransporter() {
  if (transporter) return transporter;

  if (process.env.SENDGRID_API_KEY) {
    transporter = nodemailer.createTransport({
      host: 'smtp.sendgrid.net',
      port: 587,
      auth: { user: 'apikey', pass: process.env.SENDGRID_API_KEY },
    });
  } else if (process.env.SMTP_HOST) {
    const port = Number(process.env.SMTP_PORT) || 587;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
  } else {
    transporter = nodemailer.createTransport({ jsonTransport: true });
  }
  return transporter;
}

const isConfigured = () => Boolean(process.env.SENDGRID_API_KEY || process.env.SMTP_HOST);

async function sendEmail({ to, subject, html, text }) {
  const from = process.env.EMAIL_FROM || '"BookMyShow" <no-reply@bookmyshow.local>';
  try {
    const info = await getTransporter().sendMail({ from, to, subject, html, text });
    if (isConfigured()) {
      console.log(`[email] sent to ${to} (${info.messageId})`);
    } else {
      console.log(`[email:dev] SMTP not configured, printing instead.\n  To: ${to}\n  Subject: ${subject}\n  ${text}`);
    }
    return true;
  } catch (error) {
    // Email fail hone se booking fail nahi honi chahiye
    console.error('[email] failed:', error.message);
    return false;
  }
}

module.exports = sendEmail;
