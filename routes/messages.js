const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const auth = require('../middleware/auth');
const mongoose = require('mongoose');

// Get unread message counts for all conversations (must be before /:userId)
router.get('/unread/counts', auth, async (req, res) => {
  try {
    const currentUserId = req.user.id;

    // Find all unread messages where current user is the receiver
    const unreadMessages = await Message.aggregate([
      {
        $match: {
          receiver: new mongoose.Types.ObjectId(currentUserId),
          read: false
        }
      },
      {
        $group: {
          _id: '$sender',
          count: { $sum: 1 }
        }
      }
    ]);

    // Convert to object format { userId: count }
    const unreadCounts = {};
    unreadMessages.forEach(item => {
      unreadCounts[item._id.toString()] = item.count;
    });

    res.json(unreadCounts);
  } catch (error) {
    console.error('Get unread counts error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get messages between two users
router.get('/:userId', auth, async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;

    const messages = await Message.find({
      $or: [
        { sender: currentUserId, receiver: userId },
        { sender: userId, receiver: currentUserId }
      ],
      // Exclude messages deleted by current user
      deletedBy: { $ne: currentUserId }
    })
    .sort({ timestamp: 1 })
    .populate('sender', 'username avatar')
    .populate('receiver', 'username avatar');

    res.json(messages);
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Mark messages as read
router.put('/read/:userId', auth, async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;

    await Message.updateMany(
      { sender: userId, receiver: currentUserId, read: false },
      { read: true }
    );

    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Edit message
router.put('/edit/:messageId', auth, async (req, res) => {
  try {
    const { messageId } = req.params;
    const { message } = req.body;
    const currentUserId = req.user.id;

    const msg = await Message.findById(messageId);
    
    if (!msg) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Only sender can edit
    if (msg.sender.toString() !== currentUserId) {
      return res.status(403).json({ message: 'Not authorized to edit this message' });
    }

    msg.message = message;
    msg.edited = true;
    msg.editedAt = new Date();
    await msg.save();

    res.json(msg);
  } catch (error) {
    console.error('Edit message error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete message for myself
router.delete('/delete/:messageId', auth, async (req, res) => {
  try {
    const { messageId } = req.params;
    const currentUserId = req.user.id;

    const msg = await Message.findById(messageId);
    
    if (!msg) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Add current user to deletedBy array
    if (!msg.deletedBy.includes(currentUserId)) {
      msg.deletedBy.push(currentUserId);
    }

    // If both users have deleted, remove from database
    if (msg.deletedBy.length >= 2) {
      await Message.findByIdAndDelete(messageId);
      return res.json({ message: 'Message deleted permanently', permanent: true });
    }

    await msg.save();
    res.json({ message: 'Message deleted for you', permanent: false });
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete message for everyone
router.delete('/delete-everyone/:messageId', auth, async (req, res) => {
  try {
    const { messageId } = req.params;
    const currentUserId = req.user.id;

    const msg = await Message.findById(messageId);
    
    if (!msg) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Only sender can delete for everyone
    if (msg.sender.toString() !== currentUserId) {
      return res.status(403).json({ message: 'Not authorized to delete this message for everyone' });
    }

    // Check if message is within 48 hours (optional time limit)
    const messageAge = Date.now() - msg.timestamp.getTime();
    const hoursSinceMessage = messageAge / (1000 * 60 * 60);
    
    if (hoursSinceMessage > 48) {
      return res.status(400).json({ message: 'Can only delete messages within 48 hours' });
    }

    msg.deletedForEveryone = true;
    msg.message = 'This message was deleted';
    await msg.save();

    res.json(msg);
  } catch (error) {
    console.error('Delete for everyone error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
