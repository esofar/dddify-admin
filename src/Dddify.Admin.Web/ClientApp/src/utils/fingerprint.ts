import { getThumbmark } from '@thumbmarkjs/thumbmarkjs';

export type FingerprintInfo = {
  readonly deviceId: string;
  readonly deviceName: string;
};

const fallback: FingerprintInfo = {
  deviceId: 'unknown',
  deviceName: 'Unknown Device',
};

let fingerprintPromise: Promise<FingerprintInfo> | undefined;

function getOSName(text: string) {
  if (/iPhone|iPod/i.test(text)) return 'iOS';
  if (/iPad/i.test(text)) return 'iPadOS';
  if (/Android/i.test(text)) return 'Android';
  if (/Windows|Win32|Win64/i.test(text)) return 'Windows';
  if (/Macintosh|MacIntel|Mac OS/i.test(text)) return 'macOS';
  if (/Linux/i.test(text)) return 'Linux';
  return '';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 设备名称仅用于展示，不参与设备标识计算。 */
function getDeviceName(system: unknown): string {
  if (!isRecord(system)) return fallback.deviceName;
  const browser = isRecord(system.browser) ? system.browser : {};
  const name = typeof browser.name === 'string' ? browser.name.trim() : '';
  const version =
    typeof browser.version === 'string' || typeof browser.version === 'number'
      ? String(browser.version).split('.')[0]
      : '';
  const os = getOSName(
    [system.platform, system.useragent]
      .filter((value) => typeof value === 'string')
      .join(' '),
  );
  if (!name || name === 'Unknown') return os || fallback.deviceName;
  return [version ? `${name} ${version}` : name, os]
    .filter(Boolean)
    .join(' on ');
}

async function resolveFingerprint(): Promise<FingerprintInfo> {
  try {
    const { visitorId, thumbmark, components } = await getThumbmark();
    const deviceId = visitorId || thumbmark;
    if (!deviceId) return fallback;
    return { deviceId, deviceName: getDeviceName(components?.system) };
  } catch {
    return fallback;
  }
}

/** 页面内共享采集结果，确保登录、刷新和退出使用相同的设备标识。 */
export function getFingerprint(): Promise<FingerprintInfo> {
  fingerprintPromise ??= resolveFingerprint();
  return fingerprintPromise;
}
