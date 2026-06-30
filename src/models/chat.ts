export interface ToolCall {
  name: string;
  status: 'running' | 'completed' | 'failed';
  result?: string;
}

export interface AssistantConfirmation {
  title: string;
  description: string;
  actionType: string;
  details: string[];
  promptText: string;
  expiresInSeconds?: number;
  requiresAuth: boolean;
}

export interface AssistantChatMessage {
  id: string; // UUID
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;

  // Content & Media
  imagePath?: string;   // Local path or URL
  artUrl?: string;      // URL for generated art

  // Assistant States
  thinkingText?: string; // Content from 'Thinking' events
  isStreaming: boolean;

  // Tool Executions
  toolCalls: ToolCall[];

  // Action/Confirmation Logic
  confirmation?: AssistantConfirmation;
  pendingActionId?: string;
  isPinRequired?: boolean;
}