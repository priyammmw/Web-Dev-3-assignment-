# Secure Connect and Communication Platform (Lab 4)

Node.js + Express + JWT + bcrypt + dotenv + Socket.IO + MongoDB (via mongoose).

## Setup
```bash
npm install
cp .env.example .env     # then edit JWT_SECRET and MONGO_URI
npm start
```
Needs MongoDB running locally (or an Atlas URI in `MONGO_URI`).

## API
| Method | Route | Auth | Description |
|---|---|---|---|
| POST | /api/auth/signup | – | Register (201) |
| POST | /api/auth/login | – | Returns JWT + sets `token` cookie |
| POST | /api/auth/logout | – | Clears cookie |
| POST | /api/notes | JWT | Create note |
| GET | /api/notes | JWT | List own notes |
| GET/PUT/DELETE | /api/notes/:id | JWT + owner | Read / update / delete |
| GET | /api/admin/users | JWT + admin | List users |
| DELETE | /api/admin/users/:id | JWT + admin | Delete user |
| GET | /api/admin/stats | JWT + admin | Counters from EventEmitter |

Send the token as the `token` cookie (as in the lab screenshots) or `Authorization: Bearer <token>`.

## Socket.IO events
Connect with `io({ auth: { token } })`. Client emits: `joinRoom`, `leaveRoom`, `chatMessage {room, text}`, `typing`.
Server emits: `joined`, `chatMessage`, `system`, `typing`, `error_message`.
Open http://localhost:5000 for a minimal test client.

## Admin role
Sign up with the email in `ADMIN_EMAIL` to get the `admin` role.
