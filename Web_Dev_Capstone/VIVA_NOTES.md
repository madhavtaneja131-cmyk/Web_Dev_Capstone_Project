# Viva notes (Hinglish)

Har jawab ke saath file ka naam diya hai, taaki aap code khol ke dikha sako.

## Project ke baare mein
**Ye project kya hai?** BookMyShow jaisa event ticket booking system. Attendee seat chun ke book karta hai, organizer event banata hai, admin sab manage karta hai.

**MERN kyun?** M = MongoDB (database), E = Express (server framework), R = React (frontend), N = Node.js (server chalane ke liye).

**MVC kaise follow kiya?** Model = `models/` (data ka structure), Controller = `controllers/` (logic), Route = `routes/` (URL se controller jodta hai), View = React client.

## Authentication
**Password kaise safe hai?** bcrypt se hash hota hai (`models/User.js`, `pre('save')`). Asli password kabhi database mein nahi jaata. Hash one-way hota hai.

**JWT kya hai?** Ek signed token jisme user ki id hoti hai. Login par server deta hai, client har request ke header mein bhejta hai (`Authorization: Bearer ...`). Server signature check karta hai (`middleware/authMiddleware.js`).

**Access token aur refresh token ka fark?** Access token 15 minute ka hai (chhota, kyunki chori ho jaye to nuksaan kam). Refresh token 7 din ka hai aur sirf naya access token lene ke kaam aata hai. Database mein refresh token ka SHA-256 hash rakhte hain, aur har refresh par naya token milta hai (rotation) (`utils/tokens.js`, `authController.refresh`). Client mein `api.js` ka interceptor 401 aane par ye khud kar deta hai.

**RBAC kya hai?** Role ke hisaab se access. `authorize('organizer', 'admin')` middleware (`authMiddleware.js`) check karta hai. React mein `ProtectedRoute` same kaam karta hai, lekin asli security server par hai.

**GitHub OAuth kaise chalta hai?** User ko GitHub bhejte hain (`/api/auth/github`), wahan allow karne par GitHub `code` ke saath wapas bhejta hai, server us code ko access token se badalta hai, GitHub se profile leta hai, user banata/dhoondta hai aur apna JWT deta hai. `state` parameter CSRF se bachata hai.

## Database
**Schema kyun?** Mongoose ensure karta hai ki data sahi shape mein ho (required, min, enum, match). Galat data database tak pahunchta hi nahi.

**Relationships kaise?** `Booking.user` aur `Booking.event` ObjectId references hain, `populate()` se poora data aa jaata hai.

**Index kyun?** Search/filter tez karne ke liye (`Event.js`: city, category, date par index).

**Aggregation pipeline kahan?** Organizer dashboard (`eventController.getOrganizerStats`): `$match`, `$group`, `$sum`, `$dateToString`, `$sort`. Admin stats mein `$lookup` bhi hai.

## Double booking
**Do log ek hi seat ek saath book karein to?** `bookingController.createBooking` mein ek atomic `findOneAndUpdate` hai jiski condition `bookedSeats: { $nin: seats }` hai. MongoDB ek document par ek time mein ek hi update karta hai, to sirf ek request match hoti hai, doosri ko 409 milta hai.

**Phir Socket.IO lock kyun?** Sirf user experience ke liye: seat chunte hi sabko "held" dikhti hai. Asli safety database wali hai (`utils/seatLocks.js`).

## Real time
**Socket.IO aur HTTP mein fark?** HTTP mein client maangta hai tab server jawab deta hai. Socket.IO mein connection khula rehta hai, server khud bhi client ko data bhej sakta hai (`socket/index.js`).

**Room kya hai?** Har event ka ek room (`event:<id>`). Update sirf unhi ko jaata hai jo us event ko dekh rahe hain.

**EventEmitter kahan use hua?** Booking hone par controller sirf `booking:created` event emit karta hai (`events/bookingEvents.js`). Email bhejna aur socket update alag listeners karte hain (`events/bookingListeners.js`). Isse controller chhota aur saaf rehta hai.

## Express / API
**Middleware kya hota hai?** Request aur response ke beech ka function jo `next()` call karke aage bhejta hai. Hamare: `protect`, `authorize`, `validate`, `errorHandler`, `cors`, `helmet`, rate limiter.

**Error handling?** Controller mein `throw httpError(404, '...')`, aur ek global `errorHandler` (`middleware/errorHandler.js`) sab errors ko JSON mein badal deta hai. Express 5 async errors khud pakad leta hai.

**CORS kyun?** Frontend (localhost:5173) aur backend (localhost:5000) alag origin hain. Browser default mein block karta hai, isliye server allow-list deta hai (`server.js`).

**REST kya hai?** Resource based URLs aur HTTP methods: GET (padhna), POST (banana), PUT (update), DELETE (hatana).

## Security
- Helmet (secure headers), rate limiting (brute force), CORS allow-list.
- Search mein regex escape (`utils/escapeRegex.js`), taaki koi malicious pattern se server hang na kare.
- `password` field `select: false` hai, to galti se bhi API response mein nahi jaata.
- Secrets `.env` mein hain, `.gitignore` mein `.env` hai.
- Signup se admin role nahi mil sakta.

## Deployment
**Env variables kyun?** Secrets code mein nahi rakhte. Local aur live ke liye alag values hoti hain.

**Local MongoDB live par kyun nahi chalta?** Wo sirf aapke computer par hai. Live ke liye MongoDB Atlas (cloud) use hota hai, sirf `MONGO_URI` badalna padta hai.
