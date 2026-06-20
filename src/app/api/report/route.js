import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import sqlite3 from 'sqlite3';

const settingsPath = path.join(process.cwd(), 'settings.json');
const reportConfigPath = path.join(process.cwd(), '.helper_data', 'report_config.json');
const cachePath = path.join(process.cwd(), '.helper_data', 'insights_cache.json');

function getSettings() {
  if (fs.existsSync(settingsPath)) {
    return JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
  }
  return { trimmedLogsFolder: "./trimmed_logs" };
}

function getReportConfig() {
  const defaults = {
    widgets: [
      { id: "timeline", name: "Daily Log Timeline", visible: true },
      { id: "todoChart", name: "To-do Completion Chart", visible: true },
      { id: "timeAllocation", name: "Daily Time Distribution", visible: true },
      { id: "focusAreas", name: "Study Focus Areas", visible: true },
      { id: "habitTracker", name: "Habit Streak Tracker", visible: true },
      { id: "wordCount", name: "Reflection Word Count", visible: false },
      { id: "correlationWidget", name: "Sleep vs Work Correlation Scatter Plot", visible: true }
    ],
    habits: [
      { key: "park", name: "Park", icon: "🌳", keywords: ["park"] },
      { key: "workout", name: "Gym", icon: "💪", keywords: ["workout", "gym", "exercise"] },
      { key: "water", name: "Water", icon: "💧", keywords: ["water", "hydration"] },
      { key: "shower", name: "Shower", icon: "🚿", keywords: ["shower", "nhaya", "bath"] }
    ]
  };

  const dir = path.dirname(reportConfigPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (fs.existsSync(reportConfigPath)) {
    try {
      const current = JSON.parse(fs.readFileSync(reportConfigPath, 'utf-8'));
      
      // Ensure widgets array is merged
      if (current && Array.isArray(current.widgets)) {
        const currentIds = new Set(current.widgets.map(w => w.id));
        const mergedWidgets = [...current.widgets];
        for (const dw of defaults.widgets) {
          if (!currentIds.has(dw.id)) {
            mergedWidgets.push(dw);
          }
        }
        current.widgets = mergedWidgets;
      } else {
        current.widgets = defaults.widgets;
      }

      // Ensure habits array is merged
      if (!current.habits || !Array.isArray(current.habits)) {
        current.habits = defaults.habits;
      }

      fs.writeFileSync(reportConfigPath, JSON.stringify(current, null, 2), 'utf-8');
      return current;
    } catch (e) {
      // Fallback
    }
  }

  fs.writeFileSync(reportConfigPath, JSON.stringify(defaults, null, 2), 'utf-8');
  return defaults;
}

function getCache() {
  if (fs.existsSync(cachePath)) {
    try {
      return JSON.parse(fs.readFileSync(cachePath, 'utf-8'));
    } catch (e) {
      // Fallback
    }
  }
  return {};
}

function saveCache(cache) {
  const dir = path.dirname(cachePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(cachePath, JSON.stringify(cache, null, 2), 'utf-8');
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

function timeToMinutes(timeStr) {
  const clean = timeStr.toLowerCase().replace(/\s+/g, '');
  const match = clean.match(/^(\d{1,2})(?::(\d{2}))?(am|pm)?$/);
  if (!match) return null;
  
  let hours = parseInt(match[1], 10);
  let minutes = match[2] ? parseInt(match[2], 10) : 0;
  const ampm = match[3];
  
  if (ampm) {
    if (ampm === 'pm' && hours < 12) hours += 12;
    if (ampm === 'am' && hours === 12) hours = 0;
  }
  return hours * 60 + minutes;
}

function classifyEventText(text) {
  const t = text.toLowerCase();
  
  if (t.includes('sleep') || t.includes('sone') || t.includes('nap') || t.includes('woke up')) {
    return 'sleep';
  }
  
  if (t.includes('katana') || t.includes('manhwa') || t.includes('distraction') || 
      t.includes('break') || t.includes('youtube') || t.includes('insta') || 
      t.includes('game') || t.includes('asmr') || t.includes('rest') || t.includes('chill')) {
    return 'distraction';
  }
  
  if (t.includes('work') || t.includes('study') || t.includes('project') || 
      t.includes('oop') || t.includes('numpy') || t.includes('pandas') || 
      t.includes('linear algebra') || t.includes('viva') || t.includes('reading') || 
      t.includes('matplotlib') || t.includes('sql') || t.includes('lecture') || 
      t.includes('hands on ml') || t.includes('kaam') || t.includes('writing post') || 
      t.includes('resume') || t.includes('internshala') || t.includes('plotting')) {
    return 'work';
  }
  
  return 'necessary';
}

async function analyzeLogWithAI(logContent, habitsList, settings) {
  const provider = settings.aiProvider || 'Gemini';
  
  const systemPrompt = `You are an expert log analyzer. Analyze the provided daily log timeline and return a JSON object containing daily metrics.

You MUST follow this JSON schema exactly:
{
  "timeAllocation": {
    "work": 0.0,
    "sleep": 0.0,
    "distraction": 0.0,
    "necessary": 0.0
  },
  "habits": {
    ${habitsList.map(h => `"${h.key}": false`).join(',\n    ')}
  },
  "focusAreas": {
    "math": 0,
    "ml": 0,
    "programming": 0,
    "writing": 0
  },
  "startedItems": [
    {
      "name": "project name",
      "description": "brief description of what was started or worked on",
      "status": "active"
    }
  ],
  "backlogProjects": [
    {
      "name": "future project idea",
      "description": "brief description of project to make in future"
    }
  ]
}

Guidelines for parsing durations:
- Study/Work: Any log entry related to project work, maths, linear algebra, code, numpy, pandas, lecture, viva, etc.
- Sleep: Sleeping time at night or afternoon naps.
- Distractions: Reading manhwa, playing games, katana, youtube, insta, ASMR, rest breaks.
- Necessary: Waking up, park, breakfast, bath/shower/nhaya, dining, chores.

Extract started items and backlog projects:
- startedItems: Identify any software project, study routine, or specific task that the log indicates was started or actively worked on (set status to "active", or "paused" if the log indicates a pause/skip).
- backlogProjects: Identify any project ideas or certificate courses that the user stashed, mentioned wanting to work on, or explore in the future under todo lists or daily reflection text.

For custom habits, set them to true if the text matches their search criteria. Custom habits to check:
${habitsList.map(h => `- ${h.name} (key: "${h.key}"): keywords/intent matches [${h.keywords.join(', ')}]`).join('\n')}

Important: Return ONLY a valid JSON block matching the schema. Do not write any explanations or conversational text.`;

  const userMessage = `Here is the daily log to analyze:\n\n${logContent}`;

  if (provider === 'Gemini') {
    const apiKey = settings.geminiApiKey;
    if (!apiKey) throw new Error('API key is not configured.');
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
          temperature: 0.1,
          responseMimeType: "application/json" 
        }
      })
    });
    
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error?.message || 'Gemini API call failed');
    }
    const txt = result.candidates[0].content.parts[0].text;
    return JSON.parse(txt.trim());
  }

  if (provider === 'OpenAI') {
    const apiKey = settings.openaiApiKey;
    if (!apiKey) throw new Error('API key is not configured.');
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
        temperature: 0.1,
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

  if (provider === 'Sarvam AI') {
    const apiKey = settings.sarvamApiKey;
    if (!apiKey) throw new Error('API key is not configured.');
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
        temperature: 0.1
      })
    });
    
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || 'Sarvam AI API call failed');
    }
    const text = result.choices[0].message.content;
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end !== -1) {
      return JSON.parse(text.substring(start, end + 1).trim());
    }
    return JSON.parse(text.trim());
  }

  throw new Error(`Unsupported AI Provider: ${provider}`);
}

export function parseTimeline(content) {
  const lines = content.split('\n');
  const events = [];
  const timeRegex = /^\s*(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s*:\s*(.*)$/i;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === '') continue;

    const match = trimmed.match(timeRegex);
    if (match) {
      events.push({
        time: match[1].trim(),
        text: match[2].trim()
      });
    }
  }
  return events;
}

function upsertExtractedItems(startedItems, backlogProjects, dateStr) {
  const dbPath = path.resolve(process.cwd(), '.helper_data', 'localize.db');
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  const db = new sqlite3.Database(dbPath);
  db.serialize(() => {
    // Upsert started items
    if (startedItems && Array.isArray(startedItems)) {
      const stmt = db.prepare(`
        INSERT INTO started_items (name, description, date_started, date_last_active, status)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(name) DO UPDATE SET
          description = excluded.description,
          date_last_active = excluded.date_last_active,
          status = excluded.status;
      `);
      for (const item of startedItems) {
        if (item.name && item.name.trim()) {
          stmt.run(item.name.trim(), item.description || '', dateStr, dateStr, item.status || 'active');
        }
      }
      stmt.finalize();
    }

    // Upsert backlog projects
    if (backlogProjects && Array.isArray(backlogProjects)) {
      const stmt = db.prepare(`
        INSERT INTO project_backlog (name, description, date_added, notes)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(name) DO UPDATE SET
          description = excluded.description;
      `);
      for (const proj of backlogProjects) {
        if (proj.name && proj.name.trim()) {
          stmt.run(proj.name.trim(), proj.description || '', dateStr, '');
        }
      }
      stmt.finalize();
    }
  });
  db.close();
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const forceAI = searchParams.get('forceAI');
    const targetFile = searchParams.get('file');

    const config = getSettings();
    const trimmedDir = path.resolve(process.cwd(), config.trimmedLogsFolder);
    const reportConfig = getReportConfig();
    const habitsList = reportConfig.habits || [];

    if (!fs.existsSync(trimmedDir)) {
      return NextResponse.json({ dailyInsights: [], reportConfig });
    }

    const files = fs.readdirSync(trimmedDir).filter(file => file.endsWith('.md'));
    const dailyInsights = [];
    const cache = getCache();
    const habitHash = crypto.createHash('md5').update(JSON.stringify(habitsList.map(h => h.key).sort())).digest('hex');

    for (const file of files) {
      const filePath = path.join(trimmedDir, file);
      const content = fs.readFileSync(filePath, 'utf-8');
      
      const events = parseTimeline(content);
      const wordCount = content.split(/\s+/).filter(Boolean).length;
      const charCount = content.length;

      const date = parseFilenameToDate(file);

      const fileHash = crypto.createHash('md5').update(content).digest('hex');
      const cacheKey = `${file}_${fileHash}`;

      let insightsData = null;
      let cachedEntry = cache[cacheKey];

      const shouldForceAI = forceAI === 'true' && (!targetFile || targetFile === file);

      // Check cache first
      if (cachedEntry && cachedEntry.habitHash === habitHash && !shouldForceAI) {
        insightsData = {
          timeAllocation: cachedEntry.timeAllocation,
          habits: cachedEntry.habits,
          focusAreas: cachedEntry.focusAreas,
          isFallback: cachedEntry.isFallback || false
        };
      } else {
        // Run AI analysis
        try {
          const aiResult = await analyzeLogWithAI(content, habitsList, config);
        
        insightsData = {
          timeAllocation: aiResult.timeAllocation,
          habits: aiResult.habits,
          focusAreas: aiResult.focusAreas,
          isFallback: false
        };

        try {
          upsertExtractedItems(aiResult.startedItems, aiResult.backlogProjects, date);
        } catch (dbErr) {
          console.error('Failed to upsert extracted items:', dbErr);
        }

          // Cache it
          cache[cacheKey] = {
            ...insightsData,
            habitHash
          };
          saveCache(cache);
        } catch (err) {
          // If shouldForceAI is true, throw error to alert frontend
          if (shouldForceAI) {
            throw new Error(`AI analysis failed for ${file}: ${err.message}`);
          }

          // Fallback to local script
          let workMinutes = 0;
          let sleepMinutes = 0;
          let distractionMinutes = 0;
          let necessaryMinutes = 0;

          const processedEvents = [];
          let prevMinutes = -1;
          let dayMinutesOffset = 0;

          for (const e of events) {
            const minutes = timeToMinutes(e.time);
            if (minutes !== null) {
              let adjustedMinutes = minutes + dayMinutesOffset;
              if (prevMinutes !== -1 && adjustedMinutes < prevMinutes) {
                dayMinutesOffset += 1440;
                adjustedMinutes = minutes + dayMinutesOffset;
              }
              prevMinutes = adjustedMinutes;
              processedEvents.push({ ...e, minutes: adjustedMinutes });
            }
          }

          for (let idx = 0; idx < processedEvents.length - 1; idx++) {
            const current = processedEvents[idx];
            const next = processedEvents[idx + 1];
            const duration = next.minutes - current.minutes;
            const category = classifyEventText(current.text);

            if (category === 'work') workMinutes += duration;
            else if (category === 'sleep') sleepMinutes += duration;
            else if (category === 'distraction') distractionMinutes += duration;
            else necessaryMinutes += duration;
          }

          if (processedEvents.length > 0) {
            const lastEvent = processedEvents[processedEvents.length - 1];
            const category = classifyEventText(lastEvent.text);
            if (category === 'sleep') {
              sleepMinutes += 420;
            } else {
              necessaryMinutes += 120;
            }
          }

          const totalParsedMinutes = workMinutes + sleepMinutes + distractionMinutes + necessaryMinutes;
          let finalWork = parseFloat((workMinutes / 60).toFixed(1));
          let finalSleep = parseFloat((sleepMinutes / 60).toFixed(1));
          let finalDistraction = parseFloat((distractionMinutes / 60).toFixed(1));
          let finalNecessary = parseFloat((necessaryMinutes / 60).toFixed(1));

          if (totalParsedMinutes === 0) {
            finalWork = 4.0;
            finalSleep = 7.0;
            finalDistraction = 2.0;
            finalNecessary = 3.0;
          }

          const contentLower = content.toLowerCase();
          const fallbackHabits = {};
          for (const h of habitsList) {
            fallbackHabits[h.key] = h.keywords.some(kw => contentLower.includes(kw.toLowerCase()));
          }

          const focusAreas = {
            math: (contentLower.match(/linear algebra|math/g) || []).length,
            ml: (contentLower.match(/data science|ml|regression|clustering|hands on ml|numpy|pandas|matplotlib|plotting/g) || []).length,
            programming: (contentLower.match(/project|code|programming|oop|python|git/g) || []).length,
            writing: (contentLower.match(/writing|post|linkedin|resume|internshala|schedule/g) || []).length
          };

          insightsData = {
            timeAllocation: {
              work: finalWork,
              sleep: finalSleep,
              distraction: finalDistraction,
              necessary: finalNecessary
            },
            habits: fallbackHabits,
            focusAreas,
            isFallback: true
          };

          // Cache the fallback so we don't spam the failing endpoint
          cache[cacheKey] = {
            ...insightsData,
            habitHash
          };
          saveCache(cache);
        }
      }

      dailyInsights.push({
        fileName: file,
        date,
        events,
        wordCount,
        charCount,
        ...insightsData
      });
    }

    dailyInsights.sort((a, b) => b.date.localeCompare(a.date));

    return NextResponse.json({
      dailyInsights,
      reportConfig
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const newConfig = await request.json();
    const current = getReportConfig();
    const merged = {
      widgets: newConfig.widgets !== undefined ? newConfig.widgets : current.widgets,
      habits: newConfig.habits !== undefined ? newConfig.habits : current.habits
    };
    const dir = path.dirname(reportConfigPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(reportConfigPath, JSON.stringify(merged, null, 2), 'utf-8');
    return NextResponse.json({ success: true, reportConfig: merged });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
