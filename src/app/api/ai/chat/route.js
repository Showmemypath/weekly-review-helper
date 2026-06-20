import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const settingsPath = path.join(process.cwd(), 'settings.json');

function getSettings() {
  if (fs.existsSync(settingsPath)) {
    return JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
  }
  return {
    rawLogsFolder: "./raw_logs",
    trimmedLogsFolder: "./trimmed_logs",
    reflectionsFolder: "./reflections",
    todosFolder: "./todos",
    aiProvider: "Gemini",
    geminiApiKey: "",
    openaiApiKey: "",
    openaiModel: "gpt-4o-mini",
    ollamaUrl: "http://localhost:11434",
    ollamaModel: "llama3",
    sarvamApiKey: "",
    sarvamUrl: "https://api.sarvam.ai",
    ragMode: "full_file"
  };
}

const reportConfigPath = path.join(process.cwd(), '.helper_data', 'report_config.json');

function getReportConfig() {
  const defaults = {
    widgets: [
      { id: "timeline", name: "Daily Log Timeline", visible: true },
      { id: "todoChart", name: "To-do Completion Chart", visible: true },
      { id: "timeAllocation", name: "Daily Time Distribution", visible: true },
      { id: "focusAreas", name: "Study Focus Areas", visible: true },
      { id: "habitTracker", name: "Habit Streak Tracker", visible: true },
      { id: "wordCount", name: "Reflection Word Count", visible: false }
    ]
  };

  if (fs.existsSync(reportConfigPath)) {
    try {
      const current = JSON.parse(fs.readFileSync(reportConfigPath, 'utf-8'));
      if (current && Array.isArray(current.widgets)) {
        const currentIds = new Set(current.widgets.map(w => w.id));
        const mergedWidgets = [...current.widgets];
        
        for (const dw of defaults.widgets) {
          if (!currentIds.has(dw.id)) {
            mergedWidgets.push(dw);
          }
        }
        
        current.widgets = mergedWidgets;
        fs.writeFileSync(reportConfigPath, JSON.stringify(current, null, 2), 'utf-8');
        return current;
      }
    } catch (e) {
      // Fallback
    }
  }

  return defaults;
}

// Local TF-IDF Vector Space Model for Semantic Retrieval
function localVectorSearch(query, filesData, topN = 6) {
  const chunks = [];
  for (const file of filesData) {
    const paragraphs = file.content.split('\n\n').filter(p => p.trim().length > 10);
    for (let idx = 0; idx < paragraphs.length; idx++) {
      chunks.push({
        id: `${file.name}-chunk-${idx}`,
        fileName: file.name,
        type: file.type,
        content: paragraphs[idx].trim(),
        tokens: paragraphs[idx].toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/).filter(t => t.length > 2)
      });
    }
  }

  if (chunks.length === 0) return [];

  // Build vocabulary and document frequency (DF)
  const vocab = new Set();
  const df = {};
  chunks.forEach(chunk => {
    const uniqueTokens = new Set(chunk.tokens);
    uniqueTokens.forEach(token => {
      vocab.add(token);
      df[token] = (df[token] || 0) + 1;
    });
  });

  // Calculate IDF for each term
  const N = chunks.length;
  const idf = {};
  vocab.forEach(token => {
    idf[token] = Math.log(1 + N / (df[token] || 1));
  });

  // Helper to build TF-IDF vector
  const getVector = (tokens) => {
    const tf = {};
    tokens.forEach(t => {
      tf[t] = (tf[t] || 0) + 1;
    });

    const vec = {};
    Object.keys(tf).forEach(t => {
      if (vocab.has(t)) {
        vec[t] = tf[t] * idf[t];
      }
    });
    return vec;
  };

  // Helper for Euclidean length
  const getLength = (vec) => {
    let sum = 0;
    Object.values(vec).forEach(val => {
      sum += val * val;
    });
    return Math.sqrt(sum) || 1;
  };

  // Helper for dot product
  const dotProduct = (v1, v2) => {
    let sum = 0;
    Object.keys(v1).forEach(t => {
      if (v2[t]) {
        sum += v1[t] * v2[t];
      }
    });
    return sum;
  };

  const queryTokens = query.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/).filter(t => t.length > 2);
  const queryVector = getVector(queryTokens);
  const queryLength = getLength(queryVector);

  if (queryLength === 0) {
    return chunks.slice(0, topN).map(c => `[From ${c.fileName} (${c.type})]:\n${c.content}`);
  }

  const scoredChunks = chunks.map(chunk => {
    const chunkVector = getVector(chunk.tokens);
    const chunkLength = getLength(chunkVector);
    const dot = dotProduct(queryVector, chunkVector);
    const similarity = dot / (queryLength * chunkLength);

    return {
      ...chunk,
      score: similarity
    };
  });

  scoredChunks.sort((a, b) => b.score - a.score);
  const matches = scoredChunks.filter(c => c.score > 0);
  const results = matches.length > 0 ? matches.slice(0, topN) : scoredChunks.slice(0, topN);

  return results.map(c => `[From ${c.fileName} (${c.type}) - Cosine Similarity: ${c.score.toFixed(3)}]:\n${c.content}`);
}

async function callLLM(provider, settings, systemPrompt, userMessage) {
  if (provider === 'Gemini') {
    const apiKey = settings.geminiApiKey;
    if (!apiKey) throw new Error('Gemini API key is not configured.');
    const model = settings.geminiModel || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          { role: 'user', parts: [{ text: userMessage }] }
        ],
        systemInstruction: {
          parts: [{ text: systemPrompt }]
        },
        generationConfig: { temperature: 0.3 }
      })
    });
    
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error?.message || 'Gemini API call failed');
    }
    return result.candidates[0].content.parts[0].text;
  }

  if (provider === 'OpenAI') {
    const apiKey = settings.openaiApiKey;
    if (!apiKey) throw new Error('OpenAI API key is not configured.');
    const url = 'https://api.openai.com/v1/chat/completions';
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: settings.openaiModel || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage }
        ],
        temperature: 0.3
      })
    });
    
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error?.message || 'OpenAI API call failed');
    }
    return result.choices[0].message.content;
  }

  if (provider === 'Ollama') {
    const url = `${settings.ollamaUrl || 'http://localhost:11434'}/api/chat`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: settings.ollamaModel || 'llama3',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage }
        ],
        stream: false
      })
    });
    
    const result = await response.json();
    if (!response.ok) {
      throw new Error('Ollama API call failed');
    }
    return result.message.content;
  }

  if (provider === 'Sarvam AI') {
    const apiKey = settings.sarvamApiKey;
    if (!apiKey) throw new Error('Sarvam API key is not configured.');
    const url = `${settings.sarvamUrl || 'https://api.sarvam.ai'}/v1/chat/completions`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'API-Subscription-Key': apiKey
      },
      body: JSON.stringify({
        model: 'sarvam-2b-v0.5',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage }
        ],
        temperature: 0.3
      })
    });
    
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || 'Sarvam AI API call failed');
    }
    return result.choices[0].message.content;
  }

  throw new Error(`Unsupported AI Provider: ${provider}`);
}

export async function POST(request) {
  try {
    const { message, history, mode, noContext, sendDbContext } = await request.json();
    const settings = getSettings();
    const selectedMode = mode || settings.ragMode || 'full_file';

    let contextText = '';

    if (!noContext) {
      const foldersToScan = [
        { key: 'trimmedLogsFolder', prefix: 'Trimmed Log' },
        { key: 'reflectionsFolder', prefix: 'Reflection Note' },
        { key: 'todosFolder', prefix: 'Daily To-do' }
      ];

      const allFilesData = [];

      for (const folderObj of foldersToScan) {
        const folderPath = settings[folderObj.key];
        if (folderPath) {
          const absoluteFolderPath = path.resolve(process.cwd(), folderPath);
          if (fs.existsSync(absoluteFolderPath)) {
            const files = fs.readdirSync(absoluteFolderPath).filter(f => f.endsWith('.md'));
            for (const file of files) {
              const content = fs.readFileSync(path.join(absoluteFolderPath, file), 'utf-8');
              allFilesData.push({
                name: file,
                type: folderObj.prefix,
                content
              });
            }
          }
        }
      }

      if (selectedMode === 'full_file') {
        allFilesData.sort((a, b) => b.name.localeCompare(a.name));
        const recentFiles = allFilesData.slice(0, 30);
        contextText = recentFiles.map(f => `=== [${f.type}] File: ${f.name} ===\n${f.content}\n`).join('\n');
      } else {
        const matchedChunks = localVectorSearch(message, allFilesData, 6);
        contextText = matchedChunks.join('\n\n');
      }
    }

    let dbConfigText = '';
    const reportConfig = getReportConfig();
    
    if (sendDbContext) {
      dbConfigText = `Here is the current dashboard config (report_config.json):
---
${JSON.stringify(reportConfig, null, 2)}
---`;
    }

    const systemPromptWithContext = `You are the Weekly Review Helper AI assistant. You help the user review their daily logs, reflection notes, and daily tasks.
You are running locally on their PC as part of a VSCode-style dashboard.

Here is the current relevant context from the user's files:
---
${contextText || '(No log context provided — answering as a general assistant.)'}
---

${dbConfigText}

Your role:
1. Answer questions about what the user did, their focus levels, habits, and tasks.
2. Maintain a helpful, encouraging, and analytical tone.
3. If the user asks you to implement changes (like updating a to-do list, creating a reflection note, or modifying the dashboard configuration), output your explanation, and then append a special instruction block at the very end of your response.

Write-file Instruction Format:
[WRITE_FILE]: <folderKey> | <fileName> | <fullContent>

Valid folderKeys:
- rawLogsFolder
- trimmedLogsFolder
- reflectionsFolder
- todosFolder
- reportConfig (for updating report_config.json)

Examples:
- To hide the timeline tracker widget, write:
"I have updated the dashboard to hide the daily timeline tracker."
Then at the end of the text:
[WRITE_FILE]: reportConfig | report_config.json | ${JSON.stringify({
  widgets: reportConfig.widgets.map(w => w.id === 'timeline' ? { ...w, visible: false } : w),
  habits: reportConfig.habits || []
}, null, 2)}

- To add a new habit (e.g. Reading, search keyword "read"), write:
"I have added the Reading habit to your dashboard tracker."
Then at the end of the text:
[WRITE_FILE]: reportConfig | report_config.json | ${JSON.stringify({
  widgets: reportConfig.widgets,
  habits: [
    ...(reportConfig.habits || []),
    { key: "reading", name: "Reading", icon: "📚", keywords: ["reading", "read"] }
  ]
}, null, 2)}

- To add 'Read Math' to today's todo (todo_2026_06_11.md), write:
"Sure, I have updated your to-do list for today."
Then at the end of the text:
[WRITE_FILE]: todosFolder | todo_2026_06_11.md | # To-dos - 2026-06-11
- [x] Apply to internships
- [ ] Review Linear Algebra notes
- [ ] Read Math

Do not make up fake folder paths. Only use the keys listed above. Always provide the full content of the file to overwrite, preserving formatting.
`;

    const systemPromptNoContext = `You are the Weekly Review Helper AI assistant. The user has chosen not to attach their log files for this message.
Answer as a general-purpose, helpful assistant. You can help with writing, analysis, brainstorming, or any other general questions.
Maintain a friendly, concise tone. Markdown formatting is encouraged.`;

    const systemPrompt = noContext ? systemPromptNoContext : systemPromptWithContext;

    const responseText = await callLLM(settings.aiProvider, settings, systemPrompt, message);
    return NextResponse.json({ reply: responseText, mode: selectedMode, contextUsed: !noContext });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
