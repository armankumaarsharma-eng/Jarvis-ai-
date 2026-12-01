import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  RefreshCw,
  Server,
  Shield,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type {
  DiagnosticsSnapshot,
  PlatformSettings,
  PortfolioSnapshot,
} from '../../types/trading';
import { formatDateTime, formatTimeShort } from '../../lib/formatters';

interface Props {
  diagnostics: DiagnosticsSnapshot | null;
  streamStatus: 'CONNECTED' | 'RECONNECTING' | 'DISCONNECTED';
  lastTickAt: string | null;
  onRefreshDiagnostics: () => void;
  onPortfolioRestored: (portfolio: PortfolioSnapshot) => void;
}

export const SettingsHealthView: React.FC<Props> = ({
  diagnostics,
  streamStatus,
  lastTickAt,
  onRefreshDiagnostics,
  onPortfolioRestored,
}) => {
  const [testing, setTesting] = useState(false);
  const [testingGemini, setTestingGemini] = useState(false);
  const [testResultMsg, setTestResultMsg] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [restoreMsg, setRestoreMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const settings: PlatformSettings = diagnostics?.settings ?? {
    dataModePreference: 'AUTO',
    refreshIntervalSec: 10,
    autoReconnect: true,
    preferredCryptoProvider: 'BINANCE_PUBLIC',
    preferredStocksProvider: 'YAHOO_PUBLIC',
    preferredForexProvider: 'FRANKFURTER_PUBLIC',
  };

  const updateSetting = async (patch: Partial<PlatformSettings>) => {
    setSavingSettings(true);
    try {
      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      onRefreshDiagnostics();
    } finally {
      setSavingSettings(false);
    }
  };

  const handleTestConnections = async () => {
    setTesting(true);
    setTestResultMsg('');
    try {
      const res = await fetch('/api/diagnostics/test-connections', { method: 'POST' });
      const json = await res.json();
      setTestResultMsg(`Tested Binance, Delta Exchange, CoinDCX, Forex, Gold, Stocks & Twelve Data in ${json.totalDurationMs}ms at ${formatTimeShort(json.testedAt)}.`);
      onRefreshDiagnostics();
    } catch (err) {
      setTestResultMsg(err instanceof Error ? err.message : 'Connection test failed.');
    } finally {
      setTesting(false);
    }
  };

  const handleTestGemini = async () => {
    setTestingGemini(true);
    setTestResultMsg('');
    try {
      const res = await fetch('/api/diagnostics/test-gemini', { method: 'POST' });
      const json = await res.json();
      if (json.verified) {
        setTestResultMsg(`Gemini Master AI (${json.model}) verified live in ${json.latencyMs}ms.`);
      } else {
        setTestResultMsg(`Gemini verification failed (${json.status}): ${json.error}`);
      }
      onRefreshDiagnostics();
    } catch (err) {
      setTestResultMsg(err instanceof Error ? err.message : 'Gemini test request failed.');
    } finally {
      setTestingGemini(false);
    }
  };

  const handleBackupDownload = async () => {
    const res = await fetch('/api/backup');
    const json = await res.json();
    const blob = new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trading-jarvis-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch('/api/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Restore failed.');
      if (json.portfolio) onPortfolioRestored(json.portfolio);
      onRefreshDiagnostics();
      setRestoreMsg({ type: 'success', text: 'Settings and virtual portfolio restored successfully.' });
    } catch (err) {
      setRestoreMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Invalid backup JSON file.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const freshnessSec = lastTickAt ? Math.max(0, Math.floor((Date.now() - new Date(lastTickAt).getTime()) / 1000)) : null;
  const freshnessLabel =
    freshnessSec === null ? 'Awaiting Tick' : freshnessSec < 30 ? 'FRESH' : freshnessSec < 90 ? 'AGING' : 'STALE';

  return (
    <div className="space-y-6">
      {/* Live Stream & Data Freshness Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0F1622] border border-slate-800 rounded-lg p-4">
          <div className="text-xs text-slate-400">Live Stream Transport (SSE)</div>
          <div className="mt-2 flex items-center gap-2 text-base font-semibold">
            {streamStatus === 'CONNECTED' ? (
              <>
                <Wifi className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-400">Connected</span>
              </>
            ) : (
              <>
                <WifiOff className="w-4 h-4 text-amber-400" />
                <span className="text-amber-400">{streamStatus}</span>
              </>
            )}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Auto-Reconnect: {settings.autoReconnect ? 'Enabled' : 'Disabled'}
          </div>
        </div>

        <div className="bg-[#0F1622] border border-slate-800 rounded-lg p-4">
          <div className="text-xs text-slate-400">Data Freshness</div>
          <div
            className={`mt-2 text-base font-semibold font-mono ${
              freshnessLabel === 'FRESH'
                ? 'text-emerald-400'
                : freshnessLabel === 'AGING'
                  ? 'text-amber-400'
                  : 'text-red-400'
            }`}
          >
            {freshnessLabel}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono">
            Last tick: {formatTimeShort(lastTickAt)}
          </div>
        </div>

        <div className="bg-[#0F1622] border border-slate-800 rounded-lg p-4">
          <div className="text-xs text-slate-400">Refresh Cadence</div>
          <div className="mt-2 text-base font-semibold font-mono text-slate-100">
            Every {settings.refreshIntervalSec}s
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Mode: {settings.dataModePreference === 'AUTO' ? 'Live + Demo Fallback' : 'Force Demo Only'}
          </div>
        </div>

        <div className="bg-[#0F1622] border border-slate-800 rounded-lg p-4 flex flex-col justify-between gap-2">
          <div className="text-xs text-slate-400">Live Connectivity Probes</div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTestConnections}
              disabled={testing}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
              <span>{testing ? 'Testing...' : 'Test Markets'}</span>
            </button>
            <button
              type="button"
              onClick={handleTestGemini}
              disabled={testingGemini}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap"
            >
              <span>{testingGemini ? 'Probing...' : 'Verify Gemini'}</span>
            </button>
          </div>
        </div>
      </div>

      {testResultMsg && (
        <div className="bg-[#0F1622] border border-blue-800/60 rounded-lg px-4 py-3 text-xs text-blue-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{testResultMsg}</span>
        </div>
      )}

      {/* Provider Health Table */}
      <div className="bg-[#0F1622] border border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-100">Market Data &amp; AI Provider Health</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Verified server-side connectivity across Crypto, Forex, US Stocks, Options, and Gemini AI
            </p>
          </div>
          <Server className="w-4 h-4 text-slate-400" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2.5 px-5 font-medium">Adapter</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-3 font-medium">Data Mode</th>
                <th className="py-2.5 px-3 font-medium text-right">Latency</th>
                <th className="py-2.5 px-3 font-medium">Last Success</th>
                <th className="py-2.5 px-5 font-medium">Backend Secret / Diagnostics</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {(diagnostics?.providers ?? []).map((p) => {
                const statusColor =
                  p.status === 'CONNECTED'
                    ? 'text-emerald-400'
                    : p.status === 'DEMO_FALLBACK'
                      ? 'text-amber-400'
                      : 'text-red-400';
                return (
                  <tr key={p.id} className="hover:bg-slate-800/25">
                    <td className="py-3 px-5">
                      <div className="font-semibold text-slate-100">{p.name}</div>
                      <div className="text-[11px] text-slate-500">{p.category}</div>
                    </td>
                    <td className={`py-3 px-3 font-mono font-semibold ${statusColor}`}>{p.status}</td>
                    <td className="py-3 px-3 font-mono text-slate-300">{p.mode}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-300">
                      {p.latencyMs !== null ? `${p.latencyMs}ms` : '—'}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-400">{formatDateTime(p.lastSuccessAt)}</td>
                    <td className="py-3 px-5">
                      <div className="text-slate-300 font-mono text-[11px]">
                        {p.envVarName} · {p.configuredViaEnv ? 'Configured' : 'Public / Unset'}
                      </div>
                      {p.lastError && <div className="text-[11px] text-amber-400 mt-0.5">{p.lastError}</div>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Provider Settings + Backup & Security Architecture */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Market Data Preferences */}
        <div className="lg:col-span-7 bg-[#0F1622] border border-slate-800 rounded-lg p-6 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-100">Market Data Feed Preferences</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Control live upstream adapters, refresh intervals, and automatic stream recovery
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Feed Operating Mode</label>
              <select
                value={settings.dataModePreference}
                disabled={savingSettings}
                onChange={(e) => updateSetting({ dataModePreference: e.target.value as PlatformSettings['dataModePreference'] })}
                className="w-full px-3 py-2 text-xs bg-[#090D14] border border-slate-800 rounded-md text-slate-100"
              >
                <option value="AUTO">Auto Live APIs (with labelled Demo fallback)</option>
                <option value="DEMO_ONLY">Force Demo Mode Only (Offline Simulation)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Polling &amp; Stream Refresh Interval</label>
              <select
                value={settings.refreshIntervalSec}
                disabled={savingSettings}
                onChange={(e) => updateSetting({ refreshIntervalSec: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs font-mono bg-[#090D14] border border-slate-800 rounded-md text-slate-100"
              >
                <option value={5}>5 seconds</option>
                <option value={10}>10 seconds (Recommended)</option>
                <option value={15}>15 seconds</option>
                <option value={30}>30 seconds</option>
                <option value={60}>60 seconds</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Crypto Primary Exchange Adapter</label>
              <select
                value={settings.preferredCryptoProvider}
                disabled={savingSettings}
                onChange={(e) =>
                  updateSetting({
                    preferredCryptoProvider: e.target.value as PlatformSettings['preferredCryptoProvider'],
                  })
                }
                className="w-full px-3 py-2 text-xs bg-[#090D14] border border-slate-800 rounded-md text-slate-100"
              >
                <option value="BINANCE_PUBLIC">Binance Public REST</option>
                <option value="DELTA_EXCHANGE">Delta Exchange Public REST</option>
                <option value="COINDCX_PUBLIC">CoinDCX Public REST</option>
                <option value="COINGECKO_PUBLIC">CoinGecko Public REST</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Forex &amp; Gold Primary Adapter</label>
              <select
                value={settings.preferredForexProvider}
                disabled={savingSettings}
                onChange={(e) =>
                  updateSetting({
                    preferredForexProvider: e.target.value as PlatformSettings['preferredForexProvider'],
                  })
                }
                className="w-full px-3 py-2 text-xs bg-[#090D14] border border-slate-800 rounded-md text-slate-100"
              >
                <option value="FRANKFURTER_PUBLIC">Frankfurter ECB FX + COMEX Gold</option>
                <option value="OPEN_ER_PUBLIC">Open Exchange Rates + COMEX Gold</option>
                <option value="TWELVE_DATA_ENV">Twelve Data API (requires TWELVE_DATA_API_KEY)</option>
              </select>
            </div>
          </div>

          <div className="pt-2">
            <label className="inline-flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.autoReconnect}
                onChange={(e) => updateSetting({ autoReconnect: e.target.checked })}
                className="w-4 h-4 accent-blue-600 rounded"
              />
              <span>Automatically reconnect live SSE stream after network interruptions</span>
            </label>
          </div>
        </div>

        {/* Security Policy & Backup/Restore */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#0F1622] border border-slate-800 rounded-lg p-5 space-y-2.5">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-slate-100">Secure Credential Architecture</h3>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              API credentials are managed strictly in server-side environment variables (<span className="font-mono text-slate-300">.env</span> / Cloud Run Secrets) and are never stored in browser storage, exposed to client bundles, or shipped in Android builds.
            </p>
            <p className="text-xs text-slate-500">
              Optional institutional feeds: configure <span className="font-mono text-slate-400">POLYGON_API_KEY</span>, <span className="font-mono text-slate-400">FINNHUB_API_KEY</span>, or <span className="font-mono text-slate-400">TWELVE_DATA_API_KEY</span> in backend environment secrets.
            </p>
          </div>

          <div className="bg-[#0F1622] border border-slate-800 rounded-lg p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-100">Backup &amp; Restore</h3>
            <p className="text-xs text-slate-400">
              Export or restore your risk limits, feed preferences, open positions, and closed trade journal as JSON.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleBackupDownload}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 rounded-md whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Backup JSON</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleRestoreFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#090D14] border border-slate-700 hover:bg-slate-800 rounded-md whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Restore Backup</span>
              </button>
            </div>
            {restoreMsg && (
              <p className={`text-xs ${restoreMsg.type === 'success' ? 'text-emerald-400' : 'text-red-400'}`}>
                {restoreMsg.text}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
