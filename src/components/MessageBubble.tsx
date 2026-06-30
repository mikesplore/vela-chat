import React from 'react';
import ReactMarkdown from 'react-markdown';
import type { AssistantChatMessage } from '../models/chat';
import { ToolBar } from './ToolBar';

interface MessageBubbleProps {
  message: AssistantChatMessage;
}


export const MessageBubble = React.memo(function MessageBubble({ message: m }: MessageBubbleProps) {
  const isUser = m.role === 'user';

  return (
    <div className={`message-row ${isUser ? 'user' : 'assistant'}`}>
      {/* Tool calls - placed outside bubble */}
      {!isUser && <ToolBar toolCalls={m.toolCalls || []} />}

      <div className={`bubble ${isUser ? 'user-bubble' : 'assistant-bubble'}`}>
        {/* Thinking text */}
        {m.thinkingText && (
          <div className="bubble-thinking">
            <span className="thinking-icon">⟳</span>
            {m.thinkingText}
          </div>
        )}

        {/* Main body */}
        <div className="bubble-body">
          {m.isStreaming && !m.text ? (
            <span className="typing-indicator">
              <span className="dot"></span>
              <span className="dot"></span>
              <span className="dot"></span>
            </span>
          ) : (
            <ReactMarkdown>{m.text}</ReactMarkdown>
          )}
        </div>

        {/* Images */}
        {m.imagePath && (
          <img src={m.imagePath} alt="Screenshot" className="bubble-image" />
        )}

        {/* Confirmation card */}
        {m.confirmation && (
          <div className="confirmation-card">
            <strong>{m.confirmation.title}</strong>
            <p>{m.confirmation.description}</p>
            {m.confirmation.details.length > 0 && (
              <ul>
                {m.confirmation.details.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
});