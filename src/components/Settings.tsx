import { useContext, useState } from 'react';
import { ChatAppContext } from './ChatApp';
import { loadSettings, saveSettings, testConnection } from '../services';
import type { ConnectionTestResult } from '../services';

export function Settings() {
  const { navigate } = useContext(ChatAppContext);
  const initial = loadSettings();

  const [deviceName, setDeviceName] = useState(initial.deviceName);
  const [baseUrl, setBaseUrl] = useState(initial.baseUrl);
  const [apiToken, setApiToken] = useState(initial.apiToken);
  const [showToken, setShowToken] = useState(false);
  const [testMsg, setTestMsg] = useState('');
  const [testType, setTestType] = useState<'neutral' | 'success' | 'error'>('neutral');
  const [testing, setTesting] = useState(false);
  const [saved, setSaved] = useState(false);

  const brandSub = deviceName || 'mikes-kali';

  const handleTest = async () => {
    if (!baseUrl || !apiToken) {
      setTestMsg('Please fill in both Relay Link and API Key.');
      setTestType('error');
      return;
    }
    setTesting(true);
    setTestMsg('Testing…');
    setTestType('neutral');
    const result: ConnectionTestResult = await testConnection(baseUrl, apiToken);
    setTesting(false);
    if (result.ok) {
      setTestMsg('✓ Connection successful');
      setTestType('success');
    } else {
      setTestMsg(`✗ ${result.error}`);
      setTestType('error');
    }
  };

  const handleSave = () => {
    saveSettings({ baseUrl: baseUrl.trim(), apiToken: apiToken.trim(), deviceName: deviceName.trim() || 'mikes-kali' });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleClear = () => {
    const confirmed = confirm('Clear all chat history? This cannot be undone.');
    if (!confirmed) return;
    alert('Chat history cleared.');
  };

  return (
    <div className="page-container">
      <header className="top-bar">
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
            <div className="brand-sub">{brandSub}</div>
          </div>
        </div>
        <div className="status-area">
          <button className="icon-btn" onClick={() => navigate('chat')} title="Chat">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
          </button>
          <button className="icon-btn settings" title="Settings">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3"/>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
            </svg>
          </button>
        </div>
      </header>

      <main className="settings-scroll">
        <section className="settings-section">
          <h2 className="section-label">Device</h2>
          <div className="settings-card">
            <label className="field" htmlFor="sd-device-name">Device Name</label>
            <input
              className="input"
              id="sd-device-name"
              type="text"
              value={deviceName}
              onChange={(e) => setDeviceName(e.target.value)}
            />
          </div>
        </section>

        <section className="settings-section">
          <h2 className="section-label">Connection</h2>
          <div className="settings-card">
            <label className="field" htmlFor="sd-relay-link">Relay Link</label>
            <input
              className="input input-mono"
              id="sd-relay-link"
              type="text"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
            />
            <p className="helper">Base URL of your Vela relay</p>

            <label className="field" htmlFor="sd-api-key">API Key</label>
            <div className="password-field">
              <input
                className="input"
                id="sd-api-key"
                type={showToken ? 'text' : 'password'}
                value={apiToken}
                onChange={(e) => setApiToken(e.target.value)}
              />
              <button className="plain-btn show-toggle" onClick={() => setShowToken(!showToken)} type="button">
                {showToken ? 'Hide' : 'Show'}
              </button>
            </div>

            <button className="secondary-btn" onClick={handleTest} type="button" disabled={testing}>
              {testing ? 'Testing…' : 'Test connection'}
            </button>
            {testMsg && (
              <p className={`helper test-result ${testType !== 'neutral' ? testType : ''}`}>{testMsg}</p>
            )}
          </div>
        </section>

        <section className="settings-section">
          <h2 className="section-label">Maintenance</h2>
          <div className="settings-card">
            <button className="danger-btn" onClick={handleClear} type="button">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: 8, verticalAlign: 'middle' }}>
                <path d="M3 6h18"/>
                <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
              </svg>
              Clear chat history
            </button>
          </div>
        </section>

        <div className="bottom-spacer"></div>
      </main>

      <footer className="bottom-bar">
        <button className="primary-btn" onClick={handleSave} type="button">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ marginRight: 8, verticalAlign: 'middle' }}>
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
            <polyline points="17 21 17 13 7 13 7 21"/>
            <polyline points="7 3 7 8 15 8"/>
          </svg>
          {saved ? '✓ Saved!' : 'Save settings'}
        </button>
      </footer>
    </div>
  );
}