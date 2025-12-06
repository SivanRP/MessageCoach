# Thoughts

## How did you use LLMs in your project?

The LLM (OpenAI's GPT-4o-mini) is used in the `/api/message` endpoint as the core feature of the application. It performs multiple tasks in a single API call: analyzing the original message's perceived tone, calculating a clarity score, identifying potential social risk flags, rewriting the message in the target tone, and generating an explanation of what changed and why. This multi-task approach is efficient and ensures consistency across all outputs since they're generated from the same context.

The prompt design was crucial—using a system prompt to define the role and strict JSON schema, combined with a detailed user prompt that specifies exactly what analysis and rewriting is needed. The `response_format: { type: 'json_object' }` parameter helps enforce JSON output, though we still needed defensive parsing and validation on the backend. The strict JSON schema (`rewritten`, `analysis`, `explanation`) creates a predictable contract between the LLM and the application.

Separately from the runtime LLM integration, AI tools (Cursor) were used during development for scaffolding boilerplate code, iterating on the prompt design, and getting suggestions for error handling patterns. This dual use of AI—both as a development tool and as the core feature—was interesting and practical.

## What was the biggest challenge and how did you solve it?

The biggest challenge was getting consistent, machine-parsable JSON from the model. Early iterations sometimes returned JSON wrapped in markdown code blocks (like `\`\`\`json ... \`\`\``) or included extra commentary before or after the JSON, which broke the parsing step. This was frustrating because the model would produce good content, but the backend couldn't extract it reliably.

I solved this by iterating on the system prompt to be more explicit about "NO markdown, NO backticks, ONLY valid JSON," and by using the `response_format: { type: 'json_object' }` parameter in the API call, which helps enforce JSON output. I also added defensive error handling on the backend: try/catch around JSON.parse(), logging the raw response when parsing fails (for debugging), and returning clear error messages to the frontend. Additionally, I added validation to check that the parsed JSON has the expected structure before returning it to the client.

The validation step was important because even when JSON parsing succeeded, sometimes the structure didn't match what the frontend expected (e.g., missing `analysis` field or `riskFlags` being a string instead of an array). Adding explicit checks for required fields made the integration much more robust.

## If you had one more week, what would you improve or extend?

With an extra week, I'd focus on three areas: persistence, customization, and observability. First, I'd add message history—saving past messages and rewrites to local storage (or a simple database) so users can compare multiple rewrites, see their history, and learn from past suggestions. This would make the tool more useful for iterative refinement.

Second, I'd expand the tone options beyond the four fixed presets. Adding custom sliders for formality level, warmth, or directness would give users more granular control. Maybe even allow users to define custom tone profiles (e.g., "Casual but respectful" or "Very formal and diplomatic").

Third, I'd improve evaluation and observability. This means logging anonymized prompts and responses (without sensitive data) to understand how the model performs across different message types, testing different models and temperature settings to optimize quality vs. cost, and maybe implementing streaming output for longer messages so users see results incrementally. I'd also add some basic analytics like average clarity score improvements or most common risk flags detected, which could inform future improvements.

These improvements would make the tool more practical for real-world use while keeping the core architecture simple and focused.

