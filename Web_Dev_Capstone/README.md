# BookMyShow: Event and Ticket Booking (MERN)

Web Development III capstone. Browse shows, pick exact seats on a live seat map, book tickets, get an email, and chat with other people going. Organizers publish events and see sales. Admins manage users.

**Live demo:** _add your Vercel link here_  |  **API:** _add your Render link here_

## What it does

| Area | Features |
|---|---|
| Attendee | Search and filter events (text, city, category, date, sort, pages), seat-by-seat booking, live seat holds, booking history, cancel, print ticket, event chat |
| Organizer | Create, edit, delete events, dashboard with revenue chart (MongoDB aggregation), attendee list with CSV export |
| Admin | Platform stats, user list, change roles, delete users, manage every event |
| Security | bcrypt password hashing, JWT access token (15 min) and rotating refresh token (7 days), protected routes, role-based access (RBAC), rate limiting, Helmet, CORS allow-list, input validation |
| Real time | Socket.IO: 3-minute seat holds seen by everyone, "people viewing" counter, per-event chat |
| Integrations | GitHub OAuth login, Nodemailer or SendGrid booking emails |

### Mapping to the course

| Syllabus topic | Where |
|---|---|
| Modules, HTTP server, crypto, process | `server/server.js`, `utils/tokens.js` (crypto hashing), `models/Booking.js` (crypto booking code) |
| Express, routing, middleware, CORS, error handling | `routes/`, `middleware/`, `server.js` |
| MVC | `models/`, `controllers/`, `routes/` and the React client |
| MongoDB, Mongoose, validation, indexing, aggregation | `models/`, `controllers/eventController.js` (`getOrganizerStats`), `controllers/adminController.js` |
| JWT, bcrypt, refresh tokens, RBAC | `controllers/authController.js`, `middleware/authMiddleware.js` |
| EventEmitter | `events/bookingEvents.js` and `events/bookingListeners.js` |
| WebSockets / Socket.IO | `socket/index.js`, `client/src/pages/SeatBooking.jsx`, `components/EventChat.jsx` |
| Capstone: GitHub OAuth, Nodemailer/SendGrid, chat, deployment, API docs | `authController.js`, `utils/sendEmail.js`, `socket/`, section "Deploy" below, `server/docs/` |

## Folder structure

```
Web_Dev_Capstone/
  server/
    config/        database connection
    controllers/   auth, events, bookings, admin
    middleware/    auth (protect, authorize), validate, errorHandler
    models/        User, Event, Booking, Message
    routes/        auth, events, bookings, admin
    events/        EventEmitter and its listeners (email, live updates)
    socket/        Socket.IO server
    utils/         tokens, seats, seatLocks, email, templates
    scripts/       seed.js, generatePostman.js
    docs/          API.md and Postman collection
  client/
    src/pages/       Home, EventDetails, SeatBooking, MyBookings, dashboards ...
    src/components/  Ticket, SeatMap, EventCard, EventChat, charts ...
    src/context/     Auth and Toast providers
```

## Run it locally

You need Node 18 or newer and MongoDB running on your computer (Compass connects to it).

```bash
# 1. Server
cd server
cp .env.example .env          # Windows: copy .env.example .env
npm install
npm run seed                  # demo events, bookings and logins
npm run dev                   # http://localhost:5000

# 2. Client (new terminal)
cd client
cp .env.example .env          # Windows: copy .env.example .env
npm install
npm run dev                   # http://localhost:5173
```

Demo logins created by `npm run seed`:

| Role | Email | Password |
|---|---|---|
| Admin | admin@bookmyshow.dev | Admin@123 |
| Organizer | organizer@bookmyshow.dev | Organizer@123 |
| Attendee | user@bookmyshow.dev | User@123 |

Open the site in two browsers (or one normal and one private window), log in as different users and open the same event's seat map. Seats you click turn "held" on the other screen instantly.

## Optional: GitHub login

1. GitHub, Settings, Developer settings, OAuth Apps, New OAuth App.
2. Homepage URL: `http://localhost:5173`. Callback URL: `http://localhost:5000/api/auth/github/callback`.
3. Put the Client ID and Client Secret in `server/.env` (`GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`) and restart the server.

The "Continue with GitHub" button appears on the login page only when these are set. For the live site create a second OAuth app with your deployed URLs.

## Optional: real emails

Without any email settings, booking emails are printed in the server terminal. To send real ones set either `SENDGRID_API_KEY` or `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` (a Gmail app password works) in `server/.env`.

## Deploy

1. **Database:** MongoDB Atlas free cluster. Create a database user, allow access from anywhere in Network Access, copy the connection string.
2. **Server on Render:** New Web Service from your GitHub repo. Root directory `server`, build command `npm install`, start command `npm start`. Environment variables: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL` (your Vercel URL), `SERVER_URL` (your Render URL), plus the GitHub and email variables if you use them.
3. **Client on Vercel:** Import the repo. Root directory `client`, framework Vite. Environment variable `VITE_API_URL` = your Render URL.
4. **Demo data on Atlas (optional):** on your computer put the Atlas string in `server/.env` as `MONGO_URI`, run `npm run seed`, then switch it back.
5. Free Render services sleep after a while, so the first request can take around 30 seconds.

## API documentation

Full list in [`server/docs/API.md`](server/docs/API.md). Import `server/docs/BookMyShow.postman_collection.json` into Postman: run **Login** first and the token is saved for every other request.

## How double booking is prevented

Two layers. A temporary 3-minute hold (Socket.IO) stops two people choosing the same seat at the same time. The real guarantee is one atomic MongoDB update when booking: it only succeeds if none of the requested seats are already in `bookedSeats`. If two requests race, exactly one wins and the other gets a clear 409 message.

## Tech stack

React 18, Vite, React Router, Axios, Socket.IO client. Node.js, Express 5, MongoDB with Mongoose 9, Socket.IO, JWT, bcrypt, Nodemailer, Helmet, express-rate-limit.

## Movie features (TMDB)

Movie discovery now uses the backend `/api/movies` endpoints. Add your TMDB API key to `server/.env`:

```env
TMDB_API_KEY=your_tmdb_api_key
```

Restart the server after adding the key. The key is read only by the backend and must not be added to the Vite client environment. Movie details include TMDB videos, cast and similar titles. Signed-in users can save movies to `/watchlist` and submit one review per movie (1–10 rating).

If the TMDB key is not configured, the Movies page falls back to the included sample list and displays a setup notice. Watchlist and reviews require a signed-in user and MongoDB.
