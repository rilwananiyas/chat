# Chat Application - Complete Setup Guide

## ✅ All Fixed Issues:

1. **MongoDB ObjectId** - Updated to use `new mongoose.Types.ObjectId()`
2. **Socket.io Events** - Added handlers for edit and delete messages
3. **Message Context Menu** - Multiple access methods:
   - Right-click (Desktop)
   - Hover menu button (⋮)
   - Long-press (Mobile)
4. **Avatar System** - Using ui-avatars.com with username initials
5. **Real-time Updates** - All features work instantly
6. **CORS Configuration** - Supports multiple ports

## 🚀 Quick Start

### 1. Install Dependencies

```bash
# Root directory (server)
cd /Users/jeyanth/Desktop/chat
npm install

# Client directory
cd client
npm install
cd ..
```

### 2. Configure Environment

The `.env` file is already configured with:
```
MONGODB_URI=mongodb+srv://Jeyanth:Jeyanth@atlascluster.jootpmm.mongodb.net/chatapp
PORT=5001
JWT_SECRET=your_jwt_secret_key_change_this_in_production
```

### 3. Start the Application

**Option A: Start both servers together**
```bash
npm run dev
```

**Option B: Start separately**

Terminal 1 (Backend):
```bash
npm run server
```

Terminal 2 (Frontend):
```bash
npm run client
```

**Option C: Manual start**

Terminal 1:
```bash
node server.js
```

Terminal 2:
```bash
cd client && npm start
```

### 4. Access the Application

- **Frontend:** http://localhost:3002 (or port shown in terminal)
- **Backend:** http://localhost:5001

## 📱 Features

### ✅ Implemented Features:

1. **User Authentication**
   - Register with username, email, password
   - Login with email and password
   - JWT token-based auth
   - Auto-generated avatars with user initials

2. **Real-time Messaging**
   - Send/receive messages instantly
   - Socket.io for real-time updates
   - Typing indicators
   - Message timestamps

3. **Message Management**
   - ✏️ **Edit messages** - Right-click or click ⋮ button → Edit
   - 🗑️ **Delete for everyone** - Removes for both users (48-hour limit)
   - 🚮 **Delete for me** - Removes from your view only
   - Multiple access methods:
     - Right-click on desktop
     - Hover and click ⋮ button
     - Long-press on mobile (500ms)

4. **Unread Message Counter**
   - Red badge showing unread count
   - Updates in real-time
   - Clears when conversation opened

5. **Online Status**
   - Green dot for online users
   - Gray dot for offline users
   - Real-time status updates

6. **User Interface**
   - Modern purple gradient theme
   - Responsive design (mobile & desktop)
   - Message bubbles (sent/received)
   - Avatar images
   - Smooth animations

## 🎯 How to Use

### Registration & Login
1. Open http://localhost:3002
2. Click "Register" to create account
3. Fill in username, email, password
4. Auto-login after registration

### Sending Messages
1. Select a user from left sidebar
2. Type message in input box
3. Press Enter or click "Send"
4. Message appears instantly on both sides

### Editing Messages
**Desktop:**
- Right-click on your message → "Edit"
- Or hover and click ⋮ button → "Edit"

**Mobile:**
- Long-press your message → "Edit"
- Or tap ⋮ button → "Edit"

Then modify text and click "Update"

### Deleting Messages

**Delete for Everyone:**
- Right-click your message → "Delete for Everyone"
- Only works within 48 hours
- Shows "This message was deleted"

**Delete for Me:**
- Right-click any message → "Delete for Me"
- Removes from your view only

### Viewing Online Status
- Green dot = User is online
- Gray dot = User is offline
- Updates automatically

## 🔧 Troubleshooting

### Port Already in Use

If you see `EADDRINUSE: address already in use :::5001`:

```bash
# Find and kill the process
lsof -ti:5001 | xargs kill -9

# Or use a different port in .env
PORT=5002
```

### MongoDB Connection Error

- Check your internet connection
- Verify MongoDB URI in `.env` is correct
- Ensure MongoDB Atlas allows your IP address

### Messages Not Appearing

1. Check if backend server is running (port 5001)
2. Open browser console (F12) for errors
3. Verify Socket.io connection
4. Refresh the page

### Avatar Not Loading

- Avatars use ui-avatars.com (requires internet)
- Check browser console for blocked requests
- Ensure you're connected to the internet

## 📂 Project Structure

```
chat/
├── server.js              # Main server with Socket.io
├── package.json           # Server dependencies
├── .env                   # Environment variables
├── models/
│   ├── User.js           # User schema with avatar
│   └── Message.js        # Message schema with edit/delete
├── routes/
│   ├── auth.js           # Register/Login routes
│   ├── messages.js       # Message CRUD + counts
│   └── users.js          # User list routes
├── middleware/
│   └── auth.js           # JWT authentication
└── client/
    ├── package.json      # Client dependencies
    └── src/
        ├── App.js        # Main app with routing
        ├── App.css       # All styles
        ├── components/
        │   ├── Login.js
        │   ├── Register.js
        │   └── Chat.js   # Main chat interface
        └── services/
            ├── api.js    # Axios API calls
            └── socket.js # Socket.io client
```

## 🎨 Customization

### Change Theme Colors

Edit `client/src/App.css`:
```css
/* Purple gradient - change to your colors */
background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
```

### Change Avatar Service

Edit `models/User.js`:
```javascript
default: 'https://your-avatar-service.com/...'
```

### Adjust Long-Press Duration

Edit `client/src/components/Chat.js`:
```javascript
setTimeout(() => {
  // Show context menu
}, 500); // Change 500 to your preferred ms
```

## 🔒 Security Notes

For production deployment:

1. Change `JWT_SECRET` in `.env`
2. Use HTTPS
3. Enable CORS only for your domain
4. Add rate limiting
5. Validate all inputs
6. Use environment-specific configs

## 📞 Support

If you encounter issues:
1. Check the console for errors
2. Verify all dependencies are installed
3. Ensure MongoDB is accessible
4. Check that both servers are running

## 🎉 You're All Set!

The application is ready to use with all features working:
✅ Real-time messaging
✅ Edit messages
✅ Delete messages (for me / for everyone)
✅ Unread counters
✅ Online status
✅ Multiple interaction methods
✅ Mobile-friendly

Enjoy your chat application! 💬
