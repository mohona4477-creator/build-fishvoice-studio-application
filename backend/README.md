# FishVoice Studio Backend

Node.js/Express backend for FishVoice Studio - AI Text-to-Speech application for content creators.

## Features

- 🎤 Text-to-Speech generation using Fish Speech AI
- 🎵 Voice profile management with custom voice cloning
- 📁 Project organization with audio segments
- 🔄 Real-time progress updates via WebSocket
- 🗄️ MySQL database for persistence
- 📊 Generation history and statistics
- ⚙️ Configurable settings

## Prerequisites

- Node.js 18+
- MySQL 8.0+
- Fish Speech AI (running locally)
- FFmpeg (for audio processing)

## Installation

1. Install dependencies:
```bash
cd backend
npm install
```

2. Create environment file:
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. Initialize database:
```bash
npm run init-db
```

4. Start the server:
```bash
# Development
npm run dev

# Production
npm start
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 5000 |
| `CLIENT_URL` | Frontend URL for CORS | http://localhost:5173 |
| `DB_HOST` | MySQL host | localhost |
| `DB_PORT` | MySQL port | 3306 |
| `DB_USER` | MySQL username | root |
| `DB_PASSWORD` | MySQL password | - |
| `DB_NAME` | Database name | fishvoice_studio |
| `FISH_SPEECH_HOST` | Fish Speech API host | localhost |
| `FISH_SPEECH_PORT` | Fish Speech API port | 8080 |
| `FISH_SPEECH_PATH` | Path to Fish Speech installation | ./fish-speech |
| `STORAGE_PATH` | Path for audio storage | ./storage |
| `MAX_FILE_SIZE_MB` | Max upload size | 50 |
| `AUTO_CLEANUP_DAYS` | Auto-delete files older than | 30 |

## API Endpoints

### Engine
- `GET /api/engine/status` - Get Fish Speech engine status
- `POST /api/engine/start` - Start the engine
- `POST /api/engine/stop` - Stop the engine
- `GET /api/engine/logs` - Get engine logs

### TTS
- `POST /api/tts/generate` - Generate speech
- `POST /api/tts/preview` - Generate preview (no saving)
- `POST /api/tts/merge-segments` - Merge multiple segments
- `DELETE /api/tts/cancel/:jobId` - Cancel generation
- `GET /api/tts/queue` - Get queue status

### Voices
- `GET /api/voices` - List all voices
- `GET /api/voices/:id` - Get voice by ID
- `POST /api/voices` - Create voice with audio upload
- `POST /api/voices/record` - Create voice from recording
- `POST /api/voices/:id/test` - Test voice with preview
- `PUT /api/voices/:id` - Update voice
- `DELETE /api/voices/:id` - Delete voice

### Projects
- `GET /api/projects` - List all projects
- `GET /api/projects/:id` - Get project with segments
- `POST /api/projects` - Create project
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project
- `POST /api/projects/:id/merge` - Merge all segments
- `GET /api/projects/:id/export` - Export as ZIP

### Generations
- `GET /api/generations` - List generations (paginated)
- `GET /api/generations/stats` - Get statistics
- `GET /api/generations/:id/download` - Download audio
- `DELETE /api/generations/:id` - Delete generation
- `POST /api/generations/bulk-delete` - Bulk delete

### Settings
- `GET /api/settings` - Get all settings
- `PUT /api/settings` - Update settings
- `POST /api/settings/cleanup` - Run cleanup
- `POST /api/settings/reset` - Reset to defaults

## WebSocket

Connect to `ws://localhost:5000/ws` for real-time updates:

```javascript
const ws = new WebSocket('ws://localhost:5000/ws');

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  
  switch (data.event) {
    case 'progress':
      console.log(`Job ${data.jobId}: ${data.percent}% - ${data.message}`);
      break;
    case 'completed':
      console.log(`Generation ${data.generationId} completed`);
      break;
    case 'failed':
      console.log(`Generation failed: ${data.error}`);
      break;
  }
};
```

## Storage Structure

```
storage/
├── audio/
│   ├── projects/    # Project segment audio files
│   └── standalone/  # Individual generation files
├── voices/          # Voice reference audio files
├── temp/            # Temporary files
└── exports/         # Merged/exported files
```

## License

MIT
