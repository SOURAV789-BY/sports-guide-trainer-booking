import adminRouter from './routes/adminRoutes.js';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import jwt from 'jsonwebtoken';
import path from 'path';
import { fileURLToPath } from 'url';
import connectToDatabase from './config/db.js';
import authRoutes from './routes/auth.js';
import trainerRoutes from './routes/trainers.js';
import expertRoutes from './routes/experts.js';
import bookingRoutes from './routes/bookings.js';
import adminRoutes from './routes/admin.js';
import notificationRoutes from './routes/notifications.js';
import seedInitialData from './seed/seedData.js';
import { initReminderScheduler } from './utils/reminderScheduler.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 5000;

const httpServer = http.createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

// Map userId -> socketId for targeted notifications
const onlineUsers = new Map();

const jwtSecret = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) {
    return next(new Error('Authentication token required.'));
  }

  try {
    const decoded = jwt.verify(token, jwtSecret);
    socket.userId = decoded.userId;
    socket.userRole = decoded.role;
    next();
  } catch (error) {
    next(new Error('Invalid or expired token.'));
  }
});

io.on('connection', (socket) => {
  const userId = String(socket.userId);
  onlineUsers.set(userId, socket.id);
  console.log(`Socket connected: ${userId} (${socket.id}), onlineUsers: ${onlineUsers.size}`);

  socket.on('disconnect', () => {
    onlineUsers.delete(userId);
    console.log(`Socket disconnected: ${userId}, onlineUsers: ${onlineUsers.size}`);
  });
});

// Make io and onlineUsers available to routes via app.locals
app.locals.io = io;
app.locals.onlineUsers = onlineUsers;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.resolve(__dirname, '..', 'uploads')));

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api', adminRouter);
app.use('/api/trainers', trainerRoutes);
app.use('/api/experts', expertRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);

app.use((error, _request, response, _next) => {
  if (!error) {
    response.status(500).json({ message: 'Unknown server error.' });
    return;
  }

  if (error.message === 'Only image uploads are allowed.') {
    response.status(400).json({ message: error.message });
    return;
  }

  if (error.code === 'LIMIT_FILE_SIZE') {
    response.status(400).json({ message: 'Image size must be 5MB or less.' });
    return;
  }

  response.status(500).json({ message: error.message || 'Server error.' });
});

async function startServer() {
  try {
    await connectToDatabase();
    await seedInitialData();

    initReminderScheduler(io, onlineUsers);

    let currentPort = Number(port);
    const maxRetries = 10;

    function tryListen(attempt) {
      httpServer.listen(currentPort, () => {
        console.log(`Server listening on port ${currentPort}`);
      });

      httpServer.once('error', (error) => {
        if (error.code === 'EADDRINUSE' && attempt < maxRetries) {
          console.warn(`Port ${currentPort} is busy, trying ${currentPort + 1}...`);
          currentPort++;
          httpServer.close();
          tryListen(attempt + 1);
        } else {
          console.error('Unable to start server:', error.message);
          process.exit(1);
        }
      });
    }

    tryListen(0);
  } catch (error) {
    console.error('Unable to start server:', error.message);
    process.exit(1);
  }
}

startServer();