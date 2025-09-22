#!/bin/bash

echo "🚀 Starting Aptitude Test AI Assistant Backend..."
echo "📍 Backend will be available at: http://localhost:8000"
echo "📊 Health check: http://localhost:8000/health"
echo ""

# Check if Ollama is installed
if ! command -v ollama &> /dev/null; then
    echo "❌ Error: Ollama is not installed or not in PATH"
    echo "Please install Ollama first: https://ollama.ai/"
    exit 1
fi

# Check if mistral model is available
if ! ollama list | grep -q "mistral"; then
    echo "⚠️  Warning: Mistral model not found. Downloading..."
    ollama pull mistral
fi

# Install Python dependencies if needed
if [ ! -d "venv" ]; then
    echo "📦 Creating virtual environment..."
    python3 -m venv venv
fi

echo "📦 Installing Python dependencies..."
source venv/bin/activate
pip install -r requirements.txt

echo "🎯 Starting FastAPI server..."
python main.py
