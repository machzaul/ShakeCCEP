'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import QRCode from 'qrcode';

interface NetworkIpInfo {
  name: string;
  ip: string;
  type: string;
}

interface OperatorQrModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OperatorQrModal: React.FC<OperatorQrModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'operator' | 'hotspot'>('operator');
  const [currentIp, setCurrentIp] = useState<string>('localhost');
  const [interfaceName, setInterfaceName] = useState<string>('Wi-Fi');
  const [allIps, setAllIps] = useState<NetworkIpInfo[]>([]);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [wifiQrDataUrl, setWifiQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [isPolling, setIsPolling] = useState<boolean>(false);
  const [ipChangeNotice, setIpChangeNotice] = useState<string | null>(null);

  // Mobile Hotspot Wi-Fi configuration (saved in localStorage)
  const [hotspotSsid, setHotspotSsid] = useState<string>('COCACOLA-KIOSK');
  const [hotspotPass, setHotspotPass] = useState<string>('cokeitup123');
  const [isEditingHotspot, setIsEditingHotspot] = useState<boolean>(false);
  const [tempSsid, setTempSsid] = useState<string>('COCACOLA-KIOSK');
  const [tempPass, setTempPass] = useState<string>('cokeitup123');

  const prevIpRef = useRef<string>('');

  // Load saved hotspot settings on mount
  useEffect(() => {
    try {
      const savedSsid = localStorage.getItem('coke_hotspot_ssid');
      const savedPass = localStorage.getItem('coke_hotspot_pass');
      if (savedSsid) {
        setHotspotSsid(savedSsid);
        setTempSsid(savedSsid);
      }
      if (savedPass) {
        setHotspotPass(savedPass);
        setTempPass(savedPass);
      }
    } catch {
      // ignore
    }
  }, []);

  // Generate QR code for Operator URL
  const generateOperatorQr = useCallback(async (url: string) => {
    try {
      const qr = await QRCode.toDataURL(url, {
        margin: 2,
        width: 280,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#000000',
          light: '#ffffff',
        },
      });
      setQrDataUrl(qr);
    } catch (err) {
      console.error('[OperatorQrModal] Failed to generate Operator QR code:', err);
    }
  }, []);

  // Generate Wi-Fi Hotspot Auto-Connect QR Code
  // Standard format: WIFI:T:WPA;S:<SSID>;P:<PASSWORD>;;
  const generateWifiQr = useCallback(async (ssid: string, pass: string) => {
    try {
      const wifiPayload = `WIFI:T:WPA;S:${ssid};P:${pass};;`;
      const qr = await QRCode.toDataURL(wifiPayload, {
        margin: 2,
        width: 280,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#000000',
          light: '#ffffff',
        },
      });
      setWifiQrDataUrl(qr);
    } catch (err) {
      console.error('[OperatorQrModal] Failed to generate WiFi QR code:', err);
    }
  }, []);

  // Update WiFi QR whenever SSID or Password changes
  useEffect(() => {
    generateWifiQr(hotspotSsid, hotspotPass);
  }, [hotspotSsid, hotspotPass, generateWifiQr]);

  // Fetch current local IP and auto-generate Operator QR code
  const checkNetworkAndGenerate = useCallback(
    async (manualSelectedIp?: string) => {
      setIsPolling(true);
      try {
        const res = await fetch(`/api/operator?t=${Date.now()}`, {
          cache: 'no-store',
        });
        if (res.ok) {
          const data = await res.json();
          const targetIp = manualSelectedIp || data.localIp || '127.0.0.1';
          const targetName = data.interfaceName || 'Jaringan Lokal';

          setInterfaceName(targetName);
          if (data.allIps && Array.isArray(data.allIps)) {
            setAllIps(data.allIps);
          }

          // If IP changed dynamically (e.g. user changed WiFi or connected Hotspot)
          if (prevIpRef.current && prevIpRef.current !== targetIp) {
            setIpChangeNotice(`WiFi Berganti! QR otomatis diperbarui ke IP baru: ${targetIp}`);
            setTimeout(() => setIpChangeNotice(null), 4000);
          }
          prevIpRef.current = targetIp;

          setCurrentIp(targetIp);
          const operatorUrl = `http://${targetIp}:3000/operator`;
          await generateOperatorQr(operatorUrl);
        }
      } catch (err) {
        console.warn('[OperatorQrModal] Error checking network status:', err);
      } finally {
        setIsPolling(false);
      }
    },
    [generateOperatorQr]
  );

  // Auto-poll network IP every 2 seconds when modal is open
  useEffect(() => {
    if (!isOpen) return;

    checkNetworkAndGenerate();
    const interval = setInterval(() => {
      checkNetworkAndGenerate();
    }, 2000);

    return () => clearInterval(interval);
  }, [isOpen, checkNetworkAndGenerate]);

  // Handle keyboard [ESC] or [P] to close modal
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Esc' || e.key === 'p' || e.key === 'P') {
        // If editing hotspot input, don't close on 'p'
        if ((e.target as HTMLElement)?.tagName === 'INPUT' && (e.key === 'p' || e.key === 'P')) {
          return;
        }
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentUrl = `http://${currentIp}:3000/operator`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(currentUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveHotspot = () => {
    const newSsid = tempSsid.trim() || 'COCACOLA-KIOSK';
    const newPass = tempPass.trim() || 'cokeitup123';
    setHotspotSsid(newSsid);
    setHotspotPass(newPass);
    setIsEditingHotspot(false);
    try {
      localStorage.setItem('coke_hotspot_ssid', newSsid);
      localStorage.setItem('coke_hotspot_pass', newPass);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4 text-white select-none animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 border-2 border-red-600 rounded-3xl w-full max-w-lg p-6 shadow-2xl flex flex-col items-center gap-4 relative text-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center font-bold text-base border border-slate-700 cursor-pointer transition-colors"
          title="Tutup (P / ESC)"
        >
          ✕
        </button>

        {/* Modal Header & Tabs */}
        <div className="flex flex-col items-center gap-2 mt-1 w-full">
          <div className="inline-flex items-center gap-2 bg-red-600/20 border border-red-500/40 text-red-400 px-3 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
            <span>Shortcut Tombol [P]</span>
          </div>

          <h2 className="text-xl font-black tracking-wide text-white uppercase">
            SCAN QR MOBILE OPERATOR & HOTSPOT
          </h2>

          {/* Mode Switcher Tabs */}
          <div className="grid grid-cols-2 gap-2 w-full max-w-sm mt-1 bg-slate-950 p-1 rounded-2xl border border-slate-800">
            <button
              onClick={() => setActiveTab('operator')}
              className={`py-2 px-3 rounded-xl font-bold text-xs uppercase tracking-wide transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'operator'
                  ? 'bg-red-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span>📱</span>
              <span>1. Buka /operator</span>
            </button>

            <button
              onClick={() => setActiveTab('hotspot')}
              className={`py-2 px-3 rounded-xl font-bold text-xs uppercase tracking-wide transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'hotspot'
                  ? 'bg-amber-500 text-slate-950 shadow-md font-black'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span>📶</span>
              <span>2. Sambung WiFi</span>
            </button>
          </div>
        </div>

        {/* Dynamic IP Change Alert Banner */}
        {ipChangeNotice && (
          <div className="w-full bg-emerald-600/90 text-white text-xs font-bold py-2 px-3 rounded-xl border border-emerald-400 animate-bounce">
            ✓ {ipChangeNotice}
          </div>
        )}

        {/* TAB 1: OPERATOR URL QR */}
        {activeTab === 'operator' && (
          <>
            <p className="text-xs text-slate-300 max-w-sm">
              Scan dengan kamera HP untuk langsung membuka dashboard <strong>Mobile Operator</strong>.
            </p>

            {/* QR Code Box */}
            <div className="relative bg-white p-3.5 rounded-2xl shadow-2xl border-4 border-slate-800 flex items-center justify-center">
              {qrDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrDataUrl}
                  alt="QR Code Mobile Operator"
                  className="w-52 h-52 md:w-56 md:h-56 object-contain rounded-lg"
                />
              ) : (
                <div className="w-52 h-52 md:w-56 md:h-56 flex flex-col items-center justify-center gap-2 text-slate-700 font-mono text-xs">
                  <span className="w-6 h-6 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
                  <span>Membuat QR Code...</span>
                </div>
              )}

              {/* Coca-Cola Mini Logo In Center */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="bg-red-600 text-white font-black text-[10px] tracking-tighter px-2 py-0.5 rounded-full shadow-md border-2 border-white">
                  COKE
                </div>
              </div>
            </div>

            {/* Live Network & Auto-detect Status */}
            <div className="w-full bg-slate-950/80 border border-slate-800 rounded-2xl p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-slate-400 font-semibold uppercase text-[11px]">
                    Network: <strong className="text-emerald-400">{interfaceName}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono">
                  <span className={isPolling ? 'animate-spin' : ''}>🔄</span>
                  <span>Auto-detect aktif</span>
                </div>
              </div>

              {/* Current URL Link Box */}
              <div className="flex items-center gap-2 bg-slate-900 border border-slate-700/80 px-3 py-1.5 rounded-xl">
                <span className="font-mono text-xs text-amber-300 font-bold truncate flex-1 text-left">
                  {currentUrl}
                </span>
                <button
                  onClick={handleCopy}
                  className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950 text-xs font-black rounded-lg transition-colors cursor-pointer shrink-0"
                >
                  {copied ? 'Tersalin! ✓' : 'Salin'}
                </button>
              </div>

              {/* Multiple Adapters Picker if available */}
              {allIps.length > 1 && (
                <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400 border-t border-slate-800/80">
                  <span className="text-[10px]">Adapter:</span>
                  <div className="flex flex-wrap gap-1">
                    {allIps.map((item) => (
                      <button
                        key={item.ip}
                        onClick={() => checkNetworkAndGenerate(item.ip)}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors cursor-pointer ${
                          currentIp === item.ip
                            ? 'bg-amber-500/30 text-amber-300 border-amber-500 font-bold'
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
          </>
        )}

        {/* TAB 2: WI-FI HOTSPOT AUTO-CONNECT QR */}
        {activeTab === 'hotspot' && (
          <>
            <p className="text-xs text-slate-300 max-w-sm">
              Scan dengan kamera HP untuk <strong>otomatis menyambungkan WiFi</strong> ke Hotspot device ini tanpa ketik password!
            </p>

            {/* QR Code Box */}
            <div className="relative bg-white p-3.5 rounded-2xl shadow-2xl border-4 border-slate-800 flex items-center justify-center">
              {wifiQrDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={wifiQrDataUrl}
                  alt="WiFi Auto Connect QR Code"
                  className="w-52 h-52 md:w-56 md:h-56 object-contain rounded-lg"
                />
              ) : (
                <div className="w-52 h-52 md:w-56 md:h-56 flex flex-col items-center justify-center gap-2 text-slate-700 font-mono text-xs">
                  <span className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                  <span>Membuat WiFi QR...</span>
                </div>
              )}

              {/* WiFi Icon Badge In Center */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="bg-amber-500 text-slate-950 font-black text-xs px-2 py-0.5 rounded-full shadow-md border-2 border-white flex items-center gap-1">
                  <span>📶</span>
                  <span>WIFI</span>
                </div>
              </div>
            </div>

            {/* Hotspot Credentials Display & Editor */}
            <div className="w-full bg-slate-950/80 border border-slate-800 rounded-2xl p-3 flex flex-col gap-2">
              {!isEditingHotspot ? (
                <>
                  <div className="grid grid-cols-2 gap-2 text-left bg-slate-900 p-2.5 rounded-xl border border-slate-800 text-xs font-mono">
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase font-sans font-bold">
                        Network Name (SSID)
                      </span>
                      <strong className="text-amber-400 text-sm truncate block mt-0.5">
                        {hotspotSsid}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase font-sans font-bold">
                        Password WiFi
                      </span>
                      <strong className="text-emerald-400 text-sm truncate block mt-0.5">
                        {hotspotPass}
                      </strong>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-[11px] text-slate-400">
                      Nama / Password berbeda dari Windows?
                    </span>
                    <button
                      onClick={() => setIsEditingHotspot(true)}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-bold rounded-lg border border-slate-700 cursor-pointer"
                    >
                      ✏️ Sesuaikan
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex flex-col gap-2 text-left">
                  <span className="text-[11px] font-bold text-amber-400 uppercase">
                    Sesuaikan Nama & Password Hotspot Windows:
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400 block uppercase font-bold">
                        SSID
                      </label>
                      <input
                        type="text"
                        value={tempSsid}
                        onChange={(e) => setTempSsid(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                        placeholder="Nama Hotspot"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block uppercase font-bold">
                        Password
                      </label>
                      <input
                        type="text"
                        value={tempPass}
                        onChange={(e) => setTempPass(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                        placeholder="Password min 8 char"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      onClick={() => setIsEditingHotspot(false)}
                      className="px-3 py-1 bg-slate-800 text-slate-300 text-xs rounded-lg cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      onClick={handleSaveHotspot}
                      className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg cursor-pointer"
                    >
                      Simpan & Update QR
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* Instructions Footer */}
        <div className="flex items-center justify-between w-full text-slate-400 text-xs pt-0.5 px-1">
          <span className="text-[11px]">
            💡 Tekan <strong>[P]</strong> atau <strong>[ESC]</strong> kapan saja untuk menutup
          </span>
          {activeTab === 'operator' ? (
            <button
              onClick={() => checkNetworkAndGenerate()}
              className="text-[11px] text-amber-400 hover:text-amber-300 underline font-semibold cursor-pointer"
            >
              Refresh IP
            </button>
          ) : (
            <button
              onClick={() => setActiveTab('operator')}
              className="text-[11px] text-amber-400 hover:text-amber-300 underline font-semibold cursor-pointer"
            >
              Lanjut ke Tab Operator →
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
