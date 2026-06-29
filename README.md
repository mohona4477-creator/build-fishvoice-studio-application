# 🐟 FishVoice Studio

A local Text-to-Speech studio that integrates with Fish Speech AI model, designed for YouTube content creators.

![FishVoice Studio](https://img.shields.io/badge/FishVoice-Studio-6366f1?style=for-the-badge)
![React](https://img.shields.io/badge/React-18-61dafb?style=flat-square)
![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat-square)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479a1?style=flat-square)

## ✨ Features

- 🎤 **AI Text-to-Speech** - Generate natural speech using Fish Speech AI
- 🎭 **Voice Cloning** - Create custom voices from audio samples
- 📁 **Project Management** - Organize audio into projects with segments
- 🎛️ **Fine-tune Controls** - Adjust speed, temperature, and more
- 📊 **Dashboard Analytics** - Track generation history and usage
- 🌙 **Dark Theme UI** - Beautiful, modern interface
- 🔄 **Real-time Progress** - WebSocket-based progress updates
- 💾 **Local Storage** - All data stays on your machine

---

## 🚀 Quick Start (Demo Mode)

The frontend works standalone with mock data - no backend required:

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

Open http://localhost:5173 to see the app in demo mode.

---

## 📋 What To Do Next

### Step 1: Install Fish Speech AI

FishVoice Studio requires Fish Speech running locally. Follow the official installation:

```bash
# Clone Fish Speech
git clone https://github.com/fishaudio/fish-speech.git
cd fish-speech

# Create conda environment
conda create -n fish-speech python=3.10
conda activate fish-speech

# Install dependencies
pip install -e .

# Download model weights (follow Fish Speech docs)
huggingface-cli download fishaudio/fish-speech-1.4 --local-dir checkpoints/fish-speech-1.4
```

**Start Fish Speech API:**
```bash
python -m tools.api_server --listen 0.0.0.0:8080
```

Fish Speech should now be running at `http://localhost:8080`

---

### Step 2: Set Up MySQL Database

Install MySQL 8.0+ and create the database:

```bash
# Connect to MySQL
mysql -u root -p

# Create database
CREATE DATABASE fishvoice_studio;
```

---

### Step 3: Configure Backend

```bash
cd backend

# Install dependencies
npm install

# Create environment file
cp .env.example .env
```

Edit `.env` with your settings:

```env
# Server
PORT=5000
CLIENT_URL=http://localhost:5173

# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password_here
DB_NAME=fishvoice_studio

# Fish Speech
FISH_SPEECH_HOST=localhost
FISH_SPEECH_PORT=8080
FISH_SPEECH_PATH=/path/to/fish-speech

# Storage
STORAGE_PATH=./storage
MAX_FILE_SIZE_MB=50
```

---

### Step 4: Initialize Database

```bash
cd backend
npm run init-db
```

This creates all tables and inserts default voices/settings.

---

### Step 5: Install FFmpeg

FFmpeg is required for audio processing (merging, converting):

**macOS:**
```bash
brew install ffmpeg
```

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install ffmpeg
```

**Windows:**
Download from https://ffmpeg.org/download.html and add to PATH.

---

### Step 6: Start Everything

**Terminal 1 - Fish Speech (if not already running):**
```bash
cd fish-speech
conda activate fish-speech
python -m tools.api_server --listen 0.0.0.0:8080
```

**Terminal 2 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 3 - Frontend:**
```bash
npm run dev
```

---

## 🎯 Usage Guide

### Creating Your First Voice

1. Go to **Voices** page
2. Click **Create Voice**
3. Upload a clear audio sample (10-60 seconds)
4. Name your voice and save

### Generating Speech

1. Go to **Studio** page
2. Enter or paste your script
3. Select a voice
4. Adjust settings (speed, temperature)
5. Click **Generate Speech**
6. Download or add to project

### Organizing Projects

1. Go to **Projects** page
2. Create a new project
3. Generate segments from Studio
4. Add segments to project
5. Reorder and merge as needed
6. Export as single file or ZIP

---

## 🏗️ Project Structure

```
fishvoice-studio/
├── src/                    # React Frontend
│   ├── components/         # UI Components
│   ├── pages/              # Page components
│   ├── store/              # Zustand stores
│   ├── services/           # API services
│   ├── utils/              # Utilities
│   └── types/              # TypeScript types
│
├── backend/                # Node.js Backend
│   ├── config/             # Configuration
│   ├── controllers/        # Route handlers
│   ├── services/           # Business logic
│   ├── routes/             # API routes
│   ├── middleware/         # Express middleware
│   ├── websocket/          # WebSocket handler
│   └── storage/            # File storage
│
└── dist/                   # Production build
```

---

## 🔧 Configuration Options

### Frontend Environment Variables

Create `.env.local` in root:

```env
VITE_API_URL=http://localhost:5000/api
VITE_WS_URL=ws://localhost:5000/ws
```

### Backend Environment Variables

See `backend/.env.example` for all options.

---

## 📡 API Reference

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/engine/status` | GET | Get Fish Speech status |
| `/api/engine/start` | POST | Start the engine |
| `/api/engine/stop` | POST | Stop the engine |
| `/api/tts/generate` | POST | Generate speech |
| `/api/tts/preview` | POST | Generate preview |
| `/api/voices` | GET | List voices |
| `/api/voices` | POST | Create voice |
| `/api/projects` | GET | List projects |
| `/api/generations` | GET | List generations |
| `/api/settings` | GET/PUT | Get/update settings |

Full API documentation: [backend/README.md](backend/README.md)

---

## 🐛 Troubleshooting

### "Engine Offline" Error

1. Check Fish Speech is running: `curl http://localhost:8080/health`
2. Verify `FISH_SPEECH_HOST` and `FISH_SPEECH_PORT` in `.env`
3. Check Fish Speech logs for errors

### Database Connection Failed

1. Verify MySQL is running: `mysql -u root -p`
2. Check database exists: `SHOW DATABASES;`
3. Verify credentials in `.env`

### Audio Not Playing

1. Check file exists in `backend/storage/audio/`
2. Verify correct Content-Type headers
3. Check browser console for errors

### Generation Stuck

1. Check queue status: `GET /api/tts/queue`
2. Restart backend to reset stuck jobs
3. Check Fish Speech logs

---

## 🛣️ Roadmap

- [ ] Batch generation from CSV/spreadsheet
- [ ] SSML support for advanced control
- [ ] Audio waveform editing
- [ ] Multiple language support
- [ ] Voice mixing/blending
- [ ] Plugin system for effects
- [ ] Cloud sync (optional)
- [ ] Mobile companion app

---

## 🤝 Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

---

## 📄 License

MIT License - see [LICENSE](LICENSE) for details.

---

## 🙏 Acknowledgments

- [Fish Speech](https://github.com/fishaudio/fish-speech) - AI TTS engine
- [React](https://react.dev/) - UI framework
- [Tailwind CSS](https://tailwindcss.com/) - Styling
- [Zustand](https://zustand-demo.pmnd.rs/) - State management
- [Framer Motion](https://www.framer.com/motion/) - Animations

---

<p align="center">
  Made with ❤️ for content creators
</p>
