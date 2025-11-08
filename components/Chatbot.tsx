import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, Chat } from '@google/genai';
import type { ChatMessage } from '../types';
import { BotIcon } from './icons/BotIcon';
import { UserIcon } from './icons/UserIcon';
import { SendIcon } from './icons/SendIcon';

interface ChatbotProps {
  initialMessage: string | null;
  onMessageHandled: () => void;
}

export const Chatbot: React.FC<ChatbotProps> = ({ initialMessage, onMessageHandled }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chatRef = useRef<Chat | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const aiRef = useRef<GoogleGenAI | null>(null);

  const initializeChat = useCallback(() => {
    try {
      if (!aiRef.current) {
        const API_KEY = process.env.API_KEY;
        if (!API_KEY) {
          throw new Error("API_KEY is not set");
        }
        aiRef.current = new GoogleGenAI({ apiKey: API_KEY });
      }
      chatRef.current = aiRef.current.chats.create({
        model: 'gemini-2.5-flash',
        config: {
            systemInstruction: 'You are a friendly and knowledgeable gardening assistant. Your goal is to provide helpful, concise, and encouraging advice on all things related to gardening. Keep your answers easy to understand for beginners.'
        },
      });
    } catch (e) {
      console.error(e);
      setError("Failed to initialize the chatbot. Please check your API key and refresh the page.");
    }
  }, []);
  
  useEffect(() => {
    initializeChat();
    if (messages.length === 0) {
      setMessages([{ role: 'model', content: "Hello! How can I help you with your garden today?" }]);
    }
  }, [initializeChat]);

  useEffect(() => {
    if (initialMessage) {
      initializeChat(); // Re-initialize to clear previous chat history
      setMessages([
        { role: 'model', content: "Here's the analysis of your plant. Feel free to ask me any follow-up questions!" },
        { role: 'model', content: initialMessage }
      ]);
      onMessageHandled();
    }
  }, [initialMessage, onMessageHandled, initializeChat]);


  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || !chatRef.current) return;

    const userMessage: ChatMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setError(null);

    try {
      const stream = await chatRef.current.sendMessageStream({ message: input });
      
      let modelResponse = '';
      setMessages(prev => [...prev, { role: 'model', content: '' }]);

      for await (const chunk of stream) {
        modelResponse += chunk.text;
        setMessages(prev => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1].content = modelResponse;
          return newMessages;
        });
      }

    } catch (e) {
      console.error(e);
      setError('Sorry, something went wrong. Please try again.');
      setMessages(prev => [...prev, {role: 'model', content: 'Sorry, I encountered an error. Please try again.'}]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[65vh] max-h-[700px] bg-gray-800 rounded-lg overflow-hidden">
      <div className="flex-grow p-4 overflow-y-auto bg-black">
        <div className="space-y-4">
          {messages.map((msg, index) => (
            <div key={index} className={`flex items-start gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}>
              {msg.role === 'model' && (
                <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0">
                  <BotIcon className="w-5 h-5 text-white" />
                </div>
              )}
              <div className={`px-4 py-2 rounded-2xl max-w-sm md:max-w-md lg:max-w-lg break-words ${msg.role === 'user' ? 'bg-green-600 text-white rounded-br-none' : 'bg-gray-700 text-gray-200 rounded-bl-none'}`}>
                {msg.content}
              </div>
              {msg.role === 'user' && (
                 <div className="w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center flex-shrink-0">
                  <UserIcon className="w-5 h-5 text-gray-300" />
                </div>
              )}
            </div>
          ))}
           {isLoading && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0">
                <BotIcon className="w-5 h-5 text-white" />
              </div>
              <div className="px-4 py-3 rounded-2xl bg-gray-700 text-gray-200 rounded-bl-none">
                <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></span>
                    <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-75"></span>
                    <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-150"></span>
                </div>
              </div>
            </div>
          )}
          {error && <div className="text-center text-red-400">{error}</div>}
          <div ref={messagesEndRef} />
        </div>
      </div>
      <form onSubmit={handleSubmit} className="p-4 border-t border-gray-700 bg-gray-800">
        <div className="flex items-center bg-gray-700 rounded-full">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your garden..."
            className="w-full bg-transparent p-3 pl-5 outline-none text-gray-200"
            disabled={isLoading}
          />
          <button type="submit" disabled={isLoading || !input.trim()} className="p-2 mr-2 rounded-full bg-green-600 text-white hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors">
            <SendIcon className="w-6 h-6" />
          </button>
        </div>
      </form>
    </div>
  );
};