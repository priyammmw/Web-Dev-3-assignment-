const jwt = require('jsonwebtoken');
const Message = require('../models/Message');
const appEvents = require('../events/appEvents');
const { extractToken } = require('../middleware/auth');

const DEFAULT_ROOM = 'general';
const ROOM_RE = /^[a-zA-Z0-9_-]{1,30}$/;

// Reject unauthenticated sockets during the handshake
function socketAuth(socket, next) {
  const token = socket.handshake.auth?.token || extractToken(socket.handshake.headers);
  if (!token) return next(new Error('No token provided'));
  try {
    socket.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    next(new Error('Invalid or expired token'));
  }
}

async function joinRoom(socket, room) {
  socket.join(room);
  console.log(`${socket.id} joined room ${room}`);

  let history = [];
  try {
    history = (await Message.find({ room }).sort({ createdAt: -1 }).limit(20)).reverse();
  } catch (err) {
    console.error('[chat] could not load history:', err.message);
  }

  socket.emit('joined', { room, history });
  socket.to(room).emit('system', { room, text: `${socket.user.username} joined ${room}` });
}

module.exports = function registerChat(io) {
  io.use(socketAuth);

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);
    joinRoom(socket, DEFAULT_ROOM);

    socket.on('joinRoom', (room) => {
      if (typeof room !== 'string' || !ROOM_RE.test(room)) {
        return socket.emit('error_message', 'Invalid room name');
      }
      joinRoom(socket, room);
    });

    socket.on('leaveRoom', (room) => {
      if (!socket.rooms.has(room)) return;
      socket.leave(room);
      socket.to(room).emit('system', { room, text: `${socket.user.username} left ${room}` });
    });

    socket.on('chatMessage', async ({ room = DEFAULT_ROOM, text } = {}) => {
      if (typeof text !== 'string' || !text.trim() || text.length > 500) {
        return socket.emit('error_message', 'Message must be 1-500 characters');
      }
      if (!socket.rooms.has(room)) {
        return socket.emit('error_message', `Join ${room} before sending messages`);
      }

      const clean = text.trim();
      try {
        const msg = await Message.create({
          room,
          user: socket.user.id,
          username: socket.user.username,
          text: clean,
        });
        console.log(`[${room}] ${socket.user.username}: ${clean}`);
        io.to(room).emit('chatMessage', {
          room,
          username: msg.username,
          text: msg.text,
          createdAt: msg.createdAt,
        });
        appEvents.emit('chat:message', { room, username: msg.username });
      } catch (err) {
        console.error('[chat] save failed:', err.message);
        socket.emit('error_message', 'Could not send message');
      }
    });

    socket.on('typing', (room) => {
      if (socket.rooms.has(room)) socket.to(room).emit('typing', { room, username: socket.user.username });
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.id}`);
    });
  });
};
