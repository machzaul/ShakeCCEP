import { NextResponse } from 'next/server';
import os from 'os';
import { getPlayerDataStats, resetLeaderboard } from '@/lib/db';

// In-memory runtime state for kiosk & mobile operator sync
interface OperatorSharedState {
  connected: boolean;
  deviceName: string;
  batteryLevel: number;
  gameState: string;
  score: number;
  energy: number;
  totalShakes: number;
  lastEventTime: number;
  audioMuted: boolean;
  fps: number;
  updatedAt: number;
}

interface OperatorAction {
  id: string;
  type: 'SHAKE' | 'START' | 'RESET' | 'MUTE' | 'RESET_LEADERBOARD';
  payload?: any;
  createdAt: number;
}

let sharedState: OperatorSharedState = {
  connected: false,
  deviceName: 'COCA-COLA-BOTTLE',
  batteryLevel: 100,
  gameState: 'ATTRACT',
  score: 0,
  energy: 0,
  totalShakes: 0,
  lastEventTime: 0,
  audioMuted: false,
  fps: 60,
  updatedAt: Date.now(),
};

let pendingActions: OperatorAction[] = [];

export interface NetworkInterfaceInfo {
  name: string;
  ip: string;
  type: 'hotspot' | 'wifi' | 'ethernet' | 'other';
}

function getAllLocalIps(): NetworkInterfaceInfo[] {
  const ifaces = os.networkInterfaces();
  const results: NetworkInterfaceInfo[] = [];

  for (const [name, list] of Object.entries(ifaces)) {
    if (!list) continue;
    const lowerName = name.toLowerCase();

    // Skip virtual/docker/WSL/loopback interfaces
    if (
      lowerName.includes('virtual') ||
      lowerName.includes('vethernet') ||
      lowerName.includes('wsl') ||
      lowerName.includes('vmware') ||
      lowerName.includes('loopback') ||
      lowerName.includes('bluetooth')
    ) {
      continue;
    }

    for (const details of list) {
      if (
        details.family === 'IPv4' &&
        !details.internal &&
        !details.address.startsWith('127.') &&
        !details.address.startsWith('169.254.')
      ) {
        let type: 'hotspot' | 'wifi' | 'ethernet' | 'other' = 'other';
        if (
          lowerName.includes('wi-fi') ||
          lowerName.includes('wireless') ||
          lowerName.includes('wlan')
        ) {
          type = 'wifi';
        } else if (
          lowerName.includes('hotspot') ||
          lowerName.includes('local area connection*')
        ) {
          type = 'hotspot';
        } else if (lowerName.includes('ethernet')) {
          type = 'ethernet';
        }

        results.push({
          name,
          ip: details.address,
          type,
        });
      }
    }
  }

  // Prioritize Mobile Hotspot and Wi-Fi adapters for mobile access
  results.sort((a, b) => {
    const priority = { hotspot: 0, wifi: 1, ethernet: 2, other: 3 };
    return priority[a.type] - priority[b.type];
  });

  return results;
}

function getLocalIp(): string {
  const all = getAllLocalIps();
  if (all.length > 0) {
    return all[0].ip;
  }
  return '127.0.0.1';
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const consume = searchParams.get('consume') === '1';

  let actionsToReturn: OperatorAction[] = [];
  if (consume) {
    actionsToReturn = [...pendingActions];
    pendingActions = [];
  } else {
    actionsToReturn = [...pendingActions];
  }

  const allIps = getAllLocalIps();
  const primaryIp = allIps.length > 0 ? allIps[0].ip : '127.0.0.1';
  const primaryName = allIps.length > 0 ? allIps[0].name : 'Localhost';
  const playerStats = await getPlayerDataStats();

  return NextResponse.json(
    {
      status: sharedState,
      actions: actionsToReturn,
      localIp: primaryIp,
      interfaceName: primaryName,
      allIps,
      playerStats,
      operatorUrl: `http://${primaryIp}:3000/operator`,
      serverTime: Date.now(),
    },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        Pragma: 'no-cache',
        Expires: '0',
      },
    }
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // 1. Kiosk syncing its live state to the server
    if (body.type === 'SYNC') {
      sharedState = {
        ...sharedState,
        ...body.state,
        updatedAt: Date.now(),
      };
      return NextResponse.json({ ok: true, status: sharedState });
    }

    // 2. Mobile operator dispatching an action to the kiosk
    if (body.type === 'ACTION') {
      // If action is to delete/reset player data, reset SQLite database immediately
      if (body.action === 'RESET_PLAYER_DATA' || body.action === 'RESET_LEADERBOARD') {
        try {
          await resetLeaderboard();
        } catch (dbErr) {
          console.error('Failed to reset db on operator action:', dbErr);
        }
      }

      const action: OperatorAction = {
        id: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        type: body.action === 'RESET_LEADERBOARD' ? 'RESET_LEADERBOARD' : body.action,
        payload: body.payload,
        createdAt: Date.now(),
      };
      // Keep max 10 pending actions
      if (pendingActions.length > 10) {
        pendingActions = pendingActions.slice(-10);
      }
      pendingActions.push(action);

      const latestStats = await getPlayerDataStats();
      return NextResponse.json({ ok: true, queuedAction: action, playerStats: latestStats });
    }

    return NextResponse.json({ error: 'Unknown payload type' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 });
  }
}
