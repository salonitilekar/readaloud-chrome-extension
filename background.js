// Background service worker for ReadAloud extension

// Handle extension installation
chrome.runtime.onInstalled.addListener(() => {
  console.log('ReadAloud extension installed');
  
  // Set default enabled state
  chrome.storage.sync.set({ readAloudEnabled: false });
});

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'log') {
    console.log('[ReadAloud]', request.message);
  }
  return true;
});

