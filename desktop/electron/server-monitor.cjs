const { app, BrowserWindow, Menu, ipcMain, safeStorage, session } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { normalizeServerUrl } = require('./server-connection.cjs');
app.setName('ChisikiRoom Server');
app.whenReady().then(async () => {
  const local = {
    url: normalizeServerUrl(`http://127.0.0.1:${process.env.SERVER_PORT || '8080'}`),
    key: process.env.CHISIKI_ADMIN_KEY || '',
  };
  const storage = path.join(app.getPath('userData'), 'server-monitor-profiles.json');
  const settingsFile = path.join(__dirname, 'server-monitor-settings.html');
  let profiles = {};
  let current = local;
  let generation = 0;
  let settings;
  try {
    profiles = JSON.parse(fs.readFileSync(storage, 'utf8'));
  } catch {}
  const monitorSession = session.fromPartition('server-monitor');
  monitorSession.webRequest.onBeforeSendHeaders(
    { urls: ['http://*/*', 'https://*/*'] },
    (details, callback) => {
      const url = new URL(details.url);
      const headers = { ...details.requestHeaders };
      for (const name of Object.keys(headers)) {
        if (name.toLowerCase() === 'x-admin-key') {
          delete headers[name];
        }
      }
      if (url.origin === current.url && url.pathname.startsWith('/api/admin/')) {
        headers['X-Admin-Key'] = current.key;
      }
      callback({ requestHeaders: headers });
    },
  );
  const window = new BrowserWindow({
    title: 'ChisikiRoom Server',
    width: 1380,
    height: 900,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      session: monitorSession,
    },
  });
  window.once('ready-to-show', () => {
    window.show();
    window.focus();
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event) => event.preventDefault());
  async function connect(profile, label) {
    const version = ++generation;
    current = profile;
    window.setTitle(`ChisikiRoom Server — ${label} — ${profile.url}`);
    await window.loadURL(
      'data:text/html;charset=utf-8,' +
        encodeURIComponent(
          '<body style="font:18px system-ui;padding:40px"><h1>ChisikiRoom Server</h1><p>Đang kết nối… Dùng menu Máy chủ để chuyển Local / LAN / AWS.</p></body>',
        ),
    );
    async function attempt() {
      if (window.isDestroyed() || generation !== version) {
        return;
      }
      try {
        const response = await fetch(`${profile.url}/actuator/health`, {
          signal: AbortSignal.timeout(3000),
          redirect: 'error',
        });
        if (response.ok && generation === version) {
          await window.loadURL(`${profile.url}/admin.html?serverApp=1`);
          return;
        }
      } catch {}
      setTimeout(attempt, 2000);
    }
    void attempt();
  }
  function openSettings() {
    if (settings && !settings.isDestroyed()) {
      settings.focus();
      return;
    }
    settings = new BrowserWindow({
      parent: window,
      modal: true,
      width: 640,
      height: 550,
      webPreferences: {
        preload: path.join(__dirname, 'server-monitor-preload.cjs'),
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
      },
    });
    settings.setMenuBarVisibility(false);
    settings.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    settings.webContents.on('will-navigate', (event) => event.preventDefault());
    void settings.loadFile(settingsFile);
  }
  ipcMain.handle('monitor-profile-save', (event, input) => {
    if (
      !settings ||
      settings.isDestroyed() ||
      event.sender !== settings.webContents ||
      event.senderFrame !== settings.webContents.mainFrame ||
      event.senderFrame.url !== pathToFileURL(settingsFile).href
    ) {
      return { error: 'Không có quyền.' };
    }
    try {
      if (!['LAN', 'AWS'].includes(input.kind)) {
        throw new Error('Chọn LAN hoặc AWS.');
      }
      const url = normalizeServerUrl(input.url);
      if (input.kind === 'AWS' && !url.startsWith('https://')) {
        throw new Error('AWS cần địa chỉ HTTPS để bảo vệ khóa.');
      }
      if (typeof input.key !== 'string' || input.key.length < 32 || input.key.length > 256) {
        throw new Error('Khóa cần từ 32 đến 256 ký tự.');
      }
      if (
        !safeStorage.isEncryptionAvailable() ||
        safeStorage.getSelectedStorageBackend?.() === 'basic_text'
      ) {
        throw new Error('Máy này chưa hỗ trợ kho mã hóa an toàn.');
      }
      profiles[input.kind] = { url, key: safeStorage.encryptString(input.key).toString('base64') };
      fs.writeFileSync(storage, JSON.stringify(profiles), { mode: 0o600 });
      settings.close();
      void connect({ url, key: input.key }, input.kind);
      return { ok: true };
    } catch (error) {
      return { error: error.message };
    }
  });
  function choose(kind) {
    if (kind === 'Local') {
      void connect(local, kind);
      return;
    }
    try {
      const saved = profiles[kind];
      if (!saved) {
        openSettings();
        return;
      }
      const url = normalizeServerUrl(saved.url);
      if (kind === 'AWS' && !url.startsWith('https://')) {
        throw new Error();
      }
      void connect({ url, key: safeStorage.decryptString(Buffer.from(saved.key, 'base64')) }, kind);
    } catch {
      openSettings();
    }
  }
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: 'Máy chủ',
        submenu: [
          ...['Local', 'LAN', 'AWS'].map((kind) => ({
            label: `Quan sát ${kind}`,
            click: () => choose(kind),
          })),
          { label: 'Cấu hình LAN / AWS…', click: openSettings },
          {
            label: 'Xóa cấu hình đã lưu',
            click: () => {
              profiles = {};
              fs.writeFileSync(storage, '{}');
              void connect(local, 'Local');
            },
          },
          { type: 'separator' },
          { role: 'quit', label: 'Đóng giám sát' },
        ],
      },
    ]),
  );
  await connect(local, 'Local');
});
app.on('window-all-closed', () => app.quit());
