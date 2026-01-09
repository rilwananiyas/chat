const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: ["http://localhost:3000", "http://localhost:3001", "http://localhost:3002"],
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Middleware
app.use(cors({
  origin: ["http://localhost:3000", "http://localhost:3001", "http://localhost:3002"],
  credentials: true
}));
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI)
.then(() => console.log('MongoDB Connected Successfully'))
.catch(err => console.error('MongoDB Connection Error:', err));

// Import Routes
const authRoutes = require('./routes/auth');
const messageRoutes = require('./routes/messages');
const userRoutes = require('./routes/users');

app.use('/api/auth', authRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/users', userRoutes);

// Socket.io Connection
const users = new Map(); // Store connected users

io.on('connection', (socket) => {
  console.log('New user connected:', socket.id);

  // User joins
  socket.on('join', (userId) => {
    users.set(userId, socket.id);
    socket.userId = userId;
    io.emit('user-online', userId);
    console.log(`User ${userId} joined with socket ${socket.id}`);
  });

  // Send message
  socket.on('send-message', async (data) => {
    const { senderId, receiverId, message } = data;
    
    // Save message to database
    const Message = require('./models/Message');
    const newMessage = new Message({
      sender: senderId,
      receiver: receiverId,
      message: message,
      timestamp: new Date()
    });
    
    try {
      await newMessage.save();
      
      // Emit to receiver if online
      const receiverSocketId = users.get(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('receive-message', {
          _id: newMessage._id,
          sender: senderId,
          receiver: receiverId,
          message: message,
          timestamp: newMessage.timestamp
        });
      }
      
      // Emit back to sender for confirmation
      socket.emit('message-sent', {
        _id: newMessage._id,
        sender: senderId,
        receiver: receiverId,
        message: message,
        timestamp: newMessage.timestamp
      });
    } catch (error) {
      console.error('Error saving message:', error);
      socket.emit('message-error', { error: 'Failed to send message' });
    }
  });

  // Typing indicator
  socket.on('typing', (data) => {
    const receiverSocketId = users.get(data.receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('user-typing', {
        userId: data.senderId,
        isTyping: data.isTyping
      });
    }
  });

  // Message edited
  socket.on('message-edited', (data) => {
    const receiverSocketId = users.get(data.receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('message-edited', {
        messageId: data.messageId,
        message: data.message
      });
    }
  });

  // Message deleted for everyone
  socket.on('message-deleted-everyone', (data) => {
    const receiverSocketId = users.get(data.receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('message-deleted-everyone', {
        messageId: data.messageId
      });
    }
  });

  // User disconnects
  socket.on('disconnect', () => {
    if (socket.userId) {
      users.delete(socket.userId);
      io.emit('user-offline', socket.userId);
      console.log(`User ${socket.userId} disconnected`);
    }
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
