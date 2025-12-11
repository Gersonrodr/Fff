import React, { useState, useEffect, useRef } from 'react';
import { Chat, Message, MessageType } from '../types';
import { Send, Image as ImageIcon, Mic, MoreVertical, Phone, Video, Smile, Paperclip } from 'lucide-react';
import { sendMessageToChatbot } from '../services/geminiService';
import { LiveVoiceModal } from './LiveVoiceModal';
import { GenerateContentResponse } from '@google/genai';

interface ChatAreaProps {
  chat: Chat;
  onSendMessage: (chatId: string, content: string, type: MessageType) => void;
  currentUserId: string;
}

export const ChatArea: React.FC<ChatAreaProps> = ({ chat, onSendMessage, currentUserId }) => {
  const [inputText, setInputText] = useState('');
  const [isLiveOpen, setIsLiveOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chat.messages]);

  const handleSend = async () => {
    if (!inputText.trim()) return;

    const text = inputText;
    setInputText(''); // Clear immediately for UX
    onSendMessage(chat.id, text, 'text');

    if (chat.isAi) {
      // Format history for Gemini
      const history = chat.messages.map(m => ({
        role: m.senderId === currentUserId ? 'user' as const : 'model' as const,
        parts: [{ text: m.content }]
      }));

      // Add the message we just sent to history as well (conceptually handled by parent, but ensure history is up to date)
      // Actually, onSendMessage updates parent state, but it might take a render cycle. 
      // We'll trust the component re-render or pass updated history.
      
      // Let's create a temporary optimistic update logic in App.tsx, but here we trigger the API.
      // We need a way to stream back chunks to the parent.
      
      // For simplicity in this demo, we'll call the service and stream updates via a callback prop 
      // or handle it here if we had a "setMessages" prop, but "onSendMessage" implies parent control.
      
      // Better approach for this architecture: 
      // We fire a specific event for AI request, or let the parent handle the AI logic via useEffect on messages.
      // However, to keep it contained, let's assume the parent handles the "AI is typing" state and response.
      // SEE APP.TSX for the AI response logic.
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        const type: MessageType = file.type.startsWith('image/') ? 'image' : 
                                  file.type.startsWith('video/') ? 'video' : 'text';
        
        // In a real app, upload to storage. Here, create a local object URL.
        const url = URL.createObjectURL(file);
        onSendMessage(chat.id, url, type);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#efeae2] dark:bg-[#0b141a]">
      {/* Header */}
      <div className="h-16 px-4 bg-gray-100 dark:bg-dark-header flex items-center justify-between border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center">
          <div className="w-10 h-10 rounded-full overflow-hidden mr-3">
             <img src={chat.avatar || `https://picsum.photos/seed/${chat.id}/200`} alt={chat.name} className="w-full h-full object-cover"/>
          </div>
          <div>
            <h2 className="font-semibold text-gray-800 dark:text-gray-100">{chat.name}</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {chat.isAi ? 'Assistente Inteligente' : chat.typing ? 'digitando...' : 'online'}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-4 text-gray-600 dark:text-gray-300">
          {chat.isAi && (
            <button 
                onClick={() => setIsLiveOpen(true)}
                className="p-2 bg-primary-600/10 hover:bg-primary-600/20 text-primary-600 rounded-full transition-colors"
                title="Conversa de Voz ao Vivo"
            >
                <Mic size={20} />
            </button>
          )}
          {!chat.isAi && (
            <>
                <button className="hover:text-primary-600"><Video size={20} /></button>
                <button className="hover:text-primary-600"><Phone size={20} /></button>
            </>
          )}
          <button className="hover:text-primary-600"><MoreVertical size={20} /></button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-opacity-10 bg-[url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png')] dark:bg-[url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png')] bg-contain">
        {chat.messages.map((msg) => {
          const isMe = msg.senderId === currentUserId;
          return (
            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div 
                className={`max-w-[70%] p-3 rounded-lg shadow-sm ${
                  isMe 
                    ? 'bg-primary-600 text-white rounded-tr-none' 
                    : 'bg-white dark:bg-dark-panel text-gray-800 dark:text-gray-100 rounded-tl-none'
                }`}
              >
                {/* Content Rendering */}
                {msg.type === 'text' && <p className="whitespace-pre-wrap">{msg.content}</p>}
                
                {msg.type === 'image' && (
                    <div className="mb-1 rounded-lg overflow-hidden">
                        <img src={msg.content} alt="Attachment" className="max-w-full h-auto" />
                    </div>
                )}
                
                {msg.type === 'video' && (
                    <div className="mb-1 rounded-lg overflow-hidden">
                        <video src={msg.content} controls className="max-w-full h-auto" />
                    </div>
                )}

                <div className={`text-[10px] text-right mt-1 ${isMe ? 'text-primary-100' : 'text-gray-400'}`}>
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-3 bg-gray-100 dark:bg-dark-header flex items-center space-x-2">
        <button className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
          <Smile size={24} />
        </button>
        <button 
            onClick={() => fileInputRef.current?.click()}
            className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <Paperclip size={24} />
        </button>
        <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="image/*,video/*"
            onChange={handleFileSelect}
        />
        
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Escreva uma mensagem..."
          className="flex-1 p-3 rounded-lg border-none focus:ring-0 bg-white dark:bg-dark-input text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 shadow-sm"
        />
        
        {inputText.trim() ? (
           <button 
             onClick={handleSend}
             className="p-3 bg-primary-600 text-white rounded-full hover:bg-primary-700 transition-colors shadow-sm"
           >
             <Send size={20} />
           </button>
        ) : (
           <button className="p-3 text-gray-500 hover:bg-black/5 rounded-full dark:text-gray-400">
             <Mic size={24} />
           </button>
        )}
      </div>

      <LiveVoiceModal isOpen={isLiveOpen} onClose={() => setIsLiveOpen(false)} />
    </div>
  );
};