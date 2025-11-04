// Popup script for ReadAloud extension

// Helper function to send messages to content script with retry
function sendMessageToContentScript(tabId, message, retries = 3) {
  return new Promise((resolve, reject) => {
    // First ping to check if content script is ready
    chrome.tabs.sendMessage(tabId, { action: 'ping' }, (pingResponse) => {
      if (chrome.runtime.lastError) {
        // Content script not loaded, inject it
        if (chrome.scripting && chrome.scripting.executeScript && retries > 0) {
          console.log('Content script not loaded, injecting...');
          chrome.scripting.executeScript({
            target: { tabId: tabId },
            files: ['content.js']
          }).then(() => {
            chrome.scripting.insertCSS({
              target: { tabId: tabId },
              files: ['content.css']
            }).then(() => {
              // Wait for script to initialize
              setTimeout(() => {
                sendMessageToContentScript(tabId, message, retries - 1).then(resolve).catch(reject);
              }, 200);
            }).catch(reject);
          }).catch(reject);
          return;
        } else {
          reject(new Error('Content script not available'));
          return;
        }
      }

      // Content script is ready, send the actual message
      chrome.tabs.sendMessage(tabId, message, (response) => {
        if (chrome.runtime.lastError) {
          if (retries > 0) {
            // Retry after a delay
            setTimeout(() => {
              sendMessageToContentScript(tabId, message, retries - 1).then(resolve).catch(reject);
            }, 100);
          } else {
            reject(new Error(chrome.runtime.lastError.message));
          }
        } else {
          resolve(response);
        }
      });
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('enableToggle');
  const statusIndicator = document.getElementById('statusIndicator');
  const statusText = document.getElementById('statusText');
  const resetBtn = document.getElementById('resetBtn');

  // Load current state
  chrome.storage.sync.get(['readAloudEnabled'], (result) => {
    const enabled = result.readAloudEnabled || false;
    toggle.checked = enabled;
    updateStatus(enabled);
  });

  // Toggle handler
  toggle.addEventListener('change', (e) => {
    const enabled = e.target.checked;
    
    chrome.storage.sync.set({ readAloudEnabled: enabled }, () => {
      updateStatus(enabled);
      
      // Send message to content script
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (!tabs[0]) {
          console.error('No active tab found');
          return;
        }

        // First check if content script is ready
        sendMessageToContentScript(tabs[0].id, { action: 'toggle', enabled: enabled });
      });
    });
  });

  // Reset button handler
  resetBtn.addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs[0]) return;
      
      sendMessageToContentScript(tabs[0].id, { action: 'reset' }).catch(err => {
        console.warn('Could not reset:', err.message);
      });
    });
  });

  function updateStatus(enabled) {
    if (enabled) {
      statusIndicator.className = 'status-indicator active';
      statusText.textContent = 'Active';
    } else {
      statusIndicator.className = 'status-indicator';
      statusText.textContent = 'Disabled';
    }
  }

  // Check if microphone permission is granted
  navigator.permissions.query({ name: 'microphone' }).then((result) => {
    if (result.state === 'denied') {
      const note = document.querySelector('.note');
      if (note) {
        note.textContent = '⚠️ Microphone permission is required. Please enable it in Chrome settings.';
        note.style.color = '#ff4444';
      }
    }
  }).catch(() => {
    // Permission API might not be available
  });
});

