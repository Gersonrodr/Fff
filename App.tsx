import React, { useState, useEffect } from 'react';
import { User, Chat, Message, MessageType } from './types';
import { ChatList } from './components/ChatList';
import { ChatArea } from './components/ChatArea';
import { Menu, Search, Sun, Moon, LogOut, Settings } from 'lucide-react';
import { sendMessageToChatbot } from './services/geminiService';
import { GenerateContentResponse } from '@google/genai';

// Mock Data
const CURRENT_USER: User = {
  id: 'me',
  name: 'Você',
  avatar: 'https://picsum.photos/seed/me/200',
  email: 'usuario@exemplo.com',
  status: 'online',
};

const INITIAL_CHATS: Chat[] = [
  {
    id: 'ai-bot',
    name: 'Assistente IA (Gemini)',
    avatar: 'https://upload.wikimedia.org/wikipedia/commons/8/8a/Google_Gemini_logo.svg',
    isGroup: false,
    isAi: true,
    unreadCount: 0,
    messages: [
      { id: '1', senderId: 'ai', content: 'Olá! Como posso ajudar você hoje?', type: 'text', timestamp: new Date(), status: 'read' }
    ],
    participants: []
  },
  {
    id: 'group-1',
    name: 'Família ❤️',
    avatar: 'https://picsum.photos/seed/family/200',
    isGroup: true,
    isAi: false,
    unreadCount: 3,
    messages: [
        { id: 'g1', senderId: 'mom', content: 'Bom dia pessoal!', type: 'text', timestamp: new Date(Date.now() - 3600000), status: 'read' }
    ],
    participants: []
  },
  {
    id: 'u1',
    name: 'Carlos Silva',
    avatar: 'https://picsum.photos/seed/carlos/200',
    isGroup: false,
    isAi: false,
    unreadCount: 0,
    messages: [],
    participants: []
  }
];

function App() {
  const [chats, setChats] = useState<Chat[]>(INITIAL_CHATS);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false); // Simple auth toggle
  
  // Theme Toggle Effect
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const activeChat = chats.find(c => c.id === activeChatId);

  // Handle User Message
  const handleSendMessage = async (chatId: string, content: string, type: MessageType) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      senderId: CURRENT_USER.id,
      content,
      type,
      timestamp: new Date(),
      status: 'sent',
    };

    setChats(prev => prev.map(chat => {
      if (chat.id === chatId) {
        return {
          ...chat,
          messages: [...chat.messages, newMessage],
          unreadCount: 0
        };
      }
      return chat;
    }));

    // Trigger AI response if needed
    const chat = chats.find(c => c.id === chatId);
    if (chat && chat.isAi && type === 'text') {
       handleAiResponse(chat, content);
    }
  };

  // AI Response Logic
  const handleAiResponse = async (chat: Chat, userPrompt: string) => {
    // Set typing state
    setChats(prev => prev.map(c => c.id === chat.id ? { ...c, typing: true } : c));

    // Prepare history
    const history = chat.messages.map(m => ({
        role: (m.senderId === CURRENT_USER.id ? 'user' : 'model') as "user" | "model",
        parts: [{ text: m.content }]
    }));
    // Add the user's latest message which is already in state but maybe not in history pass yet if we used old state
    history.push({ role: 'user', parts: [{ text: userPrompt }] });

    try {
        const streamResult = await sendMessageToChatbot(history, userPrompt);
        
        let aiMessageId = Date.now().toString() + '-ai';
        let accumulatedText = "";

        // Create placeholder message
        setChats(prev => prev.map(c => {
            if (c.id === chat.id) {
                return {
                    ...c,
                    typing: false,
                    messages: [...c.messages, {
                        id: aiMessageId,
                        senderId: 'ai',
                        content: '',
                        type: 'text',
                        timestamp: new Date(),
                        status: 'read'
                    }]
                };
            }
            return c;
        }));

        for await (const chunk of streamResult) {
            const c = chunk as GenerateContentResponse;
            const text = c.text;
            if (text) {
                accumulatedText += text;
                setChats(prev => prev.map(c => {
                    if (c.id === chat.id) {
                        const msgs = [...c.messages];
                        const lastMsgIndex = msgs.findIndex(m => m.id === aiMessageId);
                        if (lastMsgIndex !== -1) {
                            msgs[lastMsgIndex] = { ...msgs[lastMsgIndex], content: accumulatedText };
                        }
                        return { ...c, messages: msgs };
                    }
                    return c;
                }));
            }
        }

    } catch (error) {
        console.error("AI Error:", error);
        setChats(prev => prev.map(c => c.id === chat.id ? { ...c, typing: false } : c));
    }
  };

  // Login Screen (Simulated)
  if (!isLoggedIn) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100 dark:bg-dark-bg p-4">
        <div className="bg-white dark:bg-dark-panel p-8 rounded-2xl shadow-xl w-full max-w-md text-center">
          <div className="w-20 h-20 bg-primary-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
             <span className="text-3xl font-bold text-white">ZG</span>
          </div>
          <h1 className="text-2xl font-bold mb-2 text-gray-800 dark:text-gray-100">Bem-vindo ao ZapGenius</h1>
          <p className="text-gray-500 dark:text-gray-400 mb-8">Conecte-se com segurança e inteligência.</p>
          
          <button 
            onClick={() => setIsLoggedIn(true)}
            className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors mb-3 flex items-center justify-center"
          >
            Entrar com Google
          </button>
          <button 
            onClick={() => setIsLoggedIn(true)}
            className="w-full bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-100 font-semibold py-3 px-6 rounded-lg transition-colors"
          >
            Continuar como Convidado
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <div className="w-full md:w-[400px] flex flex-col border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-dark-bg">
        {/* Sidebar Header */}
        <div className="h-16 px-4 flex items-center justify-between bg-gray-100 dark:bg-dark-header border-b border-gray-200 dark:border-gray-800">
           <div className="flex items-center">
             <img src={CURRENT_USER.avatar} alt="Profile" className="w-10 h-10 rounded-full cursor-pointer hover:opacity-80 transition-opacity" />
             <span className="ml-3 font-semibold hidden sm:block text-gray-700 dark:text-gray-200">Chats</span>
           </div>
           <div className="flex items-center space-x-3 text-gray-600 dark:text-gray-400">
              <button 
                onClick={() => setIsDarkMode(!isDarkMode)} 
                className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10"
              >
                {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              <button className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10">
                <Settings size={20} />
              </button>
              <button onClick={() => setIsLoggedIn(false)} className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-red-500">
                <LogOut size={20} />
              </button>
           </div>
        </div>

        {/* Search Bar */}
        <div className="p-3 bg-white dark:bg-dark-bg">
          <div className="relative">
            <input 
              type="text" 
              placeholder="Pesquisar ou começar nova conversa" 
              className="w-full pl-10 pr-4 py-2 rounded-lg bg-gray-100 dark:bg-dark-input text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-primary-500"
            />
            <Search className="absolute left-3 top-2.5 text-gray-500 dark:text-gray-400" size={18} />
          </div>
        </div>

        {/* Chat List */}
        <ChatList 
          chats={chats} 
          activeChatId={activeChatId} 
          onSelectChat={setActiveChatId} 
        />
      </div>

      {/* Main Chat Area */}
      <div className={`flex-1 flex flex-col bg-gray-50 dark:bg-[#0b141a] transition-all duration-300 ${!activeChatId ? 'hidden md:flex' : 'flex absolute inset-0 md:static z-10'}`}>
        {activeChatId && activeChat ? (
          <>
            <div className="md:hidden absolute top-3 left-2 z-50">
                <button onClick={() => setActiveChatId(null)} className="p-2 bg-white/80 dark:bg-black/50 rounded-full shadow text-gray-800 dark:text-white">
                    Back
                </button>
            </div>
            <ChatArea 
                chat={activeChat} 
                onSendMessage={handleSendMessage}
                currentUserId={CURRENT_USER.id}
            />
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-[#f0f2f5] dark:bg-dark-panel border-b-8 border-primary-500">
             <div className="w-64 h-64 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center mb-8 opacity-50">
                <img src="https://picsum.photos/seed/welcome/400" alt="Welcome" className="w-full h-full rounded-full object-cover opacity-80 mix-blend-overlay" />
             </div>
             <h2 className="text-3xl font-light text-gray-700 dark:text-gray-200 mb-4">ZapGenius para Web</h2>
             <p className="text-gray-500 dark:text-gray-400 max-w-md">
                Envie e receba mensagens com a inteligência do Gemini. Mantenha seu celular conectado ou use a versão beta multi-dispositivos.
             </p>
             <div className="mt-8 flex items-center space-x-2 text-gray-400 text-sm">
                <Settings size={14} />
                <span>Criptografia de ponta a ponta</span>
             </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
