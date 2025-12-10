import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

class SocketService {
  constructor() {
    this.socket = null;
  }

  connect(token) {
    this.socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket.id);
    });

    this.socket.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  joinBoard(boardId) {
    if (this.socket) {
      this.socket.emit('join-board', boardId);
    }
  }

  leaveBoard(boardId) {
    if (this.socket) {
      this.socket.emit('leave-board', boardId);
    }
  }

  // Event listeners
  onBoardUpdated(callback) {
    if (this.socket) {
      this.socket.on('board-updated', callback);
    }
  }

  onBoardDeleted(callback) {
    if (this.socket) {
      this.socket.on('board-deleted', callback);
    }
  }

  onListCreated(callback) {
    if (this.socket) {
      this.socket.on('list-created', callback);
    }
  }

  onListUpdated(callback) {
    if (this.socket) {
      this.socket.on('list-updated', callback);
    }
  }

  onListDeleted(callback) {
    if (this.socket) {
      this.socket.on('list-deleted', callback);
    }
  }

  onCardCreated(callback) {
    if (this.socket) {
      this.socket.on('card-created', callback);
    }
  }

  onCardUpdated(callback) {
    if (this.socket) {
      this.socket.on('card-updated', callback);
    }
  }

  onCardDeleted(callback) {
    if (this.socket) {
      this.socket.on('card-deleted', callback);
    }
  }

  onCommentAdded(callback) {
    if (this.socket) {
      this.socket.on('comment-added', callback);
    }
  }

  onMemberAdded(callback) {
    if (this.socket) {
      this.socket.on('member-added', callback);
    }
  }

  // Remove listeners
  off(event) {
    if (this.socket) {
      this.socket.off(event);
    }
  }
}

export default new SocketService();
