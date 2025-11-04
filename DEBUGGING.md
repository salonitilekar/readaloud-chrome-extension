# 🔍 Debugging Guide - ReadAloud Extension

## Quick Fix Steps

### Step 1: Reload the Extension
1. Go to `chrome://extensions/`
2. Find "ReadAloud - Reading Assistant"
3. Click the **reload icon** (🔄) next to it

### Step 2: Open Browser Console
1. On the Wikipedia page, press **F12** (or right-click → Inspect)
2. Click the **"Console"** tab
3. Look for messages starting with `[ReadAloud]`

### Step 3: Check What You See

After enabling the extension, you should see messages like:
- `[ReadAloud] Starting tracking...`
- `[ReadAloud] Found X text nodes`
- `[ReadAloud] Processed X words`
- `[ReadAloud] Cursor created`
- `[ReadAloud] Starting speech recognition...`
- `[ReadAloud] ✅ Speech recognition started`

### Step 4: Check Visual Indicators

You should see:
- ✅ A green notification saying "Listening..." (top-right corner)
- ✅ A blue cursor line under the first word
- ✅ If you speak, words should highlight

## Common Issues & Fixes

### Issue: "No words found on page"
**Fix:** Make sure you're on a page with actual text content (not just images)

### Issue: "Failed to start microphone"
**Fix:** 
1. Go to `chrome://settings/content/microphone`
2. Make sure microphone is allowed
3. Check if Wikipedia is blocked
4. Try refreshing the page

### Issue: "Speech recognition not supported"
**Fix:** Make sure you're using Chrome (not Firefox or Safari)

### Issue: Cursor not visible
**Fix:** 
- Check browser console for errors
- Try scrolling to the top of the page
- The cursor should be a blue line under words

### Issue: Nothing happens when I speak
**Check:**
1. Is microphone working? (try other apps)
2. Are you speaking clearly?
3. Check console for `[ReadAloud] Heard:` messages
4. Make sure you're reading words that match the page text

## Manual Test

1. **Enable extension** (toggle ON)
2. **Open console** (F12)
3. **Say "hello"** clearly
4. **Check console** - should see `[ReadAloud] Heard: hello`
5. **Check page** - "hello" word should highlight if it's on the page

## What to Report

If it's still not working, check console and report:
- What messages appear in console?
- Do you see "Listening..." notification?
- Do you see the cursor?
- Any error messages?

