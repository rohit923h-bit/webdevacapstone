import User from '../models/User.js';
import { verifyAccessToken } from '../utils/tokenUtils.js';

export function setupSocketIO(io) {
  io.use(async (socket, next) => {
    try {
      const rawToken =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '');

      if (!rawToken) {
        return next(new Error('Authentication token required for socket connection'));
      }

      const decoded = verifyAccessToken(rawToken);
      if (decoded.type !== 'access') {
        return next(new Error('Invalid token type'));
      }

      const user = await User.findById(decoded.sub).select('_id name email role isActive');
      if (!user || !user.isActive) {
        return next(new Error('User not found or inactive'));
      }

      socket.user = {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      };
      return next();
    } catch {
      return next(new Error('Invalid or expired socket authentication token'));
    }
  });

  io.on('connection', (socket) => {
    const userRoom = `user:${socket.user.id}`;
    socket.join(userRoom);

    socket.emit('socket:connected', {
      userId: socket.user.id,
      role: socket.user.role,
      room: userRoom,
    });

    socket.on('disconnect', () => {
      socket.leave(userRoom);
    });
  });
}

export function emitUserNotification(io, userId, eventName, payload) {
  if (!io || !userId) return;
  io.to(`user:${userId.toString()}`).emit(eventName, payload);
}
