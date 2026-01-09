#!/bin/bash

echo "=========================================="
echo "  Realtime Chat App - Quick Start"
echo "=========================================="
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "❌ Error: .env file not found!"
    echo "Please create a .env file with your MongoDB URI"
    exit 1
fi

# Check if MongoDB URI is configured
if grep -q "xxxxxx" .env; then
    echo "⚠️  Warning: MongoDB URI not configured!"
    echo "Please edit .env file and replace 'xxxxxx' with your MongoDB connection string"
    echo ""
    echo "Examples:"
    echo "  Local: mongodb://localhost:27017/chatapp"
    echo "  Atlas: mongodb+srv://username:password@cluster.mongodb.net/chatapp"
    echo ""
    exit 1
fi

echo "✅ Configuration checked"
echo ""

# Check if dependencies are installed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing server dependencies..."
    npm install
fi

if [ ! -d "client/node_modules" ]; then
    echo "📦 Installing client dependencies..."
    cd client && npm install && cd ..
fi

echo ""
echo "🚀 Starting the application..."
echo ""
echo "Backend: http://localhost:5000"
echo "Frontend: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop the servers"
echo ""

npm run dev
