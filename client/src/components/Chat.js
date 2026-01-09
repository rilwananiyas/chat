import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { userAPI, messageAPI } from '../services/api';
import { getSocket, disconnectSocket } from '../services/socket';

function Chat() {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [typingUsers, setTypingUsers] = useState(new Set());
  const [unreadCounts, setUnreadCounts] = useState({});
  const [editingMessage, setEditingMessage] = useState(null);
  const [contextMenu, setContextMenu] = useState(null);
  const [longPressTimer, setLongPressTimer] = useState(null);
  const [longPressMessage, setLongPressMessage] = useState(null);
  const [showUsersList, setShowUsersList] = useState(true); // For mobile view toggle
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const socketRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user) {
      navigate('/login');
      return;
    }
    setCurrentUser(user);

    // Initialize socket
    socketRef.current = getSocket();
    socketRef.current.emit('join', user.id);

    // Fetch users
    fetchUsers();

    return () => {
      disconnectSocket();
    };
  }, [navigate]);

  // Socket listeners effect - separate to handle message updates properly
  useEffect(() => {
    if (!socketRef.current || !currentUser) return;

    const handleReceiveMessage = (message) => {
      console.log('Received message:', message);
      // Add message if it's from or to the current user
      setMessages((prev) => {
        // Check if message already exists to avoid duplicates
        const exists = prev.some(msg => msg._id === message._id);
        if (exists) return prev;
        
        // Only add if it's part of current conversation
        if (selectedUser && 
            (message.sender === selectedUser._id || message.receiver === selectedUser._id)) {
          return [...prev, message];
        }
        return prev;
      });
      
      // Update unread count if not viewing this conversation
      if (!selectedUser || message.sender !== selectedUser._id) {
        setUnreadCounts(prev => ({
          ...prev,
          [message.sender]: (prev[message.sender] || 0) + 1
        }));
      }
    };

    const handleMessageSent = (message) => {
      console.log('Message sent:', message);
      setMessages((prev) => {
        // Check if message already exists
        const exists = prev.some(msg => msg._id === message._id);
        if (!exists) {
          return [...prev, message];
        }
        return prev;
      });
    };

    const handleUserOnline = (userId) => {
      setOnlineUsers((prev) => new Set([...prev, userId]));
    };

    const handleUserOffline = (userId) => {
      setOnlineUsers((prev) => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    };

    const handleUserTyping = ({ userId, isTyping }) => {
      setTypingUsers((prev) => {
        const newSet = new Set(prev);
        if (isTyping) {
          newSet.add(userId);
        } else {
          newSet.delete(userId);
        }
        return newSet;
      });
    };

    const handleMessageEdited = ({ messageId, message: newText }) => {
      setMessages(prev => prev.map(msg => 
        msg._id === messageId 
          ? { ...msg, message: newText, edited: true }
          : msg
      ));
    };

    const handleMessageDeletedEveryone = ({ messageId }) => {
      setMessages(prev => prev.map(msg => 
        msg._id === messageId 
          ? { ...msg, message: 'This message was deleted', deletedForEveryone: true }
          : msg
      ));
    };

    // Remove old listeners
    socketRef.current.off('receive-message');
    socketRef.current.off('message-sent');
    socketRef.current.off('user-online');
    socketRef.current.off('user-offline');
    socketRef.current.off('user-typing');
    socketRef.current.off('message-edited');
    socketRef.current.off('message-deleted-everyone');

    // Add new listeners
    socketRef.current.on('receive-message', handleReceiveMessage);
    socketRef.current.on('message-sent', handleMessageSent);
    socketRef.current.on('user-online', handleUserOnline);
    socketRef.current.on('user-offline', handleUserOffline);
    socketRef.current.on('user-typing', handleUserTyping);
    socketRef.current.on('message-edited', handleMessageEdited);
    socketRef.current.on('message-deleted-everyone', handleMessageDeletedEveryone);

    return () => {
      if (socketRef.current) {
        socketRef.current.off('receive-message', handleReceiveMessage);
        socketRef.current.off('message-sent', handleMessageSent);
        socketRef.current.off('user-online', handleUserOnline);
        socketRef.current.off('user-offline', handleUserOffline);
        socketRef.current.off('user-typing', handleUserTyping);
        socketRef.current.off('message-edited', handleMessageEdited);
        socketRef.current.off('message-deleted-everyone', handleMessageDeletedEveryone);
      }
    };
  }, [selectedUser, currentUser]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (selectedUser) {
      loadMessages(selectedUser._id);
    }
  }, [selectedUser]);

  const fetchUsers = async () => {
    try {
      const response = await userAPI.getUsers();
      setUsers(response.data);
      // Fetch unread counts after getting users
      fetchUnreadCounts();
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const fetchUnreadCounts = async () => {
    try {
      const response = await messageAPI.getUnreadCounts();
      setUnreadCounts(response.data);
    } catch (error) {
      console.error('Error fetching unread counts:', error);
    }
  };

  const loadMessages = async (userId) => {
    try {
      const response = await messageAPI.getMessages(userId);
      setMessages(response.data);
      await messageAPI.markAsRead(userId);
      
      // Clear unread count for this user
      setUnreadCounts(prev => {
        const newCounts = { ...prev };
        delete newCounts[userId];
        return newCounts;
      });
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUser) return;

    if (editingMessage) {
      // Edit existing message
      handleEditMessage();
    } else {
      // Send new message
      socketRef.current.emit('send-message', {
        senderId: currentUser.id,
        receiverId: selectedUser._id,
        message: newMessage,
      });

      setNewMessage('');
      handleTyping(false);
    }
  };

  const handleEditMessage = async () => {
    try {
      const response = await messageAPI.editMessage(editingMessage._id, newMessage);
      
      // Update message in state
      setMessages(prev => prev.map(msg => 
        msg._id === editingMessage._id 
          ? { ...msg, message: response.data.message, edited: true, editedAt: response.data.editedAt }
          : msg
      ));
      
      // Emit socket event for real-time update
      socketRef.current.emit('message-edited', {
        messageId: editingMessage._id,
        message: response.data.message,
        receiverId: selectedUser._id
      });
      
      setNewMessage('');
      setEditingMessage(null);
    } catch (error) {
      console.error('Error editing message:', error);
      alert('Failed to edit message');
    }
  };

  const handleDeleteMessage = async (messageId, deleteForEveryone = false) => {
    try {
      if (deleteForEveryone) {
        await messageAPI.deleteForEveryone(messageId);
        
        // Update message in state
        setMessages(prev => prev.map(msg => 
          msg._id === messageId 
            ? { ...msg, message: 'This message was deleted', deletedForEveryone: true }
            : msg
        ));
        
        // Emit socket event
        socketRef.current.emit('message-deleted-everyone', {
          messageId,
          receiverId: selectedUser._id
        });
      } else {
        await messageAPI.deleteMessage(messageId);
        
        // Remove message from state
        setMessages(prev => prev.filter(msg => msg._id !== messageId));
      }
      
      setContextMenu(null);
    } catch (error) {
      console.error('Error deleting message:', error);
      alert(error.response?.data?.message || 'Failed to delete message');
    }
  };

  const handleMenuClick = (e, message) => {
    const senderId = message.sender?._id || message.sender;
    const isMine = senderId === currentUser.id;
    
    // Position the menu relative to the button
    const rect = e.target.getBoundingClientRect();
    const menuWidth = 200; // Approximate menu width
    const menuHeight = isMine ? 120 : 60; // Approximate menu height based on options
    
    let x = rect.left;
    let y = rect.bottom + 5;
    
    // Keep menu within viewport horizontally
    if (x + menuWidth > window.innerWidth) {
      x = window.innerWidth - menuWidth - 10;
    }
    if (x < 10) {
      x = 10;
    }
    
    // Keep menu within viewport vertically
    if (y + menuHeight > window.innerHeight) {
      y = rect.top - menuHeight - 5; // Show above the button
    }
    
    setContextMenu({
      x,
      y,
      message,
      isMine
    });
  };

  const handleRightClick = (e, message) => {
    e.preventDefault();
    const senderId = message.sender?._id || message.sender;
    const isMine = senderId === currentUser.id;
    
    const menuWidth = 200;
    const menuHeight = isMine ? 120 : 60;
    
    let x = e.clientX;
    let y = e.clientY;
    
    // Keep menu within viewport
    if (x + menuWidth > window.innerWidth) {
      x = window.innerWidth - menuWidth - 10;
    }
    if (x < 10) {
      x = 10;
    }
    if (y + menuHeight > window.innerHeight) {
      y = window.innerHeight - menuHeight - 10;
    }
    if (y < 10) {
      y = 10;
    }
    
    setContextMenu({
      x,
      y,
      message,
      isMine
    });
  };

  const handleTouchStart = (e, message) => {
    const timer = setTimeout(() => {
      const senderId = message.sender?._id || message.sender;
      const isMine = senderId === currentUser.id;
      
      const menuWidth = 200;
      const menuHeight = isMine ? 120 : 60;
      
      let x = e.touches[0].clientX;
      let y = e.touches[0].clientY;
      
      // Keep menu within viewport on mobile
      if (x + menuWidth > window.innerWidth) {
        x = window.innerWidth - menuWidth - 20;
      }
      if (x < 20) {
        x = 20;
      }
      if (y + menuHeight > window.innerHeight) {
        y = window.innerHeight - menuHeight - 20;
      }
      if (y < 20) {
        y = 20;
      }
      
      setContextMenu({
        x,
        y,
        message,
        isMine
      });
    }, 500); // 500ms long press
    
    setLongPressTimer(timer);
    setLongPressMessage(message);
  };

  const handleTouchEnd = () => {
    if (longPressTimer) {
      clearTimeout(longPressTimer);
      setLongPressTimer(null);
      setLongPressMessage(null);
    }
  };

  const handleTouchMove = () => {
    if (longPressTimer) {
      clearTimeout(longPressTimer);
      setLongPressTimer(null);
      setLongPressMessage(null);
    }
  };

  const startEditMessage = (message) => {
    setEditingMessage(message);
    setNewMessage(message.message);
    setContextMenu(null);
  };

  const cancelEdit = () => {
    setEditingMessage(null);
    setNewMessage('');
  };

  // Close context menu when clicking outside
  useEffect(() => {
    const handleClick = () => setContextMenu(null);
    if (contextMenu) {
      document.addEventListener('click', handleClick);
      return () => document.removeEventListener('click', handleClick);
    }
  }, [contextMenu]);

  const handleTyping = (isTyping) => {
    if (!selectedUser) return;

    socketRef.current.emit('typing', {
      senderId: currentUser.id,
      receiverId: selectedUser._id,
      isTyping,
    });
  };

  const handleMessageChange = (e) => {
    setNewMessage(e.target.value);

    // Clear previous timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Emit typing
    handleTyping(true);

    // Stop typing after 2 seconds of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      handleTyping(false);
    }, 2000);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    disconnectSocket();
    
    // Trigger auth change event
    window.dispatchEvent(new Event('authChange'));
    
    navigate('/login');
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="chat-container">
      <div className={`users-list ${!showUsersList ? 'hidden' : ''}`}>
        <div className="users-header">
          <h3>Chats</h3>
          <div className="current-user">
            <img src={currentUser?.avatar} alt={currentUser?.username} />
            <span>{currentUser?.username}</span>
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
        <div className="users-list-container">
          {users.map((user) => {
            const unreadCount = unreadCounts[user._id] || 0;
            return (
              <div
                key={user._id}
                className={`user-item ${selectedUser?._id === user._id ? 'active' : ''}`}
                onClick={() => {
                  setSelectedUser(user);
                  setShowUsersList(false); // Hide users list on mobile after selection
                }}
              >
                <img src={user.avatar} alt={user.username} className="user-avatar" />
                <div className="user-info">
                  <div className="user-name">{user.username}</div>
                </div>
                <div 
                  className={`online-status ${onlineUsers.has(user._id) ? '' : 'offline'}`}
                  title={onlineUsers.has(user._id) ? 'Online' : 'Offline'}
                />
                {unreadCount > 0 && (
                  <div className="unread-badge" title={`${unreadCount} unread message${unreadCount > 1 ? 's' : ''}`}>
                    {unreadCount}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="chat-area">
        {selectedUser ? (
          <>
            <div className="chat-header">
              <button 
                className="back-btn" 
                onClick={() => {
                  setShowUsersList(true);
                  setSelectedUser(null);
                }}
                title="Back to chats"
              >
                ← Back
              </button>
              <img src={selectedUser.avatar} alt={selectedUser.username} className="user-avatar" />
              <div className="chat-header-info">
                <h3>{selectedUser.username}</h3>
                {typingUsers.has(selectedUser._id) && (
                  <div className="typing-indicator">typing...</div>
                )}
              </div>
            </div>

            <div className="messages-container">
              {messages.map((msg, index) => {
                // Handle both string IDs and object IDs
                const senderId = msg.sender?._id || msg.sender;
                const isSentByMe = senderId === currentUser.id || senderId === currentUser._id;
                const isDeleted = msg.deletedForEveryone;
                
                return (
                  <div
                    key={msg._id || index}
                    className={`message ${isSentByMe ? 'sent' : 'received'} ${isDeleted ? 'deleted' : ''}`}
                    onContextMenu={(e) => !isDeleted && handleRightClick(e, msg)}
                    onTouchStart={(e) => !isDeleted && handleTouchStart(e, msg)}
                    onTouchEnd={handleTouchEnd}
                    onTouchMove={handleTouchMove}
                  >
                    <img
                      src={isSentByMe ? currentUser.avatar : selectedUser.avatar}
                      alt="avatar"
                      className="message-avatar"
                    />
                    <div className="message-content">
                      <div className="message-text">
                        {msg.message}
                        {msg.edited && !isDeleted && (
                          <span className="edited-label"> (edited)</span>
                        )}
                      </div>
                      <div className="message-time">{formatTime(msg.timestamp)}</div>
                      {!isDeleted && (
                        <button 
                          className="message-menu-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMenuClick(e, msg);
                          }}
                          title="Message options"
                        >
                          ⋮
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <form className="message-input-container" onSubmit={handleSendMessage}>
              {editingMessage && (
                <div className="editing-indicator">
                  <span>Editing message</span>
                  <button 
                    type="button" 
                    onClick={cancelEdit} 
                    className="cancel-edit"
                    title="Cancel editing"
                  >
                    ✕
                  </button>
                </div>
              )}
              <input
                type="text"
                className="message-input"
                placeholder={editingMessage ? "Edit your message..." : "Type a message..."}
                value={newMessage}
                onChange={handleMessageChange}
                title={editingMessage ? "Edit your message" : "Type a message"}
              />
              <button 
                type="submit" 
                className="send-btn" 
                disabled={!newMessage.trim()}
                title={editingMessage ? "Update message" : "Send message"}
              >
                {editingMessage ? 'Update' : 'Send'}
              </button>
            </form>
          </>
        ) : (
          <div className="no-chat-selected">
            <p>Select a user to start chatting</p>
          </div>
        )}
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <div 
          className="context-menu"
          style={{ top: contextMenu.y, left: contextMenu.x }}
        >
          {contextMenu.isMine && !contextMenu.message.deletedForEveryone && (
            <>
              <div 
                className="context-menu-item"
                onClick={() => startEditMessage(contextMenu.message)}
                title="Edit this message"
              >
                <span className="icon">✏️</span>
                <span>Edit</span>
              </div>
              <div 
                className="context-menu-item"
                onClick={() => handleDeleteMessage(contextMenu.message._id, true)}
                title="Delete this message for everyone in the chat"
              >
                <span className="icon">🗑️</span>
                <span>Delete for Everyone</span>
              </div>
            </>
          )}
          <div 
            className="context-menu-item"
            onClick={() => handleDeleteMessage(contextMenu.message._id, false)}
            title="Delete this message only for you"
          >
            <span className="icon">🚮</span>
            <span>Delete for Me</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default Chat;
