import React, { useState } from 'react';

export type Screen = 'settings' | 'chat';

interface ChatAppContextValue {
  navigate: (screen: Screen) => void;
}

export const ChatAppContext = React.createContext<ChatAppContextValue>({
  navigate: () => {},
});

export function ChatApp() {
  const [screen, setScreen] = useState<Screen>('settings');

  const navigate = (s: Screen) => setScreen(s);

  return (
    <ChatAppContext.Provider value={{ navigate }}>
      <div className="app-shell">
        {screen === 'settings' && (
          <React.Suspense fallback={null}>
            <SettingsScreen />
          </React.Suspense>
        )}
        {screen === 'chat' && (
          <React.Suspense fallback={null}>
            <ChatScreen />
          </React.Suspense>
        )}
      </div>
    </ChatAppContext.Provider>
  );
}

// Lazy-loaded screens
const SettingsScreen = React.lazy(() =>
  import('./Settings').then((m) => ({ default: m.Settings })),
);

const ChatScreen = React.lazy(() =>
  import('./Chat').then((m) => ({ default: m.Chat })),
);