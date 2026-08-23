const { app, BrowserWindow, Menu, dialog, ipcMain } = require('electron');
const { spawn, spawnSync } = require('child_process');
const path = require('path');

let backendProcess = null;

function findPythonExecutable() {
  const candidates = [];
  if (process.env.PYTHON) candidates.push(process.env.PYTHON);

  if (process.platform === 'win32') {
    try {
      const wherePython = spawnSync('where.exe', ['python'], { shell: false, stdio: ['ignore', 'pipe', 'ignore'] });
      const wherePy = spawnSync('where.exe', ['py'], { shell: false, stdio: ['ignore', 'pipe', 'ignore'] });

      const entries = [];
      if (wherePython.status === 0) {
        entries.push(...wherePython.stdout.toString().split(/\r?\n/).filter(Boolean));
      }
      if (wherePy.status === 0) {
        entries.push(...wherePy.stdout.toString().split(/\r?\n/).filter(Boolean));
      }

      for (const entry of entries) {
        const normalized = entry.trim();
        if (!normalized) continue;
        if (normalized.toLowerCase().includes('windowsapps')) continue;
        candidates.push(normalized);
      }
    } catch (_error) {
      // ignore and use default candidates
    }

    candidates.push('py');
  }

  candidates.push('python');
  candidates.push('python3');

  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      const result = spawnSync(candidate, ['-V'], { shell: false, stdio: 'ignore' });
      if (result.status === 0) {
        console.log(`[backend] using python executable: ${candidate}`);
        return candidate;
      }
    } catch (_error) {
      // ignore and continue
    }
  }
  return null;
}

function startBackend() {
  if (backendProcess) return true;
  const backendPath = path.join(__dirname, 'backend', 'server.py');
  const pythonExecutable = findPythonExecutable();
  if (!pythonExecutable) {
    console.error('No se encontró un ejecutable de Python válido en el sistema.');
    return false;
  }

  const args = ['-u', backendPath];
  if (process.platform === 'win32' && pythonExecutable === 'py') {
    args.unshift('-3');
  }

  backendProcess = spawn(pythonExecutable, args, {
    cwd: __dirname,
    shell: false,
    stdio: ['ignore', 'pipe', 'pipe']
  });

  backendProcess.stdout.on('data', (data) => {
    console.log(`[backend] ${data.toString().trim()}`);
  });
  backendProcess.stderr.on('data', (data) => {
    console.error(`[backend] ${data.toString().trim()}`);
  });
  backendProcess.on('error', (error) => {
    console.error(`[backend] failed to start: ${error.message}`);
  });
  backendProcess.on('exit', (code) => {
    console.log(`Python backend exited with code ${code}`);
    backendProcess = null;
  });
  return true;
}

async function waitBackendReady() {
  const url = 'http://127.0.0.1:5000/status';
  for (let i = 0; i < 20; i += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return true;
    } catch (error) {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
  return false;
}

async function callBackend(pathname, payload) {
  const url = `http://127.0.0.1:5000${pathname}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return response.json();
}

function createMenu(template) {
  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 1000,
    minHeight: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile('index.html');

  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Crear proyecto',
          click: () => mainWindow.webContents.send('menu-action', 'create-project')
        },
        {
          label: 'Crear desde mundo',
          click: () => mainWindow.webContents.send('menu-action', 'create-from-world')
        },
        {
          label: 'Abrir proyecto',
          click: () => mainWindow.webContents.send('menu-action', 'open-project')
        },
        {
          type: 'separator'
        },
        {
          label: 'Salir',
          role: 'quit'
        }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' }
      ]
    }
  ];

  createMenu(template);
}

app.whenReady().then(async () => {
  startBackend();
  const ready = await waitBackendReady();
  if (!ready) {
    console.error('No se pudo conectar con el backend Python.');
  }
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('quit', () => {
  if (backendProcess) {
    backendProcess.kill();
    backendProcess = null;
  }
});

ipcMain.handle('select-folder', async () => {
  const result = await dialog.showOpenDialog({
    title: 'Selecciona una carpeta',
    properties: ['openDirectory', 'createDirectory']
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

ipcMain.handle('create-project', async (event, options) => {
  return callBackend('/create-project', options);
});

ipcMain.handle('create-from-world', async (event, options) => {
  return callBackend('/create-from-world', options);
});

ipcMain.handle('open-project', async () => {
  const result = await dialog.showOpenDialog({
    title: 'Abrir proyecto',
    properties: ['openDirectory']
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return { projectPath: result.filePaths[0] };
});
