const appEvents = require('./appEvents');

const stats = { signups: 0, logins: 0, notesCreated: 0, messages: 0 };

function registerListeners() {
  appEvents.on('user:registered', (user) => {
    stats.signups++;
    console.log(`[event] user:registered -> ${user.username} (${user.email})`);
  });

  appEvents.on('user:login', (user) => {
    stats.logins++;
    console.log(`[event] user:login -> ${user.email}`);
  });

  appEvents.on('note:created', (note) => {
    stats.notesCreated++;
    console.log(`[event] note:created -> "${note.title}" by ${note.owner}`);
  });

  appEvents.on('note:deleted', (note) => {
    console.log(`[event] note:deleted -> ${note._id}`);
  });

  appEvents.on('chat:message', ({ room }) => {
    stats.messages++;
    if (stats.messages % 10 === 0) {
      console.log(`[event] ${stats.messages} chat messages sent so far (latest room: ${room})`);
    }
  });
}

module.exports = { registerListeners, stats };
