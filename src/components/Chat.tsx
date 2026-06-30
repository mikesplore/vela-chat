import React, { useCallback, useContext, useRef, useState } from 'react';
import type { AssistantChatMessage, ToolCall } from '../models/chat';
import { ChatAppContext } from './ChatApp';
import { MessageBubble } from './MessageBubble';
import { ComposeBar } from './ComposeBar';
import { sendChatMessage, loadSettings } from '../services';

const now = () => Date.now();

function generateSessionId(): string {
  let id = sessionStorage.getItem('vela_session_id');
  if (!id) {
    id = crypto.randomUUID?.() ?? `session_${now()}`;
    sessionStorage.setItem('vela_session_id', id);
  }
  return id;
}

const STORAGE_KEY = 'vela_chat_messages';

export function Chat() {
  const { navigate } = useContext(ChatAppContext);
  const [messages, setMessages] = useState<AssistantChatMessage[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.error('Failed to load messages:', e);
    }
    return [];
  });
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageIdCounter = useRef(0);

  const settings = loadSettings();
  const deviceName = settings.deviceName || 'Assistant';

  const nextId = useCallback(() => {
    return `msg_${++messageIdCounter.current}_${now()}`;
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Scroll when messages change
  React.useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Persist messages to localStorage
  React.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch (e) {
      console.error('Failed to save messages:', e);
    }
  }, [messages]);

  const updateMessage = useCallback((id: string, updater: (m: AssistantChatMessage) => AssistantChatMessage) => {
    setMessages((prev) => {
      const updated = prev.map((m) => (m.id === id ? updater(m) : m));
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {
        console.error('Failed to save messages:', e);
      }
      return updated;
    });
  }, []);

  const handleSend = useCallback(
    async (text: string) => {
      if (sending) return;

      // Add user message
      const userMsg: AssistantChatMessage = {
        id: nextId(),
        role: 'user',
        text,
        timestamp: now(),
        isStreaming: false,
        toolCalls: [],
      };
      setMessages((prev) => [...prev, userMsg]);

      // Add placeholder assistant message
      const assistantId = nextId();
      const assistantMsg: AssistantChatMessage = {
        id: assistantId,
        role: 'assistant',
        text: '',
        timestamp: now(),
        isStreaming: true,
        toolCalls: [],
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setSending(true);

      const sessionId = generateSessionId();
      const abortController = new AbortController();

      try {
        const generator = sendChatMessage(text, sessionId, abortController.signal);
        if (!generator) {
          updateMessage(assistantId, (m) => ({ ...m, text: 'No API client configured. Save your settings first.', isStreaming: false }));
          return;
        }

        let content = '';
        for await (const chunk of generator) {
          const data = chunk.data as Record<string, unknown>;

          switch (chunk.type) {
            case 'thinking':
              updateMessage(assistantId, (m) => ({ ...m, thinkingText: String(data.text ?? '') }));
              break;

            case 'content': {
              const chunkText = String(data.text ?? '');
              content += chunkText;
              updateMessage(assistantId, (m) => ({ ...m, text: content }));
              if (data.image_base64) {
                updateMessage(assistantId, (m) => ({ ...m, imagePath: `data:image/png;base64,${data.image_base64}` }));
              }
              if (data.art_url) {
                updateMessage(assistantId, (m) => ({ ...m, imagePath: String(data.art_url) }));
              }
              break;
            }

            case 'tool': {
              const tool: ToolCall = {
                name: String(data.name ?? 'unknown'),
                status: (data.status as ToolCall['status']) ?? 'running',
                result: data.result ? String(data.result) : undefined,
              };
              updateMessage(assistantId, (m) => {
                const existing = m.toolCalls || [];
                const idx = existing.findIndex((t) => t.name === tool.name);
                const updated = [...existing];
                if (idx >= 0) {
                  updated[idx] = tool;
                } else {
                  updated.push(tool);
                }
                return { ...m, toolCalls: updated };
              });
              break;
            }

            case 'screenshot':
              if (data.image_base64) {
                updateMessage(assistantId, (m) => ({ ...m, imagePath: `data:image/png;base64,${data.image_base64}` }));
              }
              break;

            case 'done':
              break;
          }
        }

        updateMessage(assistantId, (m) => ({ ...m, isStreaming: false, text: content }));
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        updateMessage(assistantId, (m) => ({ ...m, text: `Error: ${message}`, isStreaming: false }));
      } finally {
        setSending(false);
      }
    },
    [sending, nextId, updateMessage],
  );

  const handleBackToSettings = () => navigate('settings');

  return (
    <div className="chat-container">
      <header className="top-bar chat-header">
        <div className="brand">
          <div className="logo-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
              <path d="M12 2L2 7l10 5 10-5-10-5z" stroke="#00dc82" strokeWidth="2.5" strokeLinejoin="round"/>
              <path d="M2 17l10 5 10-5" stroke="#00dc82" strokeWidth="2.5" strokeLinejoin="round"/>
              <path d="M2 12l10 5 10-5" stroke="#00dc82" strokeWidth="2.5" strokeLinejoin="round"/>
            </svg>
          </div>
          <div className="brand-text">
            <div className="brand-name">Vela</div>
            <div className="brand-sub">{deviceName}</div>
          </div>
        </div>
        <div className="status-area">
          <button className="icon-btn settings" onClick={handleBackToSettings} title="Settings">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3"/>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
            </svg>
          </button>
        </div>
      </header>

      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="chat-empty">
            <div className="empty-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.3">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
            </div>
            <p className="empty-text">Start a conversation with Vela</p>
          </div>
        )}
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} />
        ))}
        <div ref={messagesEndRef} />
      </div>

      <ComposeBar onSend={handleSend} disabled={sending} />
    </div>
  );
}