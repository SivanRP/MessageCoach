// loading env vars from .env file
require('dotenv').config();
const express = require('express');
const cors = require('cors');

// setting up express app
const app = express();
const PORT = process.env.PORT || 3000;

// middleware setup
// need cors so frontend can talk to backend
app.use(cors({
  origin: 'http://localhost:5173'  // my vite dev server
}));
// parse json bodies automatically
app.use(express.json());

// main endpoint - this is where the magic happens!
// takes a message and tone, sends to gemini, gets back rewritten version
app.post('/api/message', async (req, res) => {
  try {
    // extract text and tone from request body
    const { text, tone } = req.body;

    // validation - gotta check if they actually sent something
    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: "Message text is required." });
    }

    // validate tone - default to professional if they send something weird
    // had to do this cause sometimes the frontend might send bad data
    const validTones = ["Professional", "Friendly", "Concise", "More Polite"];
    const selectedTone = validTones.includes(tone) ? tone : "Professional";

    // building the prompt for gemini
    // gemini doesn't use separate system/user messages like openai, so i combine them
    // this was annoying to figure out but it works now
    const fullPrompt = `You are Message Coach, an assistant that analyzes and rewrites human messages. You must always respond with strict JSON that can be parsed by a backend service. No extra commentary, no markdown.

JSON schema:
{
  "rewritten": "string",
  "analysis": {
    "perceivedTone": "string",
    "clarityScore": number,
    "riskFlags": ["string", "..."]
  },
  "explanation": ["string", "..."]
}

Original message:

${text}

Target tone: ${selectedTone} (one of: Professional, Friendly, Concise, More Polite).

Analyze how this original message is likely to be perceived by the reader.

Rewrite the message in the target tone while preserving the meaning.

Explain in 3–5 short bullet points what you changed and why.

Provide:
- analysis.perceivedTone: short natural-language label for the original message tone.
- analysis.clarityScore: number from 0 to 100, where 100 is very clear.
- analysis.riskFlags: list any potential misinterpretations or social risks you see.

Respond ONLY with valid JSON matching the schema above. Do not add backticks, markdown, or any text outside the JSON.`;

    // calling gemini api
    // get api key from env (dont hardcode it!)
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "Gemini API key not configured." });
    }

    // using gemini-2.5-flash cause it's fast and cheap
    // tried gemini-pro first but it was too slow
    const model = 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    // make the api call
    // using fetch cause it's built into node 18+
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: fullPrompt
          }]
        }],
        generationConfig: {
          temperature: 0.7,  // not too creative, not too boring
          responseMimeType: 'application/json'  // force json output
        }
      })
    });

    // check if the api call worked
    if (!response.ok) {
      const errorData = await response.text();
      console.error('Gemini API error:', response.status, errorData);
      // try to parse error and return helpful message
      try {
        const errorJson = JSON.parse(errorData);
        return res.status(500).json({ error: errorJson.error?.message || "Failed to call AI service." });
      } catch {
        // if we can't parse error, just return first 100 chars
        return res.status(500).json({ error: `Failed to call AI service: ${errorData.substring(0, 100)}` });
      }
    }

    // parse the response
    const data = await response.json();

    // extract the text from gemini's weird response structure
    // had to debug this for a while - gemini wraps everything in candidates[0].content.parts[0]
    if (!data.candidates || !data.candidates[0] || !data.candidates[0].content || !data.candidates[0].content.parts || !data.candidates[0].content.parts[0]) {
      console.error('Invalid Gemini response structure:', data);
      return res.status(500).json({ error: "AI returned invalid response structure." });
    }

    const modelResponseText = data.candidates[0].content.parts[0].text;

    // parse the json response
    // sometimes gemini adds markdown or extra stuff, so we need try/catch
    let parsedResponse;
    try {
      parsedResponse = JSON.parse(modelResponseText);
    } catch (parseError) {
      // log the raw response so i can debug what went wrong
      console.error('Failed to parse AI response:', modelResponseText);
      return res.status(500).json({ error: "Failed to parse AI response." });
    }

    // validate that we got all the fields we need
    // frontend expects these exact fields, so gotta make sure they're there
    if (!parsedResponse.rewritten || !parsedResponse.analysis || !parsedResponse.explanation) {
      console.error('Invalid response structure:', parsedResponse);
      return res.status(500).json({ error: "AI returned invalid response structure." });
    }

    // success! send it back to the frontend
    res.json(parsedResponse);

  } catch (error) {
    // catch any unexpected errors
    // this saved me a bunch of times during development
    console.error('Internal server error:', error);
    res.status(500).json({ error: "Internal server error." });
  }
});

// start the server
// this was so satisfying when it first worked
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
