#!/bin/bash

echo "🌐 Starting Aptitude Test AI Assistant for Network Access"
echo ""

# Get the local IP address
LOCAL_IP=$(ifconfig | grep "inet " | grep -v 127.0.0.1 | awk '{print $2}' | head -1)

echo "📍 Your network IP: $LOCAL_IP"
echo "🌐 Frontend will be available at: http://$LOCAL_IP:3001"
echo "🔧 Backend will be available at: http://$LOCAL_IP:8000"
echo ""

# Check if Ollama is running
if ! curl -s http://localhost:11434/api/tags > /dev/null 2>&1; then
    echo "⚠️  Starting Ollama service..."
    ollama serve &
    sleep 3
fi

# Check if mistral model is available
if ! ollama list | grep -q "mistral"; then
    echo "📥 Downloading Mistral model..."
    ollama pull mistral
fi

echo "🚀 Starting FastAPI backend..."
python main.py &
BACKEND_PID=$!

echo "⏳ Waiting for backend to start..."
sleep 3

# Test backend
if curl -s http://localhost:8000/health > /dev/null; then
    echo "✅ Backend is running successfully"
else
    echo "❌ Backend failed to start"
    exit 1
fi

echo ""
echo "🎯 Setup Complete!"
echo "📱 Access from your phone: http://$LOCAL_IP:3001"
echo "💻 Access from your computer: http://localhost:3001"
echo ""
echo "Press Ctrl+C to stop all services"

# Keep the script running
wait $BACKEND_PID
