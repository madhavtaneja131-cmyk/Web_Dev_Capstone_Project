// Postman collection banata hai:  npm run docs   ->  docs/BookMyShow.postman_collection.json
// Postman mein Import karo. Login request chalate hi {{token}} apne aap set ho jaata hai.
const fs = require('fs');
const path = require('path');

const json = (obj) => ({ mode: 'raw', raw: JSON.stringify(obj, null, 2), options: { raw: { language: 'json' } } });
const bearer = { type: 'bearer', bearer: [{ key: 'token', value: '{{token}}', type: 'string' }] };

const saveTokens = [
  'const res = pm.response.json();',
  'if (res.token) pm.collectionVariables.set("token", res.token);',
  'if (res.refreshToken) pm.collectionVariables.set("refreshToken", res.refreshToken);',
];

const folders = [
  {
    name: 'Auth',
    items: [
      { name: 'Register (user)', method: 'POST', url: '/api/auth/register', body: { name: 'Test User', email: 'test@gmail.com', password: '123456' }, test: saveTokens },
      { name: 'Register (organizer)', method: 'POST', url: '/api/auth/register', body: { name: 'Test Organizer', email: 'org@gmail.com', password: '123456', role: 'organizer' }, test: saveTokens },
      { name: 'Login', method: 'POST', url: '/api/auth/login', body: { email: 'organizer@bookmyshow.dev', password: 'Organizer@123' }, test: saveTokens },
      { name: 'Refresh token', method: 'POST', url: '/api/auth/refresh', body: { refreshToken: '{{refreshToken}}' }, test: saveTokens },
      { name: 'Logout', method: 'POST', url: '/api/auth/logout', auth: true, body: { refreshToken: '{{refreshToken}}' } },
      { name: 'Me', method: 'GET', url: '/api/auth/me', auth: true },
      { name: 'Update profile', method: 'PUT', url: '/api/auth/me', auth: true, body: { name: 'New Name' } },
      { name: 'Auth providers', method: 'GET', url: '/api/auth/providers' },
    ],
  },
  {
    name: 'Events',
    items: [
      { name: 'List events (search + filter)', method: 'GET', url: '/api/events?search=&city=Delhi&category=Concert&sort=soonest&page=1&limit=12' },
      { name: 'Filter options', method: 'GET', url: '/api/events/meta/filters' },
      { name: 'Get event', method: 'GET', url: '/api/events/{{eventId}}' },
      { name: 'Get seat map', method: 'GET', url: '/api/events/{{eventId}}/seats' },
      { name: 'Create event (organizer)', method: 'POST', url: '/api/events', auth: true, body: { title: 'My Event', description: 'A short description of the event.', category: 'Concert', city: 'Delhi', venue: 'Main Hall', date: '2027-01-20', time: '19:00', ticketPrice: 500, totalSeats: 60 }, test: ['const res = pm.response.json();', 'if (res._id) pm.collectionVariables.set("eventId", res._id);'] },
      { name: 'Update event', method: 'PUT', url: '/api/events/{{eventId}}', auth: true, body: { title: 'My Event (updated)', description: 'A short description of the event.', category: 'Concert', city: 'Delhi', venue: 'Main Hall', date: '2027-01-20', time: '19:00', ticketPrice: 550, totalSeats: 60 } },
      { name: 'Delete event', method: 'DELETE', url: '/api/events/{{eventId}}', auth: true },
      { name: 'My events (organizer)', method: 'GET', url: '/api/events/organizer/mine', auth: true },
      { name: 'Dashboard stats (aggregation)', method: 'GET', url: '/api/events/organizer/stats', auth: true },
      { name: 'Attendees', method: 'GET', url: '/api/events/{{eventId}}/attendees', auth: true },
      { name: 'Chat history', method: 'GET', url: '/api/events/{{eventId}}/messages', auth: true },
    ],
  },
  {
    name: 'Bookings',
    items: [
      { name: 'Book seats', method: 'POST', url: '/api/bookings', auth: true, body: { eventId: '{{eventId}}', seats: ['B4', 'B5'] }, test: ['const res = pm.response.json();', 'if (res._id) pm.collectionVariables.set("bookingId", res._id);'] },
      { name: 'My bookings', method: 'GET', url: '/api/bookings/my', auth: true },
      { name: 'Get booking', method: 'GET', url: '/api/bookings/{{bookingId}}', auth: true },
      { name: 'Cancel booking', method: 'PATCH', url: '/api/bookings/{{bookingId}}/cancel', auth: true },
    ],
  },
  {
    name: 'Admin',
    items: [
      { name: 'Platform stats', method: 'GET', url: '/api/admin/stats', auth: true },
      { name: 'List users', method: 'GET', url: '/api/admin/users?search=&page=1', auth: true },
      { name: 'Change user role', method: 'PATCH', url: '/api/admin/users/{{userId}}/role', auth: true, body: { role: 'organizer' } },
      { name: 'Delete user', method: 'DELETE', url: '/api/admin/users/{{userId}}', auth: true },
    ],
  },
];

const toItem = (r) => {
  const parts = r.url.split('?');
  const pathParts = parts[0].split('/').filter(Boolean);
  const item = {
    name: r.name,
    request: {
      method: r.method,
      header: r.body ? [{ key: 'Content-Type', value: 'application/json' }] : [],
      url: {
        raw: `{{baseUrl}}${r.url}`,
        host: ['{{baseUrl}}'],
        path: pathParts,
        query: parts[1]
          ? parts[1].split('&').map((q) => ({ key: q.split('=')[0], value: q.split('=')[1] || '' }))
          : undefined,
      },
    },
  };
  if (r.auth) item.request.auth = bearer;
  if (r.body) item.request.body = json(r.body);
  if (r.test) {
    item.event = [{ listen: 'test', script: { type: 'text/javascript', exec: r.test } }];
  }
  return item;
};

const collection = {
  info: {
    name: 'BookMyShow API',
    description: 'Event and ticket booking API (Node, Express, MongoDB, Socket.IO). Run Login first; the token is saved automatically.',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  variable: [
    { key: 'baseUrl', value: 'http://localhost:5000' },
    { key: 'token', value: '' },
    { key: 'refreshToken', value: '' },
    { key: 'eventId', value: '' },
    { key: 'bookingId', value: '' },
    { key: 'userId', value: '' },
  ],
  item: folders.map((f) => ({ name: f.name, item: f.items.map(toItem) })),
};

const out = path.join(__dirname, '..', 'docs', 'BookMyShow.postman_collection.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(collection, null, 2));
console.log('Written', out);
