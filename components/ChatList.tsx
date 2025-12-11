import React from 'react';
import { Chat } from '../types';
import { Bot, User, Users } from 'lucide-react';

interface ChatListProps {
  chats: Chat[];
  activeChatId: string | null;
  onSelectChat: (id: string) => void;
}

export const ChatList: React.FC<ChatListProps> = ({ chats, activeChatId, onSelectChat }) => {
  return (
    <div className="flex-1 overflow-y-auto">
      {chats.map((chat) => (
        <div
          key={chat.id}
          onClick={() => onSelectChat(chat.id)}
          className={`flex items-center p-3 cursor-pointer transition-colors border-b border-gray-100 dark:border-gray-800 ${
            activeChatId === chat.id
              ? 'bg-gray-100 dark:bg-dark-input'
              : 'hover:bg-gray-50 dark:hover:bg-dark-header'
          }`}
        >
          <div className="relative">
            <div className="w-12 h-12 rounded-full overflow-hidden flex items-center justify-center bg-gray-200 dark:bg-gray-700">
               {chat.isAi ? (
                  <Bot size={24} className="text-primary-500" />
               ) : chat.avatar ? (
                   <img src={chat.avatar} alt={chat.name} className="w-full h-full object-cover" />
               ) : (
                   <User size={24} className="text-gray-500" />
               )}
            </div>
          </div>
          <div className="ml-3 flex-1 overflow-hidden">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold text-gray-800 dark:text-gray-100 truncate">{chat.name}</h3>
              {chat.messages.length > 0 && (
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {new Date(chat.messages[chat.messages.length - 1].timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
            </div>
            <div className="flex justify-between items-center mt-1">
              <p className="text-sm text-gray-500 dark:text-gray-400 truncate flex-1">
                {chat.typing ? (
                    <span className="text-primary-500 font-medium">Digitando...</span>
                ) : (
                    chat.messages.length > 0 ? chat.messages[chat.messages.length - 1].content : 'Inicie uma conversa'
                )}
              </p>
              {chat.unreadCount > 0 && (
                <span className="ml-2 bg-primary-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                  {chat.unreadCount}
                </span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};