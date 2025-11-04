// ReadAloud Content Script
// Main functionality for reading tracking and highlighting

class ReadAloudTracker {
  constructor() {
    this.isActive = false;
    this.recognition = null;
    this.currentWords = [];
    this.currentWordIndex = 0;
    this.readingCursor = null;
    this.wordElements = [];
    this.originalStyles = new Map();
    this.onWordRead = null;
    this.lastProcessedTranscript = '';
    
    this.init();
  }

  init() {
    // Check if extension is enabled
    chrome.storage.sync.get(['readAloudEnabled'], (result) => {
      if (result.readAloudEnabled) {
        this.startTracking();
      }
    });

    // Listen for messages from popup
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      console.log('[ReadAloud] Received message:', request);
      
      if (request.action === 'toggle') {
        if (request.enabled) {
          this.startTracking();
        } else {
          this.stopTracking();
        }
        sendResponse({ success: true });
      } else if (request.action === 'getStatus') {
        sendResponse({ enabled: this.isActive });
      } else if (request.action === 'reset') {
        this.reset();
        sendResponse({ success: true });
      }
      return true; // Keep channel open for async response
    });

    // Watch for storage changes
    chrome.storage.onChanged.addListener((changes, area) => {
      if (changes.readAloudEnabled) {
        if (changes.readAloudEnabled.newValue) {
          this.startTracking();
        } else {
          this.stopTracking();
        }
      }
    });
  }

  extractTextNodes() {
    // Common selectors for navigation, headers, footers, sidebars, infoboxes, metadata
    const skipSelectors = [
      'nav', 'header', 'footer',
      '#mw-navigation', '#mw-head', '#mw-panel',
      '.mw-jump-link', '.vector-menu', '.mw-sidebar',
      '.navigation', '.sidebar', '.menu',
      '[role="navigation"]', '[role="banner"]', '[role="contentinfo"]',
      '.mw-footer', '.mw-header',
      // Infoboxes and metadata
      '.infobox', '.mw-infobox', '.infobox-wrapper',
      '#coordinates', '.coordinates', '.geo',
      'table', '.reference', '.mw-references-wrap',
      '.hatnote', '.dablink', '.ambox',
      '.thumb', '.gallery', '.mw-editsection',
      '.mw-heading', '.toctitle', '.toc',
      '.mw-cite-backlink', '.noprint'
    ];
    
    // Find main content area (try common selectors)
    let mainContent = document.querySelector('main') || 
                      document.querySelector('#content') ||
                      document.querySelector('article') ||
                      document.querySelector('.mw-parser-output') ||
                      document.querySelector('#mw-content-text') ||
                      document.body;

    // Find the first paragraph that looks like actual article content
    // Skip paragraphs that are too short or look like metadata
    let firstGoodParagraph = null;
    const paragraphs = mainContent.querySelectorAll('p');
    for (const p of paragraphs) {
      const text = p.textContent.trim();
      // Skip if it's coordinates, location, or very short (likely metadata)
      if (!text.match(/^Coordinates\s*:/i) &&
          !text.match(/^Location\s*:/i) &&
          !text.match(/^\d+°[\d′″]+[NS]?\s*\d+°[\d′″]+[EW]?/) &&
          text.length > 50) { // At least 50 characters - likely article content
        firstGoodParagraph = p;
        break;
      }
    }

    // If we didn't find a good paragraph, skip first few and use one
    if (!firstGoodParagraph && paragraphs.length > 0) {
      const skipCount = Math.min(3, paragraphs.length - 1);
      if (skipCount > 0) {
        firstGoodParagraph = paragraphs[skipCount];
      }
    }

    // Start from the first good paragraph or main content
    const articleStart = firstGoodParagraph ? firstGoodParagraph.parentElement : mainContent;

    // Extract all text nodes from the article content
    const walker = document.createTreeWalker(
      articleStart,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: (node) => {
          // Skip script and style tags
          const parent = node.parentElement;
          if (!parent || parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE') {
            return NodeFilter.FILTER_REJECT;
          }
          
          // Skip nodes that come before the first good paragraph
          if (firstGoodParagraph) {
            const position = firstGoodParagraph.compareDocumentPosition(node);
            if (position & Node.DOCUMENT_POSITION_PRECEDING) {
              return NodeFilter.FILTER_REJECT;
            }
          }
          
          // Skip if parent is a table, infobox, or coordinates
          if (parent.closest('table') || 
              parent.closest('.infobox') || 
              parent.closest('#coordinates') ||
              parent.closest('.coordinates')) {
            return NodeFilter.FILTER_REJECT;
          }
          
          // Check if parent is in a skip list
          for (const selector of skipSelectors) {
            if (parent.closest(selector)) {
              return NodeFilter.FILTER_REJECT;
            }
          }
          
          // Skip if parent has common navigation/UI classes
          const parentClasses = parent.className || '';
          if (typeof parentClasses === 'string') {
            const skipClasses = ['nav', 'menu', 'sidebar', 'header', 'footer', 'toolbar', 'button', 'infobox', 'coordinates', 'reference', 'thumb'];
            if (skipClasses.some(skip => parentClasses.toLowerCase().includes(skip))) {
              return NodeFilter.FILTER_REJECT;
            }
          }
          
          // Skip if parent is a heading (h1-h6) - we want paragraph content
          if (parent.tagName && parent.tagName.match(/^H[1-6]$/)) {
            return NodeFilter.FILTER_REJECT;
          }
          
          // Only include nodes with meaningful text
          const text = node.textContent.trim();
          if (text.length === 0) {
            return NodeFilter.FILTER_REJECT;
          }
          
          // Skip if it looks like coordinates or metadata
          if (text.match(/^\d+°[\d′″]+[NS]?\s*\d+°[\d′″]+[EW]?/) || 
              text.match(/^Coordinates\s*:/i) ||
              text.match(/^Location\s*:/i)) {
            return NodeFilter.FILTER_REJECT;
          }
          
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    const textNodes = [];
    let node;
    while (node = walker.nextNode()) {
      textNodes.push(node);
    }

    return textNodes;
  }

  processTextIntoWords() {
    const textNodes = this.extractTextNodes();
    console.log(`[ReadAloud] Found ${textNodes.length} text nodes`);
    this.wordElements = [];
    this.currentWordIndex = 0;

    textNodes.forEach(textNode => {
      const text = textNode.textContent;
      // Split text while preserving whitespace
      const parts = text.split(/(\s+)/);
      
      // Create a wrapper for the entire text node
      const wrapper = document.createElement('span');
      wrapper.className = 'readaloud-wrapper';
      wrapper.style.display = 'inline';
      
      parts.forEach(part => {
        if (part.trim().length > 0) {
          // Create a span wrapper for each word
          const span = document.createElement('span');
          span.className = 'readaloud-word';
          span.textContent = part;
          span.dataset.originalWord = part.toLowerCase().replace(/[^\w]/g, '');
          wrapper.appendChild(span);
          
          this.wordElements.push({
            element: span,
            word: part.toLowerCase().replace(/[^\w]/g, ''),
            originalWord: part,
            textNode: textNode
          });
        } else if (part.length > 0) {
          // Preserve whitespace
          wrapper.appendChild(document.createTextNode(part));
        }
      });

      // Replace text node with wrapper
      const parent = textNode.parentNode;
      if (parent && wrapper.childNodes.length > 0) {
        parent.replaceChild(wrapper, textNode);
      }
    });
    
    console.log(`[ReadAloud] Processed ${this.wordElements.length} words`);
    
    // Log first few words for debugging
    if (this.wordElements.length > 0) {
      const firstFewWords = this.wordElements.slice(0, 10).map(w => w.originalWord).join(' ');
      console.log(`[ReadAloud] First 10 words: "${firstFewWords}..."`);
    }
    
    // Position cursor at first word initially
    if (this.wordElements.length > 0 && this.readingCursor) {
      setTimeout(() => {
        const firstWord = this.wordElements[0].element;
        const rect = firstWord.getBoundingClientRect();
        this.readingCursor.style.position = 'fixed';
        this.readingCursor.style.left = `${rect.left}px`;
        this.readingCursor.style.top = `${rect.top + rect.height}px`;
        this.readingCursor.style.width = `${rect.width}px`;
        this.readingCursor.style.display = 'block';
        console.log(`[ReadAloud] Initial cursor position at first word: "${this.wordElements[0].originalWord}"`);
      }, 100);
    }
  }

  createReadingCursor() {
    if (this.readingCursor) {
      this.readingCursor.remove();
    }

    this.readingCursor = document.createElement('div');
    this.readingCursor.className = 'readaloud-cursor';
    this.readingCursor.style.position = 'fixed'; // Use fixed positioning for viewport-relative
    this.readingCursor.style.zIndex = '999999';
    document.body.appendChild(this.readingCursor);
    console.log('[ReadAloud] Cursor created');
  }

  showStatusIndicator(message, isError = false) {
    // Remove existing indicator
    let indicator = document.getElementById('readaloud-status');
    if (indicator) {
      indicator.remove();
    }

    // Create new indicator
    indicator = document.createElement('div');
    indicator.id = 'readaloud-status';
    indicator.textContent = message;
    indicator.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: ${isError ? '#ff4444' : '#4caf50'};
      color: white;
      padding: 10px 20px;
      border-radius: 8px;
      z-index: 9999999;
      font-family: Arial, sans-serif;
      font-size: 14px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.3);
      animation: slideIn 0.3s ease;
    `;
    document.body.appendChild(indicator);

    // Auto-remove after 3 seconds
    setTimeout(() => {
      if (indicator && indicator.parentNode) {
        indicator.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => indicator.remove(), 300);
      }
    }, 3000);
  }

  highlightWord(index, isError = false) {
    if (index < 0 || index >= this.wordElements.length) return;

    // Remove previous highlights
    this.wordElements.forEach((item, i) => {
      if (i !== index) {
        item.element.classList.remove('readaloud-reading', 'readaloud-error');
      }
    });

    const item = this.wordElements[index];
    
    if (isError) {
      item.element.classList.add('readaloud-error');
    } else {
      item.element.classList.add('readaloud-reading');
    }

    // Position cursor (getBoundingClientRect is already viewport-relative)
    const rect = item.element.getBoundingClientRect();
    if (this.readingCursor) {
      this.readingCursor.style.position = 'fixed'; // Use fixed positioning
      this.readingCursor.style.left = `${rect.left}px`;
      this.readingCursor.style.top = `${rect.top + rect.height}px`;
      this.readingCursor.style.width = `${rect.width}px`;
      this.readingCursor.style.display = 'block';
      console.log(`[ReadAloud] Cursor at word ${index}: "${item.originalWord}" at (${rect.left}, ${rect.top + rect.height})`);
    }

    // Scroll into view
    item.element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
  }

  initializeSpeechRecognition() {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      console.error('Speech recognition not supported');
      return false;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.recognition = new SpeechRecognition();
    
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.lang = 'en-US'; // Can be made configurable

    this.recognition.onstart = () => {
      console.log('[ReadAloud] ✅ Speech recognition started');
      // Show visual indicator
      this.showStatusIndicator('Listening...');
    };

    this.recognition.onresult = (event) => {
      const results = event.results;
      let fullTranscript = '';
      
      // Get full transcript from all results (cumulative)
      for (let i = 0; i < results.length; i++) {
        fullTranscript += results[i][0].transcript + ' ';
      }
      
      const transcript = fullTranscript.toLowerCase().trim();
      const currentResult = results[results.length - 1];
      
      // Process interim results for real-time feedback
      if (!currentResult.isFinal) {
        this.processInterimResult(transcript);
      } else {
        // Process only new words since last processed transcript
        this.processSpeechResult(transcript);
        this.lastProcessedTranscript = transcript;
      }
    };

    this.recognition.onerror = (event) => {
      console.error('[ReadAloud] Speech recognition error:', event.error);
      
      // Handle different error types
      if (event.error === 'no-speech') {
        // "no-speech" is normal - just means user isn't speaking
        // Don't restart, just wait for speech
        console.log('[ReadAloud] Waiting for speech...');
        return;
      } else if (event.error === 'audio-capture') {
        this.showStatusIndicator('Microphone not found', true);
        alert('No microphone detected. Please connect a microphone.');
        this.isActive = false;
        return;
      } else if (event.error === 'not-allowed') {
        this.showStatusIndicator('Microphone permission denied', true);
        alert('Microphone permission denied. Please allow microphone access in Chrome settings.');
        this.isActive = false;
        return;
      } else if (event.error === 'network') {
        this.showStatusIndicator('Network error', true);
        console.warn('[ReadAloud] Network error - speech recognition may not work');
        // Try to restart after a delay
        setTimeout(() => {
          if (this.isActive && this.recognition) {
            this.restartRecognition();
          }
        }, 2000);
        return;
      }
      
      // For other errors, show indicator but don't restart aggressively
      this.showStatusIndicator(`Error: ${event.error}`, true);
    };

    this.recognition.onend = () => {
      console.log('[ReadAloud] Speech recognition ended');
      // Auto-restart if still active
      if (this.isActive) {
        setTimeout(() => {
          if (this.isActive && this.recognition) {
            this.restartRecognition();
          }
        }, 100);
      }
    };

    return true;
  }

  restartRecognition() {
    if (!this.recognition || !this.isActive) return;
    
    try {
      // Check if recognition is already running
      // We can't directly check state, so we catch the error
      this.recognition.stop();
      setTimeout(() => {
        if (this.isActive && this.recognition) {
          try {
            console.log('[ReadAloud] Restarting speech recognition...');
            this.recognition.start();
          } catch (e) {
            // If it's already started, that's fine
            if (e.name !== 'InvalidStateError') {
              console.error('[ReadAloud] Failed to restart:', e);
            }
          }
        }
      }, 100);
    } catch (e) {
      // If stop() fails, try to start anyway
      if (this.isActive && this.recognition) {
        try {
          this.recognition.start();
        } catch (startError) {
          if (startError.name !== 'InvalidStateError') {
            console.error('[ReadAloud] Failed to start:', startError);
          }
        }
      }
    }
  }

  processInterimResult(transcript) {
    // Show interim feedback on current word being read
    if (this.currentWordIndex < this.wordElements.length) {
      const spokenWords = transcript.split(/\s+/).filter(w => w.length > 0);
      if (spokenWords.length > 0) {
        const lastSpoken = spokenWords[spokenWords.length - 1].toLowerCase().replace(/[^\w]/g, '');
        const currentItem = this.wordElements[this.currentWordIndex];
        const expectedWord = currentItem.word.toLowerCase().replace(/[^\w]/g, '');
        
        // Light highlight for interim result
        this.highlightWord(this.currentWordIndex, false);
      }
    }
  }

  processSpeechResult(transcript) {
    console.log('[ReadAloud] Heard:', transcript);
    console.log('[ReadAloud] Current word index:', this.currentWordIndex);
    
    // Get only new words since last processed transcript
    let newText = transcript;
    if (this.lastProcessedTranscript) {
      // Remove already processed text from the beginning
      if (transcript.startsWith(this.lastProcessedTranscript)) {
        newText = transcript.slice(this.lastProcessedTranscript.length).trim();
      } else {
        // If transcript doesn't start with last processed, process everything
        // (might happen if recognition restarted)
        newText = transcript;
      }
    }
    
    const newWords = newText.split(/\s+/).filter(w => w.length > 0);
    console.log('[ReadAloud] New words to process:', newWords);
    
    // Process new words one at a time
    newWords.forEach((spokenWord) => {
      if (this.currentWordIndex >= this.wordElements.length) {
        console.log('[ReadAloud] Reached end of text');
        return;
      }

      // Skip punctuation-only words automatically before matching
      let attempts = 0;
      const maxAttempts = 10; // Prevent infinite loops
      
      while (this.currentWordIndex < this.wordElements.length && attempts < maxAttempts) {
        attempts++;
        const currentItem = this.wordElements[this.currentWordIndex];
        const originalWord = currentItem.originalWord.trim();
        
        // Check if current word is punctuation-only (no letters/numbers)
        const isPunctuationOnly = /^[^\w\s]+$/.test(originalWord);
        
        if (isPunctuationOnly) {
          // Skip punctuation automatically
          console.log(`[ReadAloud] ⏭️ Skipping punctuation: "${originalWord}"`);
          this.currentWordIndex++;
          continue;
        }
        
        const expectedWord = currentItem.word.toLowerCase().replace(/[^\w]/g, '');
        const spokenWordClean = spokenWord.toLowerCase().replace(/[^\w]/g, '');

        // If expected word is empty after cleaning (was all punctuation), skip it
        if (expectedWord.length === 0) {
          console.log(`[ReadAloud] ⏭️ Skipping punctuation-only word: "${originalWord}"`);
          this.currentWordIndex++;
          continue;
        }

        console.log(`[ReadAloud] Comparing: spoken="${spokenWordClean}" vs expected="${expectedWord}" (index ${this.currentWordIndex}, actual word: "${originalWord}")`);

        // Enhanced word matching with fuzzy matching
        const exactMatch = expectedWord === spokenWordClean;
        const prefixMatch = expectedWord.length > 2 && (
          expectedWord.startsWith(spokenWordClean) ||
          spokenWordClean.startsWith(expectedWord)
        );
        const fuzzyMatch = this.levenshteinDistance(expectedWord, spokenWordClean) <= Math.max(1, Math.floor(expectedWord.length * 0.2));
        
        const isMatch = exactMatch || prefixMatch || fuzzyMatch;

        if (isMatch) {
          console.log(`[ReadAloud] ✅ Match! Highlighting word: "${originalWord}"`);
          this.highlightWord(this.currentWordIndex, false);
          this.currentWordIndex++;
          break; // Move to next spoken word
        } else {
          // Word doesn't match - check if we should skip or mark as error
          // If it's a very short expected word (1-2 chars), might be punctuation-related, skip it
          if (expectedWord.length <= 2 && originalWord.length <= 2) {
            console.log(`[ReadAloud] ⏭️ Skipping short word that doesn't match: "${originalWord}"`);
            this.currentWordIndex++;
            continue; // Try next word
          }
          
          // Mark as error and advance
          console.log(`[ReadAloud] ❌ No match. Expected: "${originalWord}", Got: "${spokenWord}"`);
          this.highlightWord(this.currentWordIndex, true);
          this.currentWordIndex++;
          break; // Move to next spoken word
        }
      }
    });
  }

  // Simple Levenshtein distance for fuzzy matching
  levenshteinDistance(str1, str2) {
    const matrix = [];
    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }
    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }
    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }
    return matrix[str2.length][str1.length];
  }

  startTracking() {
    if (this.isActive) {
      console.log('[ReadAloud] Already active');
      return;
    }

    console.log('[ReadAloud] Starting tracking...');
    this.isActive = true;
    this.lastProcessedTranscript = '';
    
    this.showStatusIndicator('Processing page text...');
    this.processTextIntoWords();
    this.createReadingCursor();

    if (this.wordElements.length === 0) {
      console.warn('[ReadAloud] No words found on page');
      this.showStatusIndicator('No text found on this page', true);
      this.isActive = false;
      return;
    }

    if (this.initializeSpeechRecognition()) {
      try {
        console.log('[ReadAloud] Starting speech recognition...');
        this.recognition.start();
      } catch (error) {
        console.error('[ReadAloud] Failed to start speech recognition:', error);
        this.showStatusIndicator('Failed to start microphone', true);
        alert('Failed to start speech recognition. Please check microphone permissions.\n\nGo to: chrome://settings/content/microphone');
        this.isActive = false;
      }
    } else {
      this.showStatusIndicator('Speech recognition not supported', true);
      alert('Speech recognition is not supported in this browser. Please use Chrome.');
      this.isActive = false;
    }
  }

  stopTracking() {
    this.isActive = false;

    if (this.recognition) {
      this.recognition.stop();
      this.recognition = null;
    }

    // Remove highlights
    this.wordElements.forEach(item => {
      item.element.classList.remove('readaloud-reading', 'readaloud-error');
    });

    // Remove cursor
    if (this.readingCursor) {
      this.readingCursor.remove();
      this.readingCursor = null;
    }

    // Restore original text
    // This would require keeping track of original nodes, which we can simplify
  }

  reset() {
    this.currentWordIndex = 0;
    this.lastProcessedTranscript = '';
    this.wordElements.forEach(item => {
      item.element.classList.remove('readaloud-reading', 'readaloud-error');
    });
    if (this.readingCursor && this.wordElements.length > 0) {
      const firstWord = this.wordElements[0].element;
      const rect = firstWord.getBoundingClientRect();
      this.readingCursor.style.left = `${rect.left}px`;
      this.readingCursor.style.top = `${rect.top + rect.height}px`;
      this.readingCursor.style.width = `${rect.width}px`;
      this.readingCursor.style.display = 'block';
    } else if (this.readingCursor) {
      this.readingCursor.style.display = 'none';
    }
  }
}

// Initialize tracker when content script loads
let tracker = null;

// Initialize immediately
function initializeTracker() {
  if (!tracker) {
    tracker = new ReadAloudTracker();
    // Notify that content script is ready
    console.log('[ReadAloud] Content script initialized and ready');
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeTracker);
} else {
  initializeTracker();
}

// Global message listener for ping (before tracker is initialized)
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'ping') {
    sendResponse({ ready: true });
    return true;
  }
});

