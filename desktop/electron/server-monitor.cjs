const { app, BrowserWindow, session } = require('electron');

const port = process.env.SERVER_PORT || '8080';
if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
  app.quit();
} else {
  const origin = `http://127.0.0.1:${port}`;
  const key = process.env.CHISIKI_ADMIN_KEY || '';
  let stopped = false;
  app.setName('ChisikiRoom Server');
  app.whenReady().then(async () => {
    const monitorSession = session.fromPartition('server-monitor');
    monitorSession.webRequest.onBeforeSendHeaders(
      { urls: [`${origin}/api/admin/*`] },
      (details, callback) => {
        callback({ requestHeaders: { ...details.requestHeaders, 'X-Admin-Key': key } });
      },
    );
    const window = new BrowserWindow({
      title: 'ChisikiRoom Server',
      width: 1380,
      height: 900,
      minWidth: 800,
      minHeight: 600,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        session: monitorSession,
      },
    });
    window.setMenuBarVisibility(false);
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    window.webContents.on('will-navigate', (event, url) => {
      if (url !== `${origin}/admin.html?serverApp=1`) {
        event.preventDefault();
      }
    });
    window.on('closed', () => {
      stopped = true;
    });
    await window.loadURL(
      'data:text/html;charset=utf-8,' +
        encodeURIComponent(
          '<html lang="vi"><title>ChisikiRoom Server</title><body style="background:#17181c;color:white;font:18px system-ui;padding:50px"><h1>ChisikiRoom Server</h1><p>Đang khởi động backend…</p><p>Bảng giám sát client sẽ tự mở khi server sẵn sàng.</p></body></html>',
        ),
    );
    async function connect() {
      if (stopped) {
        return;
      }
      try {
        const response = await fetch(`${origin}/actuator/health`, {
          signal: AbortSignal.timeout(2000),
        });
        if (response.ok) {
          await window.loadURL(`${origin}/admin.html?serverApp=1`);
          return;
        }
      } catch {}
      setTimeout(connect, 1500);
    }
    void connect();
  });
  app.on('window-all-closed', () => app.quit());
}
