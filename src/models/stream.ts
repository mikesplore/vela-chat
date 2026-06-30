import { AssistantConfirmation } from './chat';

export type VelaStreamEvent =
  | { type: 'thinking'; text: string }
  | { type: 'content'; text: string; image_base64?: string; art_url?: string }
  | { type: 'tool_execution'; name: string; status: string; result?: any; image_base64?: string; art_url?: string }
  | { type: 'gate'; pending_action_id?: string; requires_confirmation: boolean; requires_auth: boolean; confirmation?: AssistantConfirmation; image_base64?: string; art_url?: string }
  | { type: 'screenshot'; image_base64?: string }
  | { type: 'done'; image_base64?: string; art_url?: string };

export type ImageSource =
  | { kind: 'url'; src: string }
  | { kind: 'blob'; url: string }
  | { kind: 'data'; dataUrl: string };