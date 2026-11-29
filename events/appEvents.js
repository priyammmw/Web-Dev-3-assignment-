const EventEmitter = require('events');

// One shared emitter for the whole app
module.exports = new EventEmitter();
