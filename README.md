# JobFill Chrome Extension

A modern Chrome extension for storing and managing key-value pairs with a clean, intuitive interface.

## Features

- ✅ **Clean Modern UI**: Built with React, TypeScript, and TailwindCSS
- ✅ **Key-Value Storage**: Store and manage your data with labels and values
- ✅ **One-Click Copy**: Copy values to clipboard with a single click
- ✅ **Local Storage**: Data persists locally using Chrome's storage API
- ✅ **Responsive Design**: Optimized for Chrome extension popup (400x500px)
- ✅ **Toast Notifications**: Visual feedback for all actions
- ✅ **Entry Management**: Add, copy, and delete entries easily

## Tech Stack

- **React 18** with TypeScript
- **TailwindCSS** for styling
- **Vite** for building
- **Chrome Extension Manifest V3**
- **Chrome Storage API** for persistence

## Installation & Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Build the Extension

```bash
npm run build
```

This will create a `dist/` folder with all the compiled files.

### 3. Load Extension in Chrome

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top-right)
3. Click "Load unpacked"
4. Select the `dist/` folder from this project
5. The JobFill extension should now appear in your extensions

### 4. Use the Extension

1. Click the JobFill icon in your Chrome toolbar
2. Add entries using the form at the top
3. Copy values by clicking the copy button
4. Delete entries using the delete button
5. All data is automatically saved locally

## Development

### Run in Development Mode

```bash
npm run dev
```

### Build for Production

```bash
npm run build
```

### Preview Build

```bash
npm run preview
```

## Project Structure

```
├── manifest.json          # Chrome extension manifest
├── package.json           # Dependencies and scripts
├── vite.config.ts         # Vite build configuration
├── tailwind.config.js     # TailwindCSS configuration
├── tsconfig.json          # TypeScript configuration
├── index.html             # Entry HTML file
└── src/
    ├── main.tsx           # React entry point
    ├── App.tsx            # Main app component
    ├── popup.tsx          # Extension popup component
    └── index.css          # Global styles and Tailwind imports
```

## Features in Detail

### Entry Management
- **Add Entries**: Use the form to add new key-value pairs
- **Copy Values**: Click the copy button to copy values to clipboard
- **Delete Entries**: Remove entries with the delete button
- **Auto-save**: All changes are automatically saved to Chrome storage

### UI/UX Features
- **Modern Design**: Clean, minimal interface with rounded corners and subtle shadows
- **Responsive Layout**: Optimized for Chrome extension popup dimensions
- **Loading States**: Visual feedback during data operations
- **Toast Notifications**: Success and error messages
- **Smooth Animations**: Fade-in and slide-in effects for better UX
- **Empty State**: Helpful placeholder when no entries exist

### Data Persistence
- **Local Storage**: Uses Chrome's `chrome.storage.local` API
- **No Cloud**: All data stays on your device
- **Automatic Sync**: Data persists across browser sessions
- **No Login Required**: Works immediately without authentication

## Browser Compatibility

- Chrome (Manifest V3)
- Edge (Chromium-based)
- Other Chromium-based browsers

## Permissions

The extension only requires the `storage` permission to save your data locally.

## License

MIT License - feel free to use and modify as needed.
