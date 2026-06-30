import React from 'react';

interface ComposeBarProps {
  onSend: (text: string) => void;
  disabled?: boolean;
}

export function ComposeBar({ onSend, disabled }: ComposeBarProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleSend = () => {
    const input = inputRef.current;
    if (!input || disabled) return;
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    onSend(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="compose-area">
      <div className="compose-input-wrap">
        <input
          ref={inputRef}
          className="compose-input"
          type="text"
          placeholder="Message Vela…"
          onKeyDown={handleKeyDown}
          disabled={disabled}
        />
        <button className="send-btn" onClick={handleSend} type="button" title="Send" disabled={disabled}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M22 2L11 13"/>
            <path d="M22 2l-7 20-4-9-9-4z"/>
          </svg>
        </button>
      </div>
    </div>
  );
}