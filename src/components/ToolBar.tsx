import type { ToolCall } from '../models/chat';

interface ToolBarProps {
  toolCalls: ToolCall[];
}

const statusIcons: Record<string, string> = {
  running: '⟳',
  completed: '✓',
  failed: '✗',
};

export function ToolBar({ toolCalls }: ToolBarProps) {
  if (!toolCalls.length) return null;

  return (
    <div className="tool-bar">
      {toolCalls.map((t, i) => (
        <span key={`${t.name}-${i}`} className={`tool-chip ${t.status}`}>
          <span className="tool-icon">{statusIcons[t.status] || '•'}</span>
          <span className="tool-name">{t.name}</span>
          <span className="tool-status-label">{t.status}</span>
        </span>
      ))}
    </div>
  );
}