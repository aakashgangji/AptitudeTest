import React, { useState, useEffect } from 'react';
import './App.css';

// Error boundary component
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  // eslint-disable-next-line react/prop-types

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '20px', textAlign: 'center' }}>
          <h2>Something went wrong</h2>
          <p>Please refresh the page to try again.</p>
          <button onClick={() => window.location.reload()}>
            Refresh Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

// Use proxy in development (HTTPS), network IP for mobile access
const API_BASE_URL = (() => {
  // If we're on HTTPS (development with proxy), use relative URLs
  if (window.location.protocol === 'https:') {
    return ''; // Use relative URLs to hit the proxy
  }
  // For HTTP (mobile/network access), use network IP
  return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
    ? 'http://localhost:8000' 
    : `http://${window.location.hostname}:8000`;
})();

function App() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState(null);
  const [apiStatus, setApiStatus] = useState('checking');
  const [voiceInitError, setVoiceInitError] = useState(false);
  const [isDarkTheme, setIsDarkTheme] = useState(true);

  useEffect(() => {
    // Add global error handling for browser extensions
    const handleGlobalError = (event) => {
      console.warn('Global error caught:', event.error);
      // Don't show these errors to users as they're usually from extensions
    };

    const handleUnhandledRejection = (event) => {
      console.warn('Unhandled promise rejection:', event.reason);
      // Don't show these errors to users as they're usually from extensions
    };

    window.addEventListener('error', handleGlobalError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    // Initialize speech recognition with better error handling
    const initializeSpeechRecognition = () => {
      try {
        // Check for speech recognition support
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (!SpeechRecognition) {
          console.warn('Speech recognition not supported in this browser');
          setVoiceInitError(true);
          return;
        }

        // Check if we're on mobile and if HTTPS is required
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        const isSecureContext = window.isSecureContext || window.location.protocol === 'https:';
        
        if (isMobile && !isSecureContext) {
          console.warn('Mobile browsers require HTTPS for voice recognition');
          setError('Voice typing requires HTTPS on mobile. Please use manual typing or try Chrome mobile.');
          setVoiceInitError(true);
          return;
        }

        const recognitionInstance = new SpeechRecognition();
      
      recognitionInstance.continuous = false;
      recognitionInstance.interimResults = false;
      recognitionInstance.lang = 'en-US';
      recognitionInstance.maxAlternatives = 1;
      
      // Try different configurations for better compatibility
      if (navigator.userAgent.includes('Chrome')) {
        recognitionInstance.grammars = null;
      }
      
      // Add timeout to prevent hanging
      recognitionInstance.onstart = () => {
        console.log('Voice recognition started');
        setIsListening(true);
        setError('');
        
        // Set a timeout to prevent hanging
        setTimeout(() => {
          if (isListening) {
            console.log('Voice recognition timeout');
            recognitionInstance.stop();
          }
        }, 10000); // 10 second timeout
      };

      recognitionInstance.onresult = (event) => {
        console.log('Voice recognition result:', event);
        const transcript = event.results[0][0].transcript;
        setQuestion(prev => prev + (prev ? ' ' : '') + transcript);
        setIsListening(false);
      };

      recognitionInstance.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        
        let errorMessage = 'Voice recognition failed. ';
        switch(event.error) {
          case 'not-allowed':
            errorMessage += 'Microphone access denied. Please allow microphone access and try again.';
            break;
          case 'no-speech':
            errorMessage += 'No speech detected. Please try speaking again.';
            break;
          case 'network':
            errorMessage += 'Network error. Voice recognition requires internet connection. Please check your connection and try again.';
            break;
          case 'service-not-allowed':
            errorMessage += 'Voice recognition service not available. Please try again later.';
            break;
          case 'aborted':
            errorMessage += 'Voice recognition was interrupted. Please try again.';
            break;
          default:
            errorMessage += `Error: ${event.error}. Please try again.`;
        }
        setError(errorMessage);
      };

      recognitionInstance.onend = () => {
        console.log('Voice recognition ended');
        setIsListening(false);
      };

        setRecognition(recognitionInstance);
        console.log('Speech recognition initialized successfully');
      } catch (error) {
        console.error('Error creating speech recognition instance:', error);
        setVoiceInitError(true);
      }
    };

    // Initialize speech recognition
    initializeSpeechRecognition();

    // Check API health
    checkApiHealth();

    // Cleanup function
    return () => {
      window.removeEventListener('error', handleGlobalError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, [isListening]);

  const checkApiHealth = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/health`);
      const data = await response.json();
      setApiStatus(data.status === 'healthy' ? 'healthy' : 'unhealthy');
    } catch (error) {
      console.error('API health check failed:', error);
      setApiStatus('unhealthy');
    }
  };

  const startVoiceTyping = () => {
    if (recognition && !isListening) {
      setError('');
      try {
        recognition.start();
      } catch (error) {
        console.error('Failed to start voice recognition:', error);
        setError('Failed to start voice recognition. Please try again.');
      }
    } else if (!recognition) {
      setError('Voice recognition is not available. Please use Chrome, Safari, or Edge browser.');
    }
  };

  const retryVoiceTyping = () => {
    setError('');
    if (recognition) {
      try {
        recognition.start();
      } catch (error) {
        console.error('Failed to retry voice recognition:', error);
        setError('Failed to start voice recognition. Please check your internet connection.');
      }
    }
  };

  const retryVoiceInitialization = () => {
    setVoiceInitError(false);
    setError('');
    
    // Reinitialize speech recognition
    const initializeSpeechRecognition = () => {
      try {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (!SpeechRecognition) {
          setVoiceInitError(true);
          return;
        }

        // Check mobile and HTTPS requirements
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        const isSecureContext = window.isSecureContext || window.location.protocol === 'https:';
        
        if (isMobile && !isSecureContext) {
          setError('Mobile browsers require HTTPS for voice recognition. Try using Chrome mobile or use manual typing.');
          setVoiceInitError(true);
          return;
        }

        const recognitionInstance = new SpeechRecognition();
        recognitionInstance.continuous = false;
        recognitionInstance.interimResults = false;
        recognitionInstance.lang = 'en-US';
        recognitionInstance.maxAlternatives = 1;

        recognitionInstance.onstart = () => {
          console.log('Voice recognition started');
          setIsListening(true);
          setError('');
        };

        recognitionInstance.onresult = (event) => {
          console.log('Voice recognition result:', event);
          const transcript = event.results[0][0].transcript;
          setQuestion(prev => prev + (prev ? ' ' : '') + transcript);
          setIsListening(false);
        };

        recognitionInstance.onerror = (event) => {
          console.error('Speech recognition error:', event.error);
          setIsListening(false);
          
          let errorMessage = 'Voice recognition failed. ';
          switch(event.error) {
            case 'not-allowed':
              errorMessage += 'Microphone access denied. Please allow microphone access and try again.';
              break;
            case 'no-speech':
              errorMessage += 'No speech detected. Please try speaking again.';
              break;
            case 'network':
              errorMessage += 'Network error. Voice recognition requires internet connection. Please check your connection and try again.';
              break;
            case 'service-not-allowed':
              errorMessage += 'Voice recognition service not available. Please try again later.';
              break;
            case 'aborted':
              errorMessage += 'Voice recognition was interrupted. Please try again.';
              break;
            default:
              errorMessage += `Error: ${event.error}. Please try again.`;
          }
          setError(errorMessage);
        };

        recognitionInstance.onend = () => {
          console.log('Voice recognition ended');
          setIsListening(false);
        };

        setRecognition(recognitionInstance);
        console.log('Speech recognition reinitialized successfully');
      } catch (error) {
        console.error('Error reinitializing speech recognition:', error);
        setVoiceInitError(true);
      }
    };

    initializeSpeechRecognition();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!question.trim()) {
      setError('Please enter a question');
      return;
    }

    setLoading(true);
    setError('');
    setAnswer('');

    try {
      const response = await fetch(`${API_BASE_URL}/ask`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ question: question.trim() }),
      });

      const data = await response.json();

      if (data.success) {
        setAnswer(data.answer);
      } else {
        setError(data.error || 'Failed to get answer');
      }
    } catch (err) {
      console.error('API request failed:', err);
      setError('Failed to connect to the AI service. Please ensure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const clearAll = () => {
    setQuestion('');
    setAnswer('');
    setError('');
  };

  const toggleTheme = () => {
    setIsDarkTheme(!isDarkTheme);
  };

  return (
    <div className={`app ${isDarkTheme ? 'dark-theme' : 'light-theme'}`}>
      <div className="container">
        <div className="header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h1>🧠 Aptitude Test AI Assistant</h1>
            <button
              onClick={toggleTheme}
              className="theme-toggle"
              title={isDarkTheme ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {isDarkTheme ? '☀️' : '🌙'}
            </button>
          </div>
          <p>Ask any aptitude test question and get AI-powered solutions</p>
          <div style={{ marginTop: '10px' }}>
            <span className={`status-indicator status-${apiStatus}`}></span>
            API Status: {apiStatus === 'healthy' ? 'Connected' : 'Disconnected'}
            {recognition && (
              <span style={{ marginLeft: '15px', color: '#4caf50' }}>
                🎤 Voice typing available
              </span>
            )}
            {!recognition && !voiceInitError && (
              <span style={{ marginLeft: '15px', color: '#ff9800' }}>
                ⚠️ Voice typing not supported
              </span>
            )}
            {voiceInitError && (
              <span style={{ marginLeft: '15px', color: '#f44336' }}>
                ❌ Voice typing failed to initialize
              </span>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="question-section">
          <textarea
            className="question-input"
            placeholder="Enter your aptitude test question here... (e.g., 'If 2x + 5 = 15, what is the value of x?')"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={loading}
          />
          
          <div className="controls">
            <button
              type="button"
              className="voice-button"
              onClick={startVoiceTyping}
              disabled={isListening || loading || !recognition}
              title={!recognition ? 'Voice typing not supported in this browser' : 'Click to start voice typing'}
            >
              {(() => {
                if (isListening) return '🎤 Listening...';
                if (recognition) return '🎤 Voice Type';
                return '🎤 Not Supported';
              })()}
            </button>
            
            <button
              type="submit"
              className="submit-button"
              disabled={loading || !question.trim()}
            >
              {loading ? 'Getting Answer...' : 'Get Answer'}
            </button>
            
            <button
              type="button"
              className="submit-button"
              onClick={clearAll}
              style={{ background: '#6c757d' }}
            >
              Clear All
            </button>
          </div>
        </form>

        {loading && (
          <div className="loading">
            <div className="spinner"></div>
            Processing your question...
          </div>
        )}

        {error && (
          <div className="error">
            {error}
            {error.includes('Network error') && (
              <div style={{ marginTop: '10px' }}>
                <button 
                  onClick={retryVoiceTyping}
                  style={{
                    background: '#4caf50',
                    color: 'white',
                    border: 'none',
                    padding: '8px 16px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    marginRight: '10px'
                  }}
                >
                  🔄 Retry Voice Typing
                </button>
                <span style={{ fontSize: '14px', color: '#666' }}>
                  Or try typing your question manually
                </span>
              </div>
            )}
          </div>
        )}

        {voiceInitError && (
          <div className="error">
            <strong>Voice typing initialization failed</strong>
            <p>
              {/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) && window.location.protocol !== 'https:' 
                ? 'Mobile browsers require HTTPS for voice recognition. Try using Chrome mobile or use manual typing.'
                : 'This could be due to browser compatibility or network issues.'
              }
            </p>
            <div style={{ marginTop: '10px' }}>
              <button 
                onClick={retryVoiceInitialization}
                style={{
                  background: '#2196f3',
                  color: 'white',
                  border: 'none',
                  padding: '8px 16px',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  marginRight: '10px'
                }}
              >
                🔄 Retry Voice Setup
              </button>
              <span style={{ fontSize: '14px', color: '#666' }}>
                Or use manual typing instead
              </span>
            </div>
            {/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) && (
              <div style={{ marginTop: '10px', fontSize: '14px', color: '#666' }}>
                <strong>Mobile Tips:</strong>
                <ul style={{ marginTop: '5px', paddingLeft: '20px' }}>
                  <li>Try Chrome mobile browser</li>
                  <li>Ensure microphone permissions are allowed</li>
                  <li>Use manual typing as fallback</li>
                </ul>
              </div>
            )}
          </div>
        )}

        {answer && (
          <div className="answer-section">
            <div className="answer-header">
              <span>🤖 AI Answer:</span>
            </div>
            <div className="answer-content">
              {answer}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Wrap App with ErrorBoundary
const AppWithErrorBoundary = () => (
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

export default AppWithErrorBoundary;
