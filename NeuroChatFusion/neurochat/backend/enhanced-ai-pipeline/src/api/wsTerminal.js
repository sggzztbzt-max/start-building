const { WebSocketServer } = require('ws');
const pty = require('node-pty');
const os = require('os');
const path = require('path');
const workspaceManager = require('../utils/workspaceManager');
const logger = require('../utils/logger');

function setupWsTerminal(httpServer) {
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', async (request, socket, head) => {
    const { url } = request;
    if (!url || !url.startsWith('/ws/terminal')) return;

    wss.handleUpgrade(request, socket, head, async (ws) => {
      try {
        // Parse query: ?sessionId=...
        const params = new URLSearchParams(url.split('?')[1] || '');
        const sessionId = params.get('sessionId') || 'default';
        const cols = parseInt(params.get('cols') || '80', 10);
        const rows = parseInt(params.get('rows') || '24', 10);

        const wsInfo = await workspaceManager.getOrCreateWorkspace(sessionId);
        const cwd = wsInfo.path;

        const shell = os.platform() === 'win32' ? 'powershell.exe' : process.env.SHELL || 'bash';

        const term = pty.spawn(shell, [], {
          name: 'xterm-color',
          cols,
          rows,
          cwd,
          env: { ...process.env, TERM: 'xterm-256color' },
        });

        logger.info('PTY created for terminal session', { sessionId, cwd });

        term.onData((data) => {
          if (ws.readyState === ws.OPEN) {
            ws.send(JSON.stringify({ type: 'data', data }));
          }
        });

        term.onExit(({ exitCode }) => {
          if (ws.readyState === ws.OPEN) {
            ws.send(JSON.stringify({ type: 'exit', code: exitCode }));
            ws.close();
          }
        });

        ws.on('message', (msg) => {
          try {
            const parsed = JSON.parse(msg.toString());
            if (parsed.type === 'input') {
              term.write(parsed.data);
            } else if (parsed.type === 'resize') {
              const c = parseInt(parsed.cols || 80, 10);
              const r = parseInt(parsed.rows || 24, 10);
              term.resize(c, r);
            }
          } catch (e) {
            // Treat as raw input
            term.write(msg.toString());
          }
        });

        ws.on('close', () => {
          try { term.kill(); } catch (_e) {}
        });
      } catch (err) {
        logger.logError(err, { component: 'wsTerminal', operation: 'upgrade' });
        try { ws.close(); } catch (_e) {}
      }
    });
  });
}

module.exports = { setupWsTerminal };
