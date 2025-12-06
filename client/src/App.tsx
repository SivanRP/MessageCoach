// importing react hooks
// useMemo for performance, useCallback to prevent re-renders
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

// type definitions
// tone can only be one of these four options
type Tone = "Professional" | "Friendly" | "Concise" | "More Polite";

// interface for the analysis part of the response
interface Analysis {
  perceivedTone: string;
  clarityScore: number;
  riskFlags: string[];
}

// interface for the full result from the api
interface Result {
  rewritten: string;
  analysis: Analysis;
  explanation: string[];
}

function App() {
  // state management
  // inputText - what the user types
  const [inputText, setInputText] = useState<string>("");
  // tone - which tone they selected
  const [tone, setTone] = useState<Tone>("Professional");
  // loading - show spinner while waiting for api
  const [loading, setLoading] = useState<boolean>(false);
  // error - display error messages
  const [error, setError] = useState<string | null>(null);
  // result - store the api response
  const [result, setResult] = useState<Result | null>(null);
  // showValidation - show inline validation errors
  const [showValidation, setShowValidation] = useState<boolean>(false);
  // copied - track if user copied to clipboard
  const [copied, setCopied] = useState<boolean>(false);
  // ref for the textarea so we can focus it
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // auto-focus the textarea when component mounts
  // makes it feel more polished
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  }, []);

  // handle form submission
  // useCallback so it doesn't get recreated on every render
  const handleSubmit = useCallback(async () => {
    // check if they actually entered something
    if (inputText.trim().length === 0) {
      setShowValidation(true);
      setError("Please enter a message first.");
      return;
    }

    // clear any previous errors
    setShowValidation(false);
    setError(null);
    setLoading(true);

    try {
      // call the backend api
      // sending text and tone to /api/message
      const response = await fetch('http://localhost:3000/api/message', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: inputText, tone }),
      });

      // check if request failed
      if (!response.ok) {
        // try to get error message from response
        const errorData = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
        const errorMessage = errorData.error || `Server error: ${response.status}`;
        setError(errorMessage);
        setLoading(false);
        return;
      }

      // parse the response and store it
      const data: Result = await response.json();
      setResult(data);
    } catch (err) {
      // network errors, etc
      setError(err instanceof Error ? err.message : 'Failed to process message. Please try again.');
    } finally {
      // always turn off loading, even if there was an error
      setLoading(false);
    }
  }, [inputText, tone]);

  // keyboard shortcut handler
  // ctrl+enter or cmd+enter to submit
  // this is a nice touch that makes it feel professional
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    // cleanup on unmount
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSubmit]);

  // copy to clipboard function
  // simple but useful feature
  const copyToClipboard = async () => {
    if (result?.rewritten) {
      try {
        await navigator.clipboard.writeText(result.rewritten);
        setCopied(true);
        // reset after 2 seconds
        setTimeout(() => setCopied(false), 2000);
      } catch (err) {
        // clipboard api might fail on some browsers
        console.error('Failed to copy:', err);
      }
    }
  };

  // memoize static styles
  // prevents react from recreating these objects on every render
  // performance optimization i learned about
  const containerStyle = useMemo(() => ({
    minHeight: '100vh',
    padding: '2rem 1rem',
    position: 'relative' as const,
    willChange: 'contents',  // hint to browser for optimization
  }), []);

  const innerContainerStyle = useMemo(() => ({
    maxWidth: '1200px',
    margin: '0 auto',
    position: 'relative' as const,
  }), []);

  return (
    <div style={containerStyle}>
      <div style={innerContainerStyle}>
        {/* header section */}
        {/* wanted it to look clean and professional */}
        <div style={{
          textAlign: 'center',
          marginBottom: '3rem',
          color: 'white',
        }}>
          <h1 style={{
            fontSize: '2.5rem',
            fontWeight: '700',
            margin: '0 0 0.5rem 0',
            textShadow: '0 2px 4px rgba(0,0,0,0.2)',  // subtle shadow for readability
          }}>
            Message Coach
          </h1>
          <p style={{
            fontSize: '1.1rem',
            margin: 0,
            opacity: 0.95,
          }}>
            Tone Rewriter & Risk Analyzer
          </p>
        </div>

        {/* error banner */}
        {/* shows up if api call fails or validation fails */}
        {error && (
          <div style={{
            backgroundColor: '#fee',
            color: '#c33',
            padding: '1rem 1.5rem',
            borderRadius: '8px',
            marginBottom: '1.5rem',
            border: '1px solid #fcc',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          }}>
            {error}
          </div>
        )}

        {/* input card */}
        {/* main form where user enters message and selects tone */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '12px',
          padding: '2rem',
          marginBottom: '2rem',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1), 0 2px 4px rgba(0,0,0,0.06)',
          contain: 'layout style paint',  // css containment for performance
          willChange: 'transform',
        }}>
          <label htmlFor="message" style={{
            display: 'block',
            marginBottom: '0.75rem',
            fontWeight: '600',
            color: '#1a1a1a',
            fontSize: '1rem',
          }}>
            Original Message
          </label>
          <textarea
            id="message"
            ref={textareaRef}
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value);
              // clear validation error if they start typing
              if (showValidation && e.target.value.trim().length > 0) {
                setShowValidation(false);
                setError(null);
              }
            }}
            placeholder="Paste your message here (email, DM, Slack, etc.)..."
            style={{
              width: '100%',
              minHeight: '150px',
              padding: '1rem',
              fontSize: '1rem',
              border: '2px solid #e2e8f0',
              borderRadius: '8px',
              fontFamily: 'inherit',
              resize: 'vertical',  // let them resize if message is long
              boxSizing: 'border-box',
              color: '#1a1a1a',
              backgroundColor: '#fff',
              transition: 'border-color 0.15s ease',
              willChange: 'border-color',
              contain: 'layout style',
            }}
            onFocus={(e) => e.target.style.borderColor = '#667eea'}  // highlight on focus
            onBlur={(e) => e.target.style.borderColor = '#e2e8f0'}
            disabled={loading}
          />
          {/* inline validation message */}
          {showValidation && inputText.trim().length === 0 && (
            <div style={{ color: '#e53e3e', fontSize: '0.875rem', marginTop: '0.5rem' }}>
              Please enter a message first.
            </div>
          )}

          {/* tone selector */}
          {/* radio buttons for the four tone options */}
          <div style={{ marginTop: '1.5rem' }}>
            <label style={{
              display: 'block',
              marginBottom: '0.75rem',
              fontWeight: '600',
              color: '#1a1a1a',
              fontSize: '1rem',
            }}>
              Target Tone
            </label>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',  // responsive grid
              gap: '1rem',
            }}>
              {(["Professional", "Friendly", "Concise", "More Polite"] as Tone[]).map((t) => (
                <label key={t} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  cursor: 'pointer',
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  border: `2px solid ${tone === t ? '#667eea' : '#e2e8f0'}`,  // highlight selected
                  backgroundColor: tone === t ? '#f0f4ff' : '#fff',
                  transition: 'border-color 0.15s ease, background-color 0.15s ease',
                  fontWeight: tone === t ? '600' : '400',
                  color: '#1a1a1a',
                  willChange: tone === t ? 'transform' : 'auto',
                }}>
                  <input
                    type="radio"
                    name="tone"
                    value={t}
                    checked={tone === t}
                    onChange={() => setTone(t)}
                    disabled={loading}
                    style={{ cursor: 'pointer' }}
                  />
                  {t}
                </label>
              ))}
            </div>
          </div>

          {/* submit button */}
          {/* main action button */}
          <button
            onClick={handleSubmit}
            disabled={loading}
            style={{
              width: '100%',
              padding: '1rem 2rem',
              fontSize: '1rem',
              fontWeight: '600',
              backgroundColor: loading ? '#9ca3af' : '#667eea',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: loading ? 'not-allowed' : 'pointer',
              marginTop: '1.5rem',
              transition: 'background-color 0.15s ease, box-shadow 0.15s ease',
              boxShadow: loading ? 'none' : '0 4px 6px rgba(102, 126, 234, 0.3)',
              willChange: 'background-color',
            }}
            onMouseEnter={(e) => {
              // hover effect
              if (!loading) e.currentTarget.style.backgroundColor = '#5568d3';
            }}
            onMouseLeave={(e) => {
              if (!loading) e.currentTarget.style.backgroundColor = '#667eea';
            }}
          >
            {loading ? 'Processing...' : 'Ask Message Coach'}
          </button>
        </div>

        {/* results section */}
        {/* only shows when we have a result from the api */}
        {result && (
          <div style={{ marginTop: '2rem' }}>
            <h2 style={{
              color: 'white',
              fontSize: '1.75rem',
              fontWeight: '600',
              marginBottom: '1.5rem',
              textShadow: '0 2px 4px rgba(0,0,0,0.2)',
            }}>
              Results
            </h2>

            {/* comparison cards */}
            {/* side by side original vs rewritten */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '1.5rem',
              marginBottom: '1.5rem',
              contain: 'layout',
            }}>
              {/* original message card */}
              <div style={{
                backgroundColor: 'white',
                borderRadius: '12px',
                padding: '1.5rem',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1), 0 2px 4px rgba(0,0,0,0.06)',
              }}>
                <h3 style={{
                  margin: '0 0 1rem 0',
                  fontSize: '1.1rem',
                  fontWeight: '600',
                  color: '#1a1a1a',
                }}>
                  Original
                </h3>
                <div style={{
                  padding: '1rem',
                  backgroundColor: '#f7fafc',
                  borderRadius: '8px',
                  minHeight: '120px',
                  whiteSpace: 'pre-wrap',  // preserve line breaks
                  wordWrap: 'break-word',
                  color: '#2d3748',
                  border: '1px solid #e2e8f0',
                  fontSize: '0.95rem',
                  lineHeight: '1.6',
                }}>
                  {inputText}
                </div>
              </div>

              {/* rewritten message card */}
              <div style={{
                backgroundColor: 'white',
                borderRadius: '12px',
                padding: '1.5rem',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1), 0 2px 4px rgba(0,0,0,0.06)',
              }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1rem',
                }}>
                  <h3 style={{
                    margin: 0,
                    fontSize: '1.1rem',
                    fontWeight: '600',
                    color: '#1a1a1a',
                  }}>
                    Rewritten
                  </h3>
                  {/* copy button */}
                  <button
                    onClick={copyToClipboard}
                    style={{
                      padding: '0.5rem 1rem',
                      fontSize: '0.875rem',
                      fontWeight: '500',
                      backgroundColor: copied ? '#48bb78' : '#667eea',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      transition: 'background-color 0.15s ease',
                      willChange: 'background-color',
                    }}
                  >
                    {copied ? '✓ Copied!' : 'Copy'}
                  </button>
                </div>
                <div style={{
                  padding: '1rem',
                  backgroundColor: '#f0fdf4',  // light green background
                  borderRadius: '8px',
                  minHeight: '120px',
                  whiteSpace: 'pre-wrap',
                  wordWrap: 'break-word',
                  color: '#2d3748',
                  border: '1px solid #c6f6d5',
                  fontSize: '0.95rem',
                  lineHeight: '1.6',
                }}>
                  {result.rewritten}
                </div>
              </div>
            </div>

            {/* analysis card */}
            {/* shows perceived tone, clarity score, and risk flags */}
            <div style={{
              backgroundColor: 'white',
              borderRadius: '12px',
              padding: '2rem',
              marginBottom: '1.5rem',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1), 0 2px 4px rgba(0,0,0,0.06)',
              contain: 'layout style paint',
            }}>
              <h3 style={{
                margin: '0 0 1.5rem 0',
                fontSize: '1.25rem',
                fontWeight: '600',
                color: '#1a1a1a',
              }}>
                Analysis
              </h3>
              <div style={{ color: '#2d3748' }}>
                <p style={{ margin: '0 0 1rem 0', fontSize: '1rem' }}>
                  <strong style={{ color: '#1a1a1a' }}>Perceived Tone:</strong>{' '}
                  <span style={{ color: '#4a5568' }}>{result.analysis.perceivedTone}</span>
                </p>
                <p style={{ margin: '0 0 1rem 0', fontSize: '1rem' }}>
                  <strong style={{ color: '#1a1a1a' }}>Clarity Score:</strong>{' '}
                  <span style={{
                    // color code based on score
                    // green for good, yellow for medium, red for bad
                    color: result.analysis.clarityScore >= 70 ? '#48bb78' : result.analysis.clarityScore >= 50 ? '#ed8936' : '#e53e3e',
                    fontWeight: '600',
                  }}>
                    {result.analysis.clarityScore} / 100
                  </span>
                </p>
                <div>
                  <strong style={{ color: '#1a1a1a', display: 'block', marginBottom: '0.5rem' }}>Risk Flags:</strong>
                  {result.analysis.riskFlags.length > 0 ? (
                    <ul style={{
                      margin: 0,
                      paddingLeft: '1.5rem',
                      color: '#4a5568',
                    }}>
                      {result.analysis.riskFlags.map((flag, idx) => (
                        <li key={idx} style={{ marginBottom: '0.5rem' }}>{flag}</li>
                      ))}
                    </ul>
                  ) : (
                    // show message if no risks detected
                    <span style={{ color: '#48bb78', fontStyle: 'italic' }}>
                      No obvious social risks detected.
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* explanation card */}
            {/* bullet points explaining what changed */}
            <div style={{
              backgroundColor: 'white',
              borderRadius: '12px',
              padding: '2rem',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1), 0 2px 4px rgba(0,0,0,0.06)',
              contain: 'layout style paint',
            }}>
              <h3 style={{
                margin: '0 0 1.5rem 0',
                fontSize: '1.25rem',
                fontWeight: '600',
                color: '#1a1a1a',
              }}>
                Explanation
              </h3>
              <ul style={{
                margin: 0,
                paddingLeft: '1.5rem',
                color: '#2d3748',
              }}>
                {result.explanation.map((item, idx) => (
                  <li key={idx} style={{
                    marginBottom: '0.75rem',
                    lineHeight: '1.6',
                  }}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
