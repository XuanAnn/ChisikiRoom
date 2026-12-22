import { useEffect, useState } from 'react';
import { request } from '../../lib/api';

export function ServerAddress() {
  const [address, setAddress] = useState('');
  useEffect(() => {
    let mounted = true;
    async function refresh() {
      try {
        const info = await request<{ publicIp: string; localIps: string[] }>('serverInfo');
        const settings = await window.chisiki?.serverSettings();
        const parts = [];
        if (settings?.data) {
          parts.push(`Kết nối: ${new URL(settings.data).hostname}`);
        }
        if (info.publicIp) {
          parts.push(`IP public: ${info.publicIp}`);
        }
        if (info.localIps.length) {
          parts.push(`IP nội bộ server: ${info.localIps.join(', ')}`);
        }
        if (mounted) {
          setAddress(parts.join(' · '));
        }
      } catch {
        if (mounted) {
          setAddress('Chưa đọc được IP server');
        }
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 30000);
    return () => {
      mounted = false;
      window.clearInterval(timer);
    };
  }, []);
  return <small style={{ display: 'block', overflowWrap: 'anywhere' }}>{address}</small>;
}
