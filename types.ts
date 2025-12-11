export interface User {
  id: string;
  name: string;
  avatar: string;
  email: string;
  status: 'online' | 'offline' | 'busy';
}

export type MessageType = 'text' | 'image' | 'audio' | 'video';

export interface Message {
  id: string;
  senderId: string;
  content: string; // Text content or URL for media
  type: MessageType;
  timestamp: Date;
  status: 'sent' | 'delivered' | 'read';
}

export interface Chat {
  id: string;
  name: string;
  avatar: string; // URL or placeholder
  isGroup: boolean;
  isAi: boolean; // True if this is the AI chatbot
  unreadCount: number;
  messages: Message[];
  participants: User[];
  typing?: boolean;
}

export interface ThemeContextType {
  isDark: boolean;
  toggleTheme: () => void;
}
