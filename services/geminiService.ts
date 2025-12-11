import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { pcmToGeminiBlob, base64ToUint8Array, decodeAudioData } from "./audioUtils";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- Chatbot (Text) ---
export const sendMessageToChatbot = async (history: { role: 'user' | 'model', parts: { text: string }[] }[], newMessage: string) => {
  try {
    const chat = ai.chats.create({
      model: 'gemini-3-pro-preview',
      config: {
        systemInstruction: "Você é um assistente de chat inteligente, amigável e útil em um aplicativo de mensagens chamado ZapGenius. Responda em Português do Brasil. Seja conciso.",
      },
      history: history,
    });

    const result = await chat.sendMessageStream({ message: newMessage });
    return result;
  } catch (error) {
    console.error("Error connecting to Gemini Chat:", error);
    throw error;
  }
};

// --- Live API (Voice) ---
export class LiveVoiceClient {
  private sessionPromise: Promise<any> | null = null;
  private inputAudioContext: AudioContext | null = null;
  private outputAudioContext: AudioContext | null = null;
  private nextStartTime = 0;
  private sources = new Set<AudioBufferSourceNode>();
  
  public onAudioData: (visualLevel: number) => void = () => {};
  public onDisconnect: () => void = () => {};

  async connect() {
    this.inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
    this.outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    this.nextStartTime = this.outputAudioContext.currentTime;

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    
    this.sessionPromise = ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-09-2025',
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
        },
        systemInstruction: "Você é um assistente de voz amigável. Responda de forma curta e natural em Português.",
      },
      callbacks: {
        onopen: () => {
          console.log("Live API Connected");
          this.startInputStreaming(stream);
        },
        onmessage: (message: LiveServerMessage) => this.handleMessage(message),
        onclose: () => {
          console.log("Live API Closed");
          this.onDisconnect();
        },
        onerror: (err) => {
          console.error("Live API Error", err);
          this.onDisconnect();
        }
      }
    });
  }

  private startInputStreaming(stream: MediaStream) {
    if (!this.inputAudioContext || !this.sessionPromise) return;

    const source = this.inputAudioContext.createMediaStreamSource(stream);
    const scriptProcessor = this.inputAudioContext.createScriptProcessor(4096, 1, 1);

    scriptProcessor.onaudioprocess = (e) => {
      const inputData = e.inputBuffer.getChannelData(0);
      
      // Calculate simple volume level for visualizer
      let sum = 0;
      for (let i=0; i < inputData.length; i++) sum += inputData[i] * inputData[i];
      const rms = Math.sqrt(sum / inputData.length);
      this.onAudioData(rms);

      const pcmBlob = pcmToGeminiBlob(inputData, 16000);
      this.sessionPromise!.then((session) => {
        session.sendRealtimeInput({ media: pcmBlob });
      });
    };

    source.connect(scriptProcessor);
    scriptProcessor.connect(this.inputAudioContext.destination);
  }

  private async handleMessage(message: LiveServerMessage) {
    const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
    
    if (base64Audio && this.outputAudioContext) {
        // Visualizer kick for AI voice
        this.onAudioData(0.8); 

        const audioBuffer = await decodeAudioData(
            base64ToUint8Array(base64Audio),
            this.outputAudioContext
        );
        
        // Ensure gapless playback
        this.nextStartTime = Math.max(this.nextStartTime, this.outputAudioContext.currentTime);
        
        const source = this.outputAudioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(this.outputAudioContext.destination);
        
        source.addEventListener('ended', () => {
            this.sources.delete(source);
        });

        source.start(this.nextStartTime);
        this.nextStartTime += audioBuffer.duration;
        this.sources.add(source);
    }
  }

  disconnect() {
    // We cannot explicitly "disconnect" via the SDK smoothly yet other than closing contexts?
    // The SDK documentation suggests session.close() if available or just stopping context.
    // Assuming session object has a close method isn't explicitly documented in the provided prompt snippets
    // but the `connect` returns a sessionPromise. 
    /* 
      Actually, the prompt says "When the conversation is finished, use session.close()".
    */
    if (this.sessionPromise) {
        this.sessionPromise.then(session => session.close());
    }

    this.inputAudioContext?.close();
    this.outputAudioContext?.close();
    this.sources.forEach(s => s.stop());
    this.sources.clear();
  }
}