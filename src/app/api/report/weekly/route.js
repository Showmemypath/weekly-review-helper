import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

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
  if (fs.existsSync(reportConfigPath)) {
    try {
      return JSON.parse(fs.readFileSync(reportConfigPath, 'utf-8'));
    } catch (e) {}
  }
  return { habits: [] };
}

function getCache() {
  if (fs.existsSync(cachePath)) {
    try {
      return JSON.parse(fs.readFileSync(cachePath, 'utf-8'));
    } catch (e) {}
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

// Generate weekly report using AI
async function generateWeeklyReportAI(weeklyData, settings) {
  const provider = settings.aiProvider || 'Gemini';
  
  const systemPrompt = `You are an expert executive coach and personal assistant. Analyze the productivity statistics and daily timelines provided for the period from ${weeklyData.start} to ${weeklyData.end}, and generate a comprehensive Review Synthesis Report in Markdown format.

Your report should contain the following structured sections:
1. ## 🎯 Period Overview: A concise summary of the period's accomplishments and overall focus.
2. ## 📊 Time & Productivity Audit: Discuss the time spent on Work vs Sleep vs Distractions. Provide constructive insights based on the average sleep and distraction levels.
3. ## 🔥 Habits & Streaks Review: Evaluate the habit streaks (e.g. Workouts, Hydration). Highlight any perfect streaks and identify habits that need attention.
4. ## 🚀 Focus Areas & Subject Breakdown: Analyze the study focus keyword references (Math, Machine Learning, Programming, Writing).
5. ## 🧠 Action Plan for Next Period: 3 concrete, actionable recommendations based on this period's data to optimize sleep, focus, and productivity.

Be professional, direct, encouraging, and analytical. Use bullet points and clean formatting. Output ONLY the raw Markdown content. Do not write any conversational text before or after.`;

  const userMessage = `Here is the review data:

- Start Date: ${weeklyData.start}
- End Date: ${weeklyData.end}
- Number of Days: ${weeklyData.days.length}

### Aggregated Statistics:
- Total Work Hours: ${weeklyData.stats.totalWork.toFixed(1)}h
- Average Sleep Hours: ${weeklyData.stats.avgSleep.toFixed(1)}h/day
- Total Distractions: ${weeklyData.stats.totalDistractions.toFixed(1)}h
- Focus Areas (keyword references):
  - Math: ${weeklyData.stats.focusAreas.math} refs
  - Machine Learning/DS: ${weeklyData.stats.focusAreas.ml} refs
  - Programming: ${weeklyData.stats.focusAreas.programming} refs
  - Writing/Planning: ${weeklyData.stats.focusAreas.writing} refs

- Habits Streak (completed days out of total days):
${Object.entries(weeklyData.stats.habits).map(([key, h]) => `  - ${h.name}: ${h.completed}/${h.total} days (${h.percent}%)`).join('\n')}

### Daily Timelines Log:
${weeklyData.days.map(d => `#### Day: ${d.date} (${d.fileName})
${d.events.map(e => `  - ${e.time}: ${e.text}`).join('\n')}`).join('\n\n')}`;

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
          temperature: 0.2
        }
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
        temperature: 0.2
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

  throw new Error(`Unsupported AI Provider: ${provider}`);
}

export async function GET(request) {
  try {
    const config = getSettings();
    const trimmedDir = path.resolve(process.cwd(), config.trimmedLogsFolder);
    if (!fs.existsSync(trimmedDir)) {
      return NextResponse.json({ weeks: [] });
    }

    const files = fs.readdirSync(trimmedDir).filter(file => file.endsWith('.md'));
    const dates = files.map(f => parseFilenameToDate(f)).sort();
    
    if (dates.length === 0) {
      return NextResponse.json({ weeks: [] });
    }

    // Group dates by week starting on Monday
    const weeksMap = {};
    for (const file of files) {
      const dateStr = parseFilenameToDate(file);
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) continue;

      const day = d.getDay(); // 0 is Sunday, 1 is Monday
      const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust to Monday
      const monday = new Date(d.setDate(diff)).toISOString().split('T')[0];

      if (!weeksMap[monday]) {
        weeksMap[monday] = [];
      }
      weeksMap[monday].push({ file, date: dateStr });
    }

    const weeks = Object.keys(weeksMap).sort().reverse().map(monday => {
      const start = monday;
      const end = new Date(new Date(monday).getTime() + 6 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      return {
        start,
        end,
        daysCount: weeksMap[monday].length,
        label: `Week of ${start} to ${end} (${weeksMap[monday].length} days)`
      };
    });

    return NextResponse.json({ weeks });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { start, end, files: selectedFilesList } = await request.json();

    const config = getSettings();
    const trimmedDir = path.resolve(process.cwd(), config.trimmedLogsFolder);
    const reportConfig = getReportConfig();
    const habitsList = reportConfig.habits || [];
    const cache = getCache();

    if (!fs.existsSync(trimmedDir)) {
      return NextResponse.json({ error: 'Trimmed logs directory does not exist' }, { status: 400 });
    }

    let files = [];
    let startVal = start;
    let endVal = end;

    if (selectedFilesList && Array.isArray(selectedFilesList) && selectedFilesList.length > 0) {
      files = selectedFilesList.filter(file => {
        const filePath = path.join(trimmedDir, file);
        return fs.existsSync(filePath);
      });
      if (files.length === 0) {
        return NextResponse.json({ error: 'None of the selected files exist' }, { status: 400 });
      }
      const dates = files.map(f => parseFilenameToDate(f)).sort();
      startVal = dates[0];
      endVal = dates[dates.length - 1];
    } else {
      if (!start || !end) {
        return NextResponse.json({ error: 'Start and end dates are required' }, { status: 400 });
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

    // Sort files chronologically
    files.sort((a, b) => {
      const dateA = parseFilenameToDate(a);
      const dateB = parseFilenameToDate(b);
      return dateA.localeCompare(dateB);
    });

    const days = [];
    let totalWork = 0;
    let totalSleep = 0;
    let sleepDaysCount = 0;
    let totalDistractions = 0;

    const focusAreas = { math: 0, ml: 0, programming: 0, writing: 0 };
    const habitsSummary = {};
    for (const h of habitsList) {
      habitsSummary[h.key] = { name: h.name, completed: 0, total: 0, percent: 0 };
    }

    for (const file of files) {
      const filePath = path.join(trimmedDir, file);
      const content = fs.readFileSync(filePath, 'utf-8');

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

      // Hash content to check cache
      const fileHash = crypto.createHash('md5').update(content).digest('hex');
      const cacheKey = `${file}_${fileHash}`;
      const cached = cache[cacheKey];

      let isFallback = true;
      let dayData = null;

      if (cached) {
        dayData = cached;
        isFallback = cached.isFallback || false;
      }

      if (dayData) {
        const timeAlloc = dayData.timeAllocation || { work: 0, sleep: 0, distraction: 0 };
        totalWork += timeAlloc.work || 0;
        totalSleep += timeAlloc.sleep || 0;
        if (timeAlloc.sleep) sleepDaysCount++;
        totalDistractions += timeAlloc.distraction || 0;

        const fa = dayData.focusAreas || { math: 0, ml: 0, programming: 0, writing: 0 };
        focusAreas.math += fa.math || 0;
        focusAreas.ml += fa.ml || 0;
        focusAreas.programming += fa.programming || 0;
        focusAreas.writing += fa.writing || 0;

        const habs = dayData.habits || {};
        for (const h of habitsList) {
          if (!habitsSummary[h.key]) {
            habitsSummary[h.key] = { name: h.name, completed: 0, total: 0, percent: 0 };
          }
          habitsSummary[h.key].total++;
          if (habs[h.key]) {
            habitsSummary[h.key].completed++;
          }
        }
      }

      days.push({
        fileName: file,
        date: parseFilenameToDate(file),
        events,
        isFallback
      });
    }

    // Finalize habits summary percent
    for (const k in habitsSummary) {
      const h = habitsSummary[k];
      h.percent = h.total > 0 ? Math.round((h.completed / h.total) * 100) : 0;
    }

    const avgSleep = sleepDaysCount > 0 ? totalSleep / sleepDaysCount : 0;

    const weeklyData = {
      start: startVal,
      end: endVal,
      stats: {
        totalWork,
        avgSleep,
        totalDistractions,
        focusAreas,
        habits: habitsSummary
      },
      days
    };

    // Generate AI markdown report
    const reportMarkdown = await generateWeeklyReportAI(weeklyData, config);

    return NextResponse.json({
      success: true,
      report: reportMarkdown,
      stats: weeklyData.stats
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
