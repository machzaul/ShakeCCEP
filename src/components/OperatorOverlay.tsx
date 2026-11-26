'use client';

import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { ControllerStatus, GameState } from '@/types/game';
import { hardwareBridge } from '@/lib/hardwareBridge';
import { audioManager } from '@/lib/audioManager';

interface OperatorOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  gameState: GameState;
  score: number;
  energy: number;
  onResetSession: () => void;
}

interface NetworkIpInfo {
  name: string;
  ip: string;
  type: string;
}

export const OperatorOverlay: React.FC<OperatorOverlayProps> = ({
  isOpen,
  onClose,
  gameState,
  score,
  energy,
  onResetSession,
}) => {
  const [status, setStatus] = useState<ControllerStatus>(hardwareBridge.getStatus());
  const [audioMuted, setAudioMuted] = useState(!audioManager.isEnabled());
  const [fps, setFps] = useState(60);
  const [dbStatus, setDbStatus] = useState('READY');
  const [isResettingDb, setIsResettingDb] = useState(false);
  const [localIp, setLocalIp] = useState<string>('localhost');
  const [allIps, setAllIps] = useState<NetworkIpInfo[]>([]);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const unsub = hardwareBridge.onStatus((s) => setStatus(s));
    return unsub;
  }, []);

  // Fetch local network IP and generate QR Code when overlay is opened
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    async function loadNetworkInfo() {
      try {
        const res = await fetch('/api/operator');
        if (res.ok) {
          const data = await res.json();
          if (!isMounted) return;
          const ip = data.localIp || 'localhost';
          setLocalIp(ip);
          if (data.allIps) setAllIps(data.allIps);

          const operatorUrl = `http://${ip}:3000/operator`;
          const qr = await QRCode.toDataURL(operatorUrl, {
            margin: 1,
            width: 180,
            color: {
              dark: '#000000',
              light: '#ffffff',
            },
          });
          if (isMounted) setQrDataUrl(qr);
        }
      } catch (err) {
        console.error('Error fetching operator network info:', err);
      }
    }

    loadNetworkInfo();
    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  const handleSelectIp = async (ip: string) => {
    setLocalIp(ip);
    const operatorUrl = `http://${ip}:3000/operator`;
    try {
      const qr = await QRCode.toDataURL(operatorUrl, {
        margin: 1,
        width: 180,
        color: {
          dark: '#000000',
          light: '#ffffff',
        },
      });
      setQrDataUrl(qr);
    } catch {
      // ignore
    }
  };

  const handleCopyUrl = () => {
    const url = `http://${localIp}:3000/operator`;
    navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Simple FPS calculation
  useEffect(() => {
    let frameCount = 0;
    let lastTime = performance.now();
    let animId: number;

    const loop = () => {
      frameCount++;
      const now = performance.now();
      if (now - lastTime >= 1000) {
        setFps(frameCount);
        frameCount = 0;
        lastTime = now;
      }
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, []);

  if (!isOpen) return null;

  const handleSimulateShake = (intensity: number) => {
    hardwareBridge.simulateShake(intensity);
  };

  const handleToggleAudio = () => {
    const newMute = !audioMuted;
    setAudioMuted(newMute);
    audioManager.setEnabled(!newMute);
  };

  const handleResetLeaderboard = async () => {
    if (
      !confirm(
        'YAKIN INGIN MENGHAPUS SEMUA DATA PEMAIN?\n\nSemua riwayat skor, rekor jarak, dan leaderboard hari ini akan direset dari nol.'
      )
    ) {
      return;
    }
    setIsResettingDb(true);
    try {
      try {
        localStorage.removeItem('cokeitup_real_plays');
      } catch {
        // ignore
      }
      const res = await fetch('/api/leaderboard', { method: 'DELETE' });
      if (res.ok) {
        setDbStatus('DATA PEMAIN TERHAPUS');
        onResetSession();
        setTimeout(() => setDbStatus('READY'), 3000);
      }
    } catch {
      setDbStatus('GAGAL RESET DB');
    } finally {
      setIsResettingDb(false);
    }
  };

  const currentOperatorUrl = `http://${localIp}:3000/operator`;

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4 text-white select-none">
      <div className="bg-slate-900 border-2 border-red-600 rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6 shadow-2xl flex flex-col gap-5">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-slate-700 pb-4">
          <div>
            <h2 className="text-2xl font-bold tracking-wider text-coke-red uppercase flex items-center gap-3">
              <span>OPERATOR DIAGNOSTIC CONSOLE</span>
              <span className="text-xs bg-red-600/30 text-red-400 px-3 py-1 rounded-full border border-red-500/30">
                HIDDEN
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Windows Mini PC Offline Arcade Monitor & Mobile Hotspot Remote
            </p>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-bold rounded-xl border border-slate-600 cursor-pointer"
          >
            CLOSE (ESC / O)
          </button>
        </div>

        {/* Mobile Operator QR Code Card */}
        <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border-2 border-amber-500/50 rounded-2xl p-4 flex flex-col md:flex-row items-center gap-4 shadow-xl">
          {/* QR Code */}
          <div className="bg-white p-2.5 rounded-xl shadow-md shrink-0 flex items-center justify-center">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt="Scan QR for Mobile Operator"
                className="w-32 h-32 md:w-36 md:h-36 object-contain"
              />
            ) : (
              <div className="w-32 h-32 md:w-36 md:h-36 flex items-center justify-center text-slate-800 text-xs font-mono animate-pulse">
                Membuat QR...
              </div>
            )}
          </div>

          {/* Connection Details & Mobile Link */}
          <div className="flex flex-col gap-2 min-w-0 flex-1 w-full">
            <div className="flex items-center gap-2">
              <span className="text-base">📱</span>
              <span className="font-extrabold text-sm uppercase tracking-wide text-amber-400">
                Akses Mobile Operator via HP
              </span>
              <span className="text-[10px] bg-amber-500/20 text-amber-300 font-bold px-2 py-0.5 rounded border border-amber-500/30">
                HOTSPOT / WIFI
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Hubungkan HP ke <strong>Mobile Hotspot / WiFi</strong> yang sama dengan Mini PC ini, lalu scan QR Code atau buka tautan di bawah:
            </p>

            <div className="flex items-center gap-2 bg-slate-800/90 border border-slate-700 px-3 py-2 rounded-xl">
              <span className="font-mono text-xs text-amber-300 font-bold truncate flex-1">
                {currentOperatorUrl}
              </span>
              <button
                onClick={handleCopyUrl}
                className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 active:bg-amber-700 text-slate-950 text-xs font-black rounded-lg transition-colors cursor-pointer shrink-0"
              >
                {copied ? 'Tersalin! ✓' : 'Salin'}
              </button>
              <a
                href="/operator"
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1 bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold rounded-lg border border-slate-600 transition-colors shrink-0"
              >
                Buka
              </a>
            </div>

            {/* Multiple Network Adapters Switcher */}
            {allIps.length > 1 && (
              <div className="flex items-center gap-2 pt-1 text-[11px] text-slate-400">
                <span>Pilih Network:</span>
                <div className="flex flex-wrap gap-1.5">
                  {allIps.map((item) => (
                    <button
                      key={item.ip}
                      onClick={() => handleSelectIp(item.ip)}
                      className={`px-2 py-0.5 rounded font-mono text-[10px] border transition-colors cursor-pointer ${
                        localIp === item.ip
                          ? 'bg-amber-500/30 text-amber-300 border-amber-500/60 font-bold'
                          : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      {item.type.toUpperCase()}: {item.ip}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Diagnostic Metrics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* BLE Connection */}
          <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700">
            <span className="text-xs text-slate-400 uppercase font-bold">BLE CONTROLLER</span>
            <div className="flex items-center gap-2 mt-2">
              <span
                className={`w-3 h-3 rounded-full ${
                  status.connected ? 'bg-green-500 animate-pulse' : 'bg-red-500'
                }`}
              />
              <span className="font-mono font-bold text-sm">
                {status.connected ? 'CONNECTED' : 'DISCONNECTED'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 truncate">Device: {status.name}</p>
            <div className="flex items-center gap-1.5 mt-1 text-xs">
              <span className="text-slate-400">Battery:</span>
              <span
                className={`font-mono font-bold ${
                  (status.batteryLevel ?? 100) <= 20
                    ? 'text-red-400'
                    : (status.batteryLevel ?? 100) <= 50
                    ? 'text-amber-400'
                    : 'text-emerald-400'
                }`}
              >
                {status.batteryLevel !== undefined ? `${status.batteryLevel}%` : 'N/A'}
              </span>
            </div>
          </div>

          {/* WebSocket Bridge */}
          <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700">
            <span className="text-xs text-slate-400 uppercase font-bold">WEBSOCKET BRIDGE</span>
            <div className="flex items-center gap-2 mt-2">
              <span
                className={`w-3 h-3 rounded-full ${
                  status.connected ? 'bg-green-500' : 'bg-amber-500'
                }`}
              />
              <span className="font-mono font-bold text-sm">PORT 8765</span>
            </div>
            <p className="text-xs text-slate-400 mt-1">Events: {status.totalEvents}</p>
          </div>

          {/* Game State & FPS */}
          <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700">
            <span className="text-xs text-slate-400 uppercase font-bold">STATE & FPS</span>
            <div className="font-mono text-base font-bold text-amber-400 mt-1">{gameState}</div>
            <p className="text-xs text-slate-400 mt-1">Performance: {fps} FPS</p>
          </div>

          {/* Local SQLite Status */}
          <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700">
            <span className="text-xs text-slate-400 uppercase font-bold">SQLITE DB</span>
            <div className="font-mono text-sm font-bold text-emerald-400 mt-1">{dbStatus}</div>
            <p className="text-xs text-slate-400 mt-1">Location: data/coke_shake.db</p>
          </div>
        </div>

        {/* Runtime Session Metrics */}
        <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700 grid grid-cols-3 gap-4 text-center">
          <div>
            <span className="text-xs text-slate-400 uppercase font-bold">SESSION SCORE</span>
            <p className="text-2xl font-bold font-mono text-white mt-1">{score.toLocaleString()}</p>
          </div>
          <div>
            <span className="text-xs text-slate-400 uppercase font-bold">CURRENT BOTTLE CHARGE</span>
            <p className="text-2xl font-bold font-mono text-coke-red mt-1">{Math.round(energy)}%</p>
          </div>
          <div>
            <span className="text-xs text-slate-400 uppercase font-bold">LAST EVENT</span>
            <p className="text-sm font-mono text-slate-300 mt-2">
              {status.lastEventTime
                ? new Date(status.lastEventTime).toLocaleTimeString()
                : 'NO EVENTS'}
            </p>
          </div>
        </div>

        {/* Operator Controls & Actions */}
        <div className="flex flex-col gap-3">
          <span className="text-xs text-slate-400 uppercase font-bold">MANUAL ACTIONS & HARDWARE TESTING</span>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <button
              onClick={() => handleSimulateShake(80)}
              className="px-4 py-3 bg-red-600 hover:bg-red-500 rounded-xl font-bold text-xs uppercase cursor-pointer"
            >
              TEST SHAKE (INTENSITY 80)
            </button>
            <button
              onClick={() => handleSimulateShake(100)}
              className="px-4 py-3 bg-red-700 hover:bg-red-600 rounded-xl font-bold text-xs uppercase cursor-pointer"
            >
              TEST SHAKE (MAX 100)
            </button>
            <button
              onClick={handleToggleAudio}
              className={`px-4 py-3 rounded-xl font-bold text-xs uppercase cursor-pointer ${
                audioMuted ? 'bg-amber-600 hover:bg-amber-500' : 'bg-slate-700 hover:bg-slate-600'
              }`}
            >
              {audioMuted ? 'UNMUTE AUDIO' : 'MUTE GLOBAL AUDIO'}
            </button>
            <button
              onClick={onResetSession}
              className="px-4 py-3 bg-slate-700 hover:bg-slate-600 rounded-xl font-bold text-xs uppercase cursor-pointer"
            >
              RESTART SESSION
            </button>
          </div>
        </div>

        {/* Database Management */}
        <div className="flex justify-between items-center border-t border-slate-800 pt-4 text-xs text-slate-400">
          <span>Keyboard shortcut: Press [O] untuk console, atau [P] untuk QR Code HP</span>
          <button
            onClick={handleResetLeaderboard}
            disabled={isResettingDb}
            className="px-3.5 py-2 bg-gradient-to-r from-red-950 to-red-900 hover:from-red-900 hover:to-red-800 text-red-200 border border-red-700/80 rounded-xl font-bold uppercase tracking-wider cursor-pointer shadow-md transition-all flex items-center gap-1.5"
          >
            <span>🗑️</span>
            <span>{isResettingDb ? 'MENGHAPUS...' : 'HAPUS DATA PEMAIN (RESET SKOR)'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

