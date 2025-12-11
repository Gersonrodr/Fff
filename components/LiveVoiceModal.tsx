import React, { useEffect, useRef, useState } from 'react';
import { X, Mic, MicOff } from 'lucide-react';
import { LiveVoiceClient } from '../services/geminiService';

interface LiveVoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LiveVoiceModal: React.FC<LiveVoiceModalProps> = ({ isOpen, onClose }) => {
  const [isConnecting, setIsConnecting] = useState(true);
  const [visualLevel, setVisualLevel] = useState(0);
  const clientRef = useRef<LiveVoiceClient | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      setIsConnecting(true);
      const client = new LiveVoiceClient();
      clientRef.current = client;

      client.onAudioData = (level) => {
        setVisualLevel(level);
      };
      
      client.onDisconnect = () => {
        onClose();
      };

      client.connect().then(() => {
        setIsConnecting(false);
      }).catch(err => {
        console.error("Failed to connect live", err);
        setIsConnecting(false);
      });

      return () => {
        client.disconnect();
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Simple visualizer style
  const scale = 1 + Math.min(visualLevel * 5, 2);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-md p-8 rounded-2xl flex flex-col items-center">
        <button 
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-white/70 hover:text-white rounded-full hover:bg-white/10"
        >
            <X size={24} />
        </button>

        <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold text-white mb-2">ZapGenius Live</h2>
            <p className="text-white/60">
                {isConnecting ? "Conectando ao Gemini..." : "Conversa de voz ativa"}
            </p>
        </div>

        <div className="relative w-48 h-48 flex items-center justify-center mb-12">
            {/* Visualizer Circles */}
            <div 
                className="absolute inset-0 bg-primary-500/30 rounded-full transition-transform duration-75"
                style={{ transform: `scale(${scale})` }}
            />
            <div 
                className="absolute inset-4 bg-primary-500/50 rounded-full transition-transform duration-100"
                style={{ transform: `scale(${scale * 0.8})` }}
            />
            <div className="relative z-10 w-32 h-32 bg-primary-600 rounded-full flex items-center justify-center shadow-lg shadow-primary-500/50">
                <Mic size={48} className="text-white" />
            </div>
        </div>

        <div className="flex gap-4">
            <button 
                onClick={onClose}
                className="bg-red-500 hover:bg-red-600 text-white px-8 py-3 rounded-full font-semibold transition-all shadow-lg"
            >
                Encerrar Chamada
            </button>
        </div>
      </div>
    </div>
  );
};