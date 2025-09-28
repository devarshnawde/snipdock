#!/bin/bash

echo "🚀 Building JobFill Chrome Extension..."

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Build the extension
echo "🔨 Building extension..."
npm run build

# Check if build was successful
if [ -d "dist" ]; then
    echo "✅ Build successful!"
    echo "📁 Extension files are in the 'dist' folder"
    echo ""
    echo "To load the extension in Chrome:"
    echo "1. Open chrome://extensions/"
    echo "2. Enable 'Developer mode'"
    echo "3. Click 'Load unpacked'"
    echo "4. Select the 'dist' folder"
    echo ""
    echo "🎉 JobFill extension is ready to use!"
else
    echo "❌ Build failed!"
    exit 1
fi
