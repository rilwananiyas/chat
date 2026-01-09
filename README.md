# Realtime Personal Chat Application

A full-stack realtime chat application built with Express.js, React, Socket.io, and MongoDB.

## Features

- 🔐 User authentication (Register/Login)
- 💬 Real-time messaging with Socket.io
- 👥 User list with online/offline status
- ⌨️ Typing indicators
- 📱 Responsive design
- 🎨 Modern and beautiful UI

## Tech Stack

### Backend
- Express.js - Web framework
- Socket.io - Real-time communication
- MongoDB - Database
- Mongoose - MongoDB ODM
- JWT - Authentication
- bcryptjs - Password hashing

### Frontend
- React - UI library
- Socket.io-client - Real-time communication
- Axios - HTTP client
- React Router - Navigation

## Setup Instructions

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or MongoDB Atlas)
- npm or yarn

### Installation

1. **Clone or navigate to the project directory**
   ```bash
   cd /Users/jeyanth/Desktop/chat
   ```

2. **Configure Environment Variables**
   - Edit the `.env` file in the root directory
   - Replace `xxxxxx` with your MongoDB connection string:
   ```
   MONGODB_URI=mongodb://localhost:27017/chatapp
   # OR for MongoDB Atlas:
   # MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/chatapp
   
   PORT=5000
   JWT_SECRET=your_jwt_secret_key_change_this_in_production
   ```

3. **Install Server Dependencies**
   ```bash
   npm install
   ```

4. **Install Client Dependencies**
   ```bash
   cd client
   npm install
   cd ..
   ```

### Running the Application

#### Development Mode (Both servers simultaneously)
```bash
npm run dev
```

This will start:
- Backend server on http://localhost:5000
- Frontend React app on http://localhost:3000

#### Run Separately

**Backend only:**
```bash
npm run server
```

**Frontend only:**
```bash
npm run client
```

## Usage

1. Open http://localhost:3000 in your browser
2. Register a new account or login
3. Select a user from the list to start chatting
4. Send real-time messages with typing indicators
5. See online/offline status of users

## Project Structure

```
chat/
├── server.js              # Express server with Socket.io
├── package.json           # Server dependencies
├── .env                   # Environment variables
├── models/
│   ├── User.js           # User model
│   └── Message.js        # Message model
├── routes/
│   ├── auth.js           # Authentication routes
│   ├── messages.js       # Message routes
│   └── users.js          # User routes
├── middleware/
│   └── auth.js           # JWT authentication middleware
└── client/
    ├── package.json      # Client dependencies
    ├── public/
    └── src/
        ├── App.js        # Main App component
        ├── App.css       # Global styles
        ├── components/
        │   ├── Login.js
        │   ├── Register.js
        │   └── Chat.js
        └── services/
            ├── api.js    # API service
            └── socket.js # Socket.io service
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Users
- `GET /api/users` - Get all users (protected)
- `GET /api/users/:id` - Get user by ID (protected)

### Messages
- `GET /api/messages/:userId` - Get messages with a user (protected)
- `PUT /api/messages/read/:userId` - Mark messages as read (protected)

## Socket Events

### Client to Server
- `join` - User joins with their ID
- `send-message` - Send a message
- `typing` - Typing indicator

### Server to Client
- `receive-message` - Receive a new message
- `message-sent` - Confirmation of sent message
- `user-online` - User came online
- `user-offline` - User went offline
- `user-typing` - User is typing

## MongoDB Setup

### Local MongoDB
```bash
# Install MongoDB
# Start MongoDB service
mongod

# The app will connect to: mongodb://localhost:27017/chatapp
```

### MongoDB Atlas (Cloud)
1. Create account at https://www.mongodb.com/cloud/atlas
2. Create a new cluster
3. Get your connection string
4. Replace `xxxxxx` in `.env` with your connection string

## Security Notes

- Change `JWT_SECRET` in `.env` before deploying to production
- Use strong passwords
- Enable CORS only for trusted origins in production
- Use HTTPS in production

## Troubleshooting

- **Cannot connect to MongoDB**: Make sure MongoDB is running and the connection string in `.env` is correct
- **Port already in use**: Change the PORT in `.env` or kill the process using that port
- **Socket connection failed**: Check if the backend server is running on port 5000

## License

ISC
