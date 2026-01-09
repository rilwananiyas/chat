import { io } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:5005';

let socket = null;

export const initializeSocket = () => {
  socket = io(SOCKET_URL);
  return socket;
};

export const getSocket = () => {
  if (!socket) {
    socket = initializeSocket();
  }
  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
