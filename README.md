# Aptitude Test AI Assistant

A local web application that uses Ollama's Mistral model to answer aptitude test questions.

## Prerequisites

1. **Python 3.8+** installed
2. **Node.js 16+** and npm installed
3. **Ollama** installed with Mistral model

## Setup

### 1. Install Ollama and Mistral Model

```bash
# Install Ollama
curl -fsSL https://ollama.ai/install.sh | sh

# Pull the Mistral model
ollama pull mistral
```

### 2. Install Dependencies

```bash
# Install Python dependencies
pip install -r requirements.txt

# Install Node.js dependencies
npm install
```

## Running the Application

### Terminal 1: Start Backend
```bash
python main.py
```

### Terminal 2: Start Frontend
```bash
npm start
```

## Usage

1. **Open browser** and go to `http://localhost:3001`
2. **Type or speak** your aptitude test question
3. **Click "Get Answer"** to get AI-powered solutions

### Example Questions:
- "If 2x + 5 = 15, what is the value of x?"
- "What is the next number: 2, 4, 8, 16, ?"

## Mobile Access

For mobile access, use your network IP:
- **Frontend**: `http://[YOUR_IP]:3001`
- **Backend**: `http://[YOUR_IP]:8000`

Find your IP: `ifconfig | grep "inet " | grep -v 127.0.0.1`

## HTTPS Setup (Optional)

For voice typing on mobile devices, HTTPS is required:

1. **Generate SSL certificates:**
   ```bash
   chmod +x generate_certs.sh
   ./generate_certs.sh
   ```

2. **Start frontend with HTTPS:**
   ```bash
   npm start
   ```

3. **Access via HTTPS:**
   - Local: `https://localhost:3000`
   - Network: `https://[YOUR_IP]:3000`

**⚠️ SECURITY NOTE:** SSL certificates are for local development only and are not committed to git for security reasons.

## Troubleshooting

- **Backend not responding**: Check `ollama list` and restart backend
- **Voice typing not working**: Use Chrome/Safari browser
- **Mobile access issues**: Ensure both devices on same WiFi network
