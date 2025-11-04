# 🚀 How to Run ReadAloud Extension

## Quick Start (5 minutes)

### Step 1: Open Chrome Extensions Page
1. Open Google Chrome browser
2. Type in the address bar: `chrome://extensions/`
3. Press Enter

### Step 2: Enable Developer Mode
1. Look for a toggle switch labeled **"Developer mode"** in the top-right corner
2. Turn it **ON** (it should turn blue/highlighted)

### Step 3: Load the Extension
1. Click the **"Load unpacked"** button (top-left area)
2. Navigate to and select the folder: `/Users/salonitilekar/readaloud`
3. Click **"Select"** or **"Open"**

### Step 4: Grant Microphone Permission
1. Chrome will ask for microphone permission - click **"Allow"**
2. If you don't see a prompt, you may need to manually grant it:
   - Go to `chrome://settings/content/microphone`
   - Make sure microphone access is allowed
   - Check if there are any blocked sites

### Step 5: Use the Extension!
1. Go to any website with text (try a news article or Wikipedia page)
2. Look for the ReadAloud icon in Chrome's toolbar (top-right area, near the address bar)
   - If you don't see it, click the puzzle piece icon (🧩) to see all extensions
3. Click the ReadAloud icon
4. Toggle **"Enable Reading Assistant"** to **ON**
5. Start reading the text on the page aloud!

## Visual Guide

```
Chrome Browser
├── Address Bar: chrome://extensions/
├── Top Right: [Developer mode] ← Toggle ON
├── Top Left: [Load unpacked] ← Click this
└── Select folder: /Users/salonitilekar/readaloud
```

## Testing It Works

1. Go to: https://en.wikipedia.org/wiki/Hello
2. Click ReadAloud extension icon
3. Toggle it ON
4. Read the first sentence: "Hello is a salutation or greeting in the English language"
5. You should see:
   - Words highlighted in blue as you read
   - A cursor moving along
   - Words turn red if mispronounced

## Troubleshooting

### Extension icon not showing?
- Click the puzzle piece (🧩) icon in Chrome toolbar
- Pin ReadAloud to toolbar

### "Load unpacked" button grayed out?
- Make sure Developer mode is ON

### Microphone not working?
- Check: `chrome://settings/content/microphone`
- Make sure microphone is not blocked
- Try refreshing the page

### No highlighting happening?
- Open browser console (Press F12, go to Console tab)
- Look for any error messages
- Make sure you're speaking clearly and the microphone is working

### Extension not loading?
- Make sure all files are in the same folder
- Check that `manifest.json` exists
- Verify Developer mode is enabled

## Quick Commands

```bash
# Navigate to extension folder (if needed)
cd /Users/salonitilekar/readaloud

# View files (should see manifest.json, content.js, etc.)
ls -la
```

## Next Steps

Once it's loaded:
- ✅ Extension stays loaded until you remove it
- ✅ Works on any webpage automatically
- ✅ Just toggle ON/OFF from the popup
- ✅ No need to reload unless you change the code

## Removing the Extension

If you want to remove it:
1. Go to `chrome://extensions/`
2. Find "ReadAloud - Reading Assistant"
3. Click "Remove"

That's it! The extension is now ready to use. 🎉

