# ReadAloud Chrome Extension

A Chrome extension that helps with reading accessibility and language learning by tracking your reading aloud with visual feedback and error detection.

## Features

- -> **Works on any webpage** - Extracts and tracks text from any website
- -> **Visual cursor tracking** - Moves along with your reading progress
- -> **Word highlighting** - Highlights words as you read them correctly
- -> **Error detection** - Highlights words in red when read incorrectly
- -> **Language learning** - Perfect for practicing pronunciation
- -> **Accessibility** - Helps users who struggle with reading

## Installation

1. **Download or clone this repository**

2. **Create extension icons** (optional but recommended):
   - Create icon files: `icon16.png`, `icon48.png`, `icon128.png`
   - You can use any image editor or online tools to create these
   - Or temporarily use placeholder images (the extension will work without them, just won't have an icon)

3. **Load the extension in Chrome**:
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top-right corner)
   - Click "Load unpacked"
   - Select the folder containing this extension
   - The extension should now appear in your extensions list

4. **Grant microphone permissions**:
   - Click on the extension icon in Chrome's toolbar
   - When prompted, allow microphone access
   - You may also need to grant permissions in Chrome's settings if the browser doesn't prompt automatically

## How to Use

1. **Navigate to any webpage** with text content

2. **Click the ReadAloud extension icon** in Chrome's toolbar

3. **Toggle "Enable Reading Assistant"** to ON

4. **Start reading aloud** - The extension will:
   - Track your voice using speech recognition
   - Highlight words as you read them (blue highlight)
   - Show a cursor moving along with your reading
   - Mark errors in red if you mispronounce words

5. **Click "Reset Position"** to start tracking from the beginning again

6. **Toggle OFF** to disable the extension on the current page

## Technical Details

### Technologies Used
- **Web Speech API** - For speech recognition (Chrome's built-in speech recognition)
- **Chrome Extension Manifest V3** - Modern extension architecture
- **Content Scripts** - For interacting with webpage content
- **CSS Animations** - For smooth visual feedback

### How It Works

1. **Text Extraction**: The extension walks through the DOM to find all text nodes (excluding scripts and styles)

2. **Word Wrapping**: Each word is wrapped in a `<span>` element for individual tracking

3. **Speech Recognition**: Uses Chrome's Web Speech API (webkitSpeechRecognition) to continuously listen to speech

4. **Word Matching**: Compares spoken words with expected text using fuzzy matching algorithms

5. **Visual Feedback**: Updates highlights and cursor position in real-time as words are read

## Browser Compatibility

- ✅ Chrome/Chromium browsers (best support for Web Speech API)
- ⚠️ Edge (should work but not tested)
- ❌ Firefox (doesn't support Web Speech API)
- ❌ Safari (limited support)

## Permissions Required

- **activeTab**: To interact with the current webpage
- **storage**: To save extension settings
- **host_permissions**: To work on all websites
- **Microphone**: For speech recognition (granted when prompted)

## Troubleshooting

### Speech recognition not working
- Make sure microphone permissions are granted
- Check Chrome settings: `chrome://settings/content/microphone`
- Try refreshing the page after enabling the extension

### Words not highlighting
- Make sure you're speaking clearly and at a moderate pace
- The extension works best in quiet environments
- Try speaking slightly louder

### Cursor not moving
- Check browser console for errors (F12 → Console)
- Make sure the extension is enabled (toggle is ON)
- Try resetting the position using the "Reset Position" button

### Extension not loading
- Make sure all files are in the same folder
- Check that `manifest.json` is valid JSON
- Verify Developer mode is enabled in `chrome://extensions/`

## Future Enhancements

Potential improvements:
- Multi-language support
- Adjustable sensitivity for error detection
- Reading speed statistics
- Customizable highlight colors
- Word-by-word pronunciation guide
- Export reading session data

## License

This project is open source and available for personal and educational use.

## Support

For issues or feature requests, please check the code comments or create an issue in the repository.

