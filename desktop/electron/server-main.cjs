const { app, dialog, shell } = require('electron');
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const crypto = require('node:crypto');

app.setName('ChisikiRoom Server');
app.setPath('userData', path.join(app.getPath('appData'), 'ChisikiRoom-Server'));
let backend;
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.whenReady().then(async () => {
    const directory = app.isPackaged
      ? process.env.PORTABLE_EXECUTABLE_DIR || path.dirname(app.getPath('exe'))
      : path.resolve(__dirname, '../..');
    const configuration = path.join(directory, '.env');
    const jar = app.isPackaged
      ? path.join(process.resourcesPath, 'backend/backend-0.9.0.jar')
      : path.join(directory, 'backend/target/backend-0.9.0.jar');
    try {
      if (!fs.existsSync(configuration)) {
        fs.writeFileSync(
          configuration,
          'DB_PASSWORD=\nDB_PORT=5433\nSERVER_PORT=8080\nCHISIKI_ADMIN_KEY=' +
            crypto.randomBytes(32).toString('hex') +
            '\n',
        );
        dialog.showErrorBox(
          'Cấu hình server',
          'Đã tạo file .env cạnh ứng dụng. Hãy điền DB_PASSWORD, bảo đảm PostgreSQL đang chạy, rồi mở lại app.',
        );
        await shell.openPath(directory);
        app.quit();
        return;
      }
      process.loadEnvFile(configuration);
      if (!process.env.DB_PASSWORD) {
        throw new Error('Chưa có DB_PASSWORD trong file .env cạnh ứng dụng.');
      }
      if (!fs.existsSync(jar)) {
        throw new Error(
          'Chưa có backend .jar. Chạy npm run package:server hoặc build backend trước.',
        );
      }
      const java = process.env.JAVA_HOME
        ? path.join(
            process.env.JAVA_HOME,
            'bin',
            process.platform === 'win32' ? 'java.exe' : 'java',
          )
        : 'java';
      const version = spawnSync(java, ['-version'], { encoding: 'utf8', windowsHide: true });
      if (version.error || version.status !== 0) {
        throw new Error('Cần cài Java 21 hoặc mới hơn và cấu hình JAVA_HOME/PATH để chạy backend.');
      }
      const port = Number(process.env.SERVER_PORT || 8080);
      if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('SERVER_PORT không hợp lệ.');
      }
      await new Promise((resolve, reject) => {
        const probe = net.createServer();
        probe.once('error', () =>
          reject(
            new Error(`Cổng ${port} đang được dùng. Dừng backend cũ trước khi mở app server.`),
          ),
        );
        probe.listen(port, '0.0.0.0', () => probe.close(resolve));
      });
      if (!process.env.CHISIKI_ADMIN_KEY) {
        process.env.CHISIKI_ADMIN_KEY = crypto.randomBytes(32).toString('hex');
      }
      const dataDirectory = app.getPath('userData');
      fs.mkdirSync(dataDirectory, { recursive: true });
      const log = fs.createWriteStream(path.join(dataDirectory, 'backend.log'), { flags: 'a' });
      backend = spawn(java, ['-Xms128m', '-Xmx512m', '-jar', jar], {
        cwd: directory,
        env: {
          ...process.env,
          CHISIKI_UPLOAD_DIR: process.env.CHISIKI_UPLOAD_DIR || path.join(dataDirectory, 'uploads'),
        },
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      backend.stdout.pipe(log, { end: false });
      backend.stderr.pipe(log, { end: false });
      backend.on('error', () => {
        dialog.showErrorBox(
          'Lỗi server',
          'Không khởi động được Java. Kiểm tra Java và file backend.log trong thư mục dữ liệu ứng dụng.',
        );
        app.quit();
      });
      backend.on('exit', (code) => {
        log.end();
        if (code && !app.isQuittingServer) {
          dialog.showErrorBox(
            'Backend đã dừng',
            `Backend thoát với mã ${code}. Kiểm tra PostgreSQL, cấu hình .env và backend.log tại ${dataDirectory}.`,
          );
          app.quit();
        }
      });
      require('./server-monitor.cjs');
    } catch (error) {
      dialog.showErrorBox('Không mở được ChisikiRoom Server', error.message);
      app.quit();
    }
  });
  app.on('before-quit', () => {
    app.isQuittingServer = true;
    if (backend && !backend.killed) {
      backend.kill();
    }
  });
}
