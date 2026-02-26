import express from 'express';
import http from 'http';
import { WebSocketServer } from 'ws';
import { handleVonageConnection } from './ws-handler';
import { loadConfig } from './config';

const config = loadConfig();

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => {
  res.status(200).json({ ok: true, service: 'voice-pipeline' });
});

const server = http.createServer(app);

const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws, req) => {
  console.log(`[VoicePipeline] New WebSocket connection from ${req.socket.remoteAddress}`);
  handleVonageConnection(ws, req, config);
});

server.listen(config.port, () => {
  console.log(`[VoicePipeline] Listening on port ${config.port}`);
});
