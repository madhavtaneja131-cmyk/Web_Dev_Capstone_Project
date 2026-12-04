# BookMyShow API reference

Base URL (local): `http://localhost:5000`. All bodies are JSON.
Protected routes need `Authorization: Bearer <accessToken>`.
Errors always look like `{ "message": "...", "errors": ["..."] }`.

A ready-to-import Postman collection is in `docs/BookMyShow.postman_collection.json`.

## Auth `/api/auth`

| Method | Path | Access | Body / notes |
|---|---|---|---|
| POST | `/register` | Public | `name, email, password, role?` (`user` or `organizer`). Returns user + `token` + `refreshToken` |
| POST | `/login` | Public | `email, password` |
| POST | `/refresh` | Public | `refreshToken`. Returns a new pair (old refresh token stops working) |
| POST | `/logout` | Login | `refreshToken` |
| GET | `/me` | Login | Current user |
| PUT | `/me` | Login | `name?, currentPassword?, newPassword?` |
| GET | `/providers` | Public | `{ github: true/false }` |
| GET | `/github` | Public | Redirects to GitHub login |
| GET | `/github/callback` | Public | GitHub redirects here, then to `CLIENT_URL/oauth/success#token=...` |

Access token lives 15 minutes, refresh token 7 days. A 401 with `code: "TOKEN_EXPIRED"` means: call `/refresh`.

## Events `/api/events`

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/` | Public | Query: `search, city, category, from, to, minPrice, maxPrice, sort (soonest/newest/price_low/price_high), page, limit, includePast`. Returns `{ events, total, page, pages }` |
| GET | `/meta/filters` | Public | `{ cities, categories }` |
| GET | `/:id` | Public | Single event |
| GET | `/:id/seats` | Public | `{ layout, booked, locks, availableSeats, ticketPrice, maxPerBooking }` |
| GET | `/:id/messages` | Login | Last 50 chat messages |
| POST | `/` | Organizer, Admin | `title, description, category, city, venue, date, time (HH:MM), ticketPrice, totalSeats (1..500), language?, duration?, posterUrl?` |
| PUT | `/:id` | Owner or Admin | Same body as create |
| DELETE | `/:id` | Owner or Admin | Cancels confirmed bookings, emails the buyers, deletes the event |
| GET | `/organizer/mine` | Organizer, Admin | Own events with tickets sold and revenue |
| GET | `/organizer/stats` | Organizer, Admin | Aggregation: totals, revenue per event, last 14 days |
| GET | `/:id/attendees` | Owner or Admin | Confirmed bookings with user name and seats |

## Bookings `/api/bookings`

| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/` | Login | `eventId, seats: ["A1","A2"]` (max 8). Old style `seatsBooked: 2` still works and auto-picks seats |
| GET | `/my` | Login | Own bookings, newest first |
| GET | `/:id` | Owner or Admin | One booking |
| PATCH | `/:id/cancel` | Owner or Admin | Frees the seats, sends email |

Double booking is blocked by one atomic MongoDB update (`bookedSeats: { $nin: seats }`). If two people send the same seat at once, one gets `409`.

## Admin `/api/admin` (admin only)

| Method | Path | Notes |
|---|---|---|
| GET | `/stats` | Users, events, bookings, revenue, top events |
| GET | `/users` | `search, page` |
| PATCH | `/users/:id/role` | `role` = `user`, `organizer`, `admin` |
| DELETE | `/users/:id` | Blocked if the user still organizes events |

## Socket.IO

Connect with `io(SERVER_URL, { auth: { token } })`. Token is optional (viewers can watch seats without logging in).

| Client sends | Payload | Meaning |
|---|---|---|
| `room:join` | `eventId`, ack `{ ok, locks }` | Start receiving live updates |
| `room:leave` | `eventId` | Stop |
| `seat:lock` | `{ eventId, seat }`, ack `{ ok, reason }` | Hold a seat for 3 minutes |
| `seat:unlock` | `{ eventId, seat }` | Release it |
| `chat:send` | `{ eventId, text }`, ack `{ ok, reason }` | Send chat message (login needed) |

| Server sends | Payload |
|---|---|
| `seats:locks` | `{ eventId, locks: [{ seat, by, expiresAt }] }` |
| `seats:booked` | `{ eventId, seats, availableSeats }` |
| `seats:released` | `{ eventId, seats, availableSeats }` |
| `chat:message` | Message object |
| `room:count` | `{ eventId, count }` |
