import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import sqlite3 from 'sqlite3';

const settingsPath = path.join(process.cwd(), 'settings.json');
const dbPath = path.join(process.cwd(), '.helper_data', 'localize.db');

function getSettings() {
  if (fs.existsSync(settingsPath)) {
    return JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
  }
  return {};
}

function parseFilenameToDate(fileName) {
  const name = fileName.replace(/^d_/, '').replace(/\.md$/, '').trim();
  const ymdMatch = name.match(/^(\d{4})[-_](\d{1,2})[-_](\d{1,2})/);
  if (ymdMatch) {
    const y = ymdMatch[1];
    const m = String(parseInt(ymdMatch[2], 10)).padStart(2, '0');
    const d = String(parseInt(ymdMatch[3], 10)).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  const monthMap = {
    january: '01', february: '02', march: '03', april: '04', may: '05', june: '06',
    july: '07', august: '08', september: '09', october: '10', november: '11', december: '12',
    jan: '01', feb: '02', mar: '03', apr: '04', jun: '06', jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
  };

  const monthDayMatch = name.match(/^([a-zA-Z]+)\s+(\d+)/);
  if (monthDayMatch) {
    const mName = monthDayMatch[1].toLowerCase();
    const day = monthDayMatch[2];
    if (mName in monthMap) {
      const m = monthMap[mName];
      const d = String(parseInt(day, 10)).padStart(2, '0');
      const yearMatch = name.match(/\b(20\d{2})\b/);
      const y = yearMatch ? yearMatch[1] : '2026';
      return `${y}-${m}-${d}`;
    }
  }
  return name.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9-]/g, '');
}

async function callAiForRecap(recapContext, settings) {
  const provider = settings.aiProvider || 'Gemini';
  
  const systemPrompt = `You are an expert personal coach. Your task is to generate a personalized, highly visual "Spotify Wrapped" style recap analysis of the user's performance for the period.
Contrast the user's planned focus areas and milestones (provided from their goals and template files) with the daily timeline logs and actual daily todo checklists (provided from their actual journals and daily todo markdown files).
Analyze both the daily logs and the todo files (note that completed tasks are often marked with strike-through ~~like this~~ or checked checkboxes [x]). Use the todo completion state alongside daily logs to form an accurate picture of their achievements, focus consistency, and blockers.

You MUST return a JSON object matching this schema exactly:
{
  "focusComparison": {
    "planned": "what they set as focus/target in goals",
    "actual": "what they actually spent their time on this period",
    "evaluation": "a short 1-2 sentence comparison explaining if they hit their focus goals"
  },
  "milestones": [
    {
      "milestone": "milestone description",
      "status": "achieved" | "missed",
      "reason": "short explanation of why it was achieved or missed based on logs/problems/todo checklists"
    }
  ],
  "reminders": [
    {
      "text": "reminder description (e.g. continue project localize)",
      "type": "initiative" | "comment"
    }
  ],
  "wrappedVibe": "an encouraging, punchy, retro-style recap slogan representing this week's vibe (e.g., 'Banned distractions, but Azure got in the way!')"
}

Important: Return ONLY a valid JSON block matching this schema. Do not write any conversational text before or after.`;

  const userMessage = `Here is the data context for the recap review period:

### Current Date Range:
- Period: ${recapContext.start} to ${recapContext.end}
- Days Count: ${recapContext.days.length}

### Goals & Milestones File (goals_and_milestones.md):
\`\`\`markdown
${recapContext.goalsContent}
\`\`\`

### Daily Template & Todo Stash (daily_log_template.md):
\`\`\`markdown
${recapContext.templateContent}
\`\`\`

### Daily Logs, Timelines, Observations & To-dos Checklists:
${recapContext.days.map(d => `#### Day: ${d.date} (${d.fileName})
- Daily To-dos Checklist (Struck-through ~~text~~ or [x] checkboxes indicate completed tasks):
${d.todoContent ? d.todoContent : '(No daily todo list file found for this date)'}

- Daily Timeline Events:
${d.events.map(e => `  - ${e.time}: ${e.text}`).join('\n')}

- Daily Journal Highlights:
${d.content.slice(0, 1500)}
`).join('\n\n')}`;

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
        generationConfig: { 
          temperature: 0.15,
          responseMimeType: "application/json" 
        }
      })
    });
    
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error?.message || 'Gemini API call failed');
    }
    return JSON.parse(result.candidates[0].content.parts[0].text.trim());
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
        temperature: 0.15,
        response_format: { type: "json_object" }
      })
    });
    
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error?.message || 'OpenAI API call failed');
    }
    return JSON.parse(result.choices[0].message.content.trim());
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
        format: 'json',
        stream: false
      })
    });
    
    const result = await response.json();
    if (!response.ok) {
      throw new Error('Ollama API call failed');
    }
    return JSON.parse(result.message.content.trim());
  }

  throw new Error(`Unsupported AI Provider: ${provider}`);
}

export async function POST(request) {
  try {
    const { start, end, files: selectedFilesList } = await request.json();
    const config = getSettings();
    const trimmedDir = path.resolve(process.cwd(), config.trimmedLogsFolder);

    if (!fs.existsSync(trimmedDir)) {
      return NextResponse.json({ error: 'Trimmed logs directory does not exist' }, { status: 400 });
    }

    // Load goals & template
    const goalsPath = path.resolve(process.cwd(), 'goals_and_milestones.md');
    const templatePath = path.resolve(process.cwd(), 'daily_log_template.md');
    const goalsContent = fs.existsSync(goalsPath) ? fs.readFileSync(goalsPath, 'utf-8') : '';
    const templateContent = fs.existsSync(templatePath) ? fs.readFileSync(templatePath, 'utf-8') : '';

    // Load files
    let files = [];
    let startVal = start;
    let endVal = end;

    if (selectedFilesList && Array.isArray(selectedFilesList) && selectedFilesList.length > 0) {
      files = selectedFilesList.filter(file => {
        const filePath = path.join(trimmedDir, file);
        return fs.existsSync(filePath);
      });
      const dates = files.map(f => parseFilenameToDate(f)).sort();
      startVal = dates[0];
      endVal = dates[dates.length - 1];
    } else {
      if (!start || !end) {
        return NextResponse.json({ error: 'Start/end dates or specific files list are required' }, { status: 400 });
      }
      files = fs.readdirSync(trimmedDir).filter(file => {
        if (!file.endsWith('.md')) return false;
        const dateStr = parseFilenameToDate(file);
        return dateStr >= start && dateStr <= end;
      });
    }

    if (files.length === 0) {
      return NextResponse.json({ error: 'No daily logs found in this range' }, { status: 400 });
    }

    files.sort((a, b) => parseFilenameToDate(a).localeCompare(parseFilenameToDate(b)));

    const todosDir = path.resolve(process.cwd(), config.todosFolder || './todos');
    const days = [];
    for (const file of files) {
      const filePath = path.join(trimmedDir, file);
      const content = fs.readFileSync(filePath, 'utf-8');
      const dateKey = parseFilenameToDate(file);

      // Timeline events
      const lines = content.split('\n');
      const events = [];
      const timeRegex = /^\s*(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s*:\s*(.*)$/i;
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed === '') continue;
        const match = trimmed.match(timeRegex);
        if (match) {
          events.push({ time: match[1].trim(), text: match[2].trim() });
        }
      }

      // Attempt to load daily todo checklist file
      let todoContent = '';
      try {
        const formattedDate = dateKey.replace(/-/g, '_'); // "2026_06_11"
        const todoFileName = `todo_${formattedDate}.md`;
        const todoFilePath = path.join(todosDir, todoFileName);
        
        if (fs.existsSync(todoFilePath)) {
          todoContent = fs.readFileSync(todoFilePath, 'utf-8');
        } else {
          // Try alternate format e.g. todo_2026_6_11.md
          const [year, month, dayStr] = dateKey.split('-');
          const alternativeFileName = `todo_${year}_${parseInt(month, 10)}_${parseInt(dayStr, 10)}.md`;
          const altPath = path.join(todosDir, alternativeFileName);
          if (fs.existsSync(altPath)) {
            todoContent = fs.readFileSync(altPath, 'utf-8');
          }
        }
      } catch (err) {
        console.error(`Failed to read todo file for date ${dateKey}:`, err);
      }

      days.push({
        fileName: file,
        date: dateKey,
        events,
        content,
        todoContent
      });
    }

    // Call AI to perform comparison
    const aiRecap = await callAiForRecap({
      start: startVal,
      end: endVal,
      goalsContent,
      templateContent,
      days
    }, config);

    // Load started items from SQLite database
    let startedDbItems = [];
    try {
      startedDbItems = await new Promise((resolve, reject) => {
        const db = new sqlite3.Database(dbPath, (err) => {
          if (err) return resolve([]); // don't crash if db doesn't exist
        });
        db.all("SELECT name, description, date_started, date_last_active, status FROM started_items ORDER BY date_last_active DESC;", [], (err, rows) => {
          db.close();
          if (err) return resolve([]);
          resolve(rows || []);
        });
      });
    } catch (e) {
      console.error('Failed to query SQLite for recap started items:', e);
    }

    return NextResponse.json({
      success: true,
      recap: aiRecap,
      startedItems: startedDbItems
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
