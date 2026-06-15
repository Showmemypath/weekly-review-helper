import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const settingsPath = path.join(process.cwd(), 'settings.json');

function getSettings() {
  if (fs.existsSync(settingsPath)) {
    return JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
  }
  return {
    todosFolder: "./todos",
  };
}

export function parseTodoFile(content) {
  const lines = content.split('\n');
  const tasks = [];
  
  const checkboxRegex = /^(\s*[-*+]\s+)?\[([ xX])\]\s*(.*)$/;
  const bulletOrNumberRegex = /^(\s*[-*+]\s+|\s*\d+\.\s+)(.*)$/;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();
    if (trimmed === '') continue;

    // Skip markdown headers
    if (trimmed.startsWith('#')) continue;

    // Try checkbox
    const checkboxMatch = rawLine.match(checkboxRegex);
    if (checkboxMatch) {
      const isCompleted = checkboxMatch[2].toLowerCase() === 'x';
      let text = checkboxMatch[3].trim();
      let cleanText = text;
      if (text.startsWith('~~') && text.endsWith('~~')) {
        cleanText = text.slice(2, -2).trim();
      }
      tasks.push({
        index: i,
        rawLine,
        text: cleanText,
        completed: isCompleted || text.startsWith('~~'),
        type: 'checkbox'
      });
      continue;
    }

    // Try plain bullet or number
    const bulletMatch = rawLine.match(bulletOrNumberRegex);
    if (bulletMatch) {
      let text = bulletMatch[2].trim();
      const isStrikethrough = text.startsWith('~~') && text.endsWith('~~');
      let cleanText = text;
      if (isStrikethrough) {
        cleanText = text.slice(2, -2).trim();
      }
      tasks.push({
        index: i,
        rawLine,
        text: cleanText,
        completed: isStrikethrough,
        type: 'bullet'
      });
    }
  }

  return tasks;
}

export async function GET() {
  try {
    const config = getSettings();
    const todosDir = path.resolve(process.cwd(), config.todosFolder);

    if (!fs.existsSync(todosDir)) {
      return NextResponse.json({ todos: [], stats: {} });
    }

    const files = fs.readdirSync(todosDir).filter(file => file.endsWith('.md'));
    const dailyTodos = [];
    let grandTotal = 0;
    let grandCompleted = 0;

    for (const file of files) {
      const filePath = path.join(todosDir, file);
      const content = fs.readFileSync(filePath, 'utf-8');
      const tasks = parseTodoFile(content);

      // Extract date from name: todo_2026_06_11.md -> 2026-06-11
      const dateMatch = file.match(/todo_(\d{4})_(\d{2})_(\d{2})/);
      const date = dateMatch ? `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}` : file.replace('todo_', '').replace('.md', '').replace(/_/g, '-');

      const completed = tasks.filter(t => t.completed).length;
      const total = tasks.length;
      grandTotal += total;
      grandCompleted += completed;

      dailyTodos.push({
        fileName: file,
        date,
        tasks,
        stats: {
          completed,
          total,
          percent: total > 0 ? Math.round((completed / total) * 100) : 0
        }
      });
    }

    // Sort by date descending
    dailyTodos.sort((a, b) => b.date.localeCompare(a.date));

    return NextResponse.json({
      todos: dailyTodos,
      stats: {
        completed: grandCompleted,
        total: grandTotal,
        percent: grandTotal > 0 ? Math.round((grandCompleted / grandTotal) * 100) : 0
      }
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    
    if (body.action === 'generate') {
      const config = getSettings();
      const rawLogsDir = path.resolve(process.cwd(), config.rawLogsFolder);
      const todosDir = path.resolve(process.cwd(), config.todosFolder);

      if (!fs.existsSync(rawLogsDir)) {
        return NextResponse.json({ error: 'Raw logs directory not found' }, { status: 404 });
      }
      if (!fs.existsSync(todosDir)) {
        fs.mkdirSync(todosDir, { recursive: true });
      }

      const logFiles = fs.readdirSync(rawLogsDir).filter(f => f.endsWith('.md'));
      const created = [];
      const monthMap = {
        january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
        july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
        jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12
      };

      for (const logFile of logFiles) {
        const name = logFile.replace(/\.md$/, '').trim();
        let dateObj = null;

        // Try YYYY-MM-DD or YYYY_MM_DD
        const ymdMatch = name.match(/(\d{4})[-_](\d{1,2})[-_](\d{1,2})/);
        if (ymdMatch) {
          dateObj = {
            year: parseInt(ymdMatch[1], 10),
            month: parseInt(ymdMatch[2], 10),
            day: parseInt(ymdMatch[3], 10)
          };
        } else {
          // Try Month Day pattern
          const monthDayMatch = name.match(/(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec)\s*(\d+)/i);
          if (monthDayMatch) {
            const mName = monthDayMatch[1].toLowerCase();
            const month = monthMap[mName];
            const day = parseInt(monthDayMatch[2], 10);
            
            const yearMatch = name.match(/\b(20\d{2})\b/);
            const year = yearMatch ? parseInt(yearMatch[1], 10) : 2026;
            
            dateObj = { year, month, day };
          }
        }

        if (dateObj) {
          const { year, month, day } = dateObj;
          const m2 = String(month).padStart(2, '0');
          const d2 = String(day).padStart(2, '0');
          
          const candidateNames = [
            `todo_${year}_${m2}_${d2}.md`,
            `todo_${year}_${month}_${day}.md`,
            `todo_${year}_${m2}_${day}.md`,
            `todo_${year}_${month}_${d2}.md`
          ];

          const exists = candidateNames.some(cand => fs.existsSync(path.join(todosDir, cand)));
          
          if (!exists) {
            const newTodoName = `todo_${year}_${m2}_${d2}.md`;
            const filePath = path.join(todosDir, newTodoName);
            const dateStr = `${year}-${m2}-${d2}`;
            const fileContent = `# To-dos - ${dateStr}\n`;
            fs.writeFileSync(filePath, fileContent, 'utf-8');
            created.push(newTodoName);
          }
        }
      }

      return NextResponse.json({ success: true, created, count: created.length });
    }

    const { fileName, taskIndex, completed } = body;
    const config = getSettings();
    const todosDir = path.resolve(process.cwd(), config.todosFolder);
    const filePath = path.join(todosDir, fileName);

    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ error: 'Todo file not found' }, { status: 404 });
    }

    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.split('\n');

    if (taskIndex < 0 || taskIndex >= lines.length) {
      return NextResponse.json({ error: 'Invalid task index' }, { status: 400 });
    }

    const rawLine = lines[taskIndex];
    const checkboxRegex = /^(\s*[-*+]\s+)?\[([ xX])\]\s*(.*)$/;
    const bulletOrNumberRegex = /^(\s*[-*+]\s+|\s*\d+\.\s+)(.*)$/;

    let updatedLine = rawLine;

    // Check if it's a checkbox task
    const checkboxMatch = rawLine.match(checkboxRegex);
    if (checkboxMatch) {
      const prefix = checkboxMatch[1] || '- ';
      const text = checkboxMatch[3];
      
      // Keep or strip strikethrough based on completion
      let cleanText = text;
      if (text.startsWith('~~') && text.endsWith('~~')) {
        cleanText = text.slice(2, -2).trim();
      }
      
      if (completed) {
        updatedLine = `${prefix}[x] ${cleanText}`;
      } else {
        updatedLine = `${prefix}[ ] ${cleanText}`;
      }
    } else {
      // It's a plain bullet or numbered list
      const bulletMatch = rawLine.match(bulletOrNumberRegex);
      if (bulletMatch) {
        const prefix = bulletMatch[1];
        const text = bulletMatch[2].trim();
        
        let cleanText = text;
        if (text.startsWith('~~') && text.endsWith('~~')) {
          cleanText = text.slice(2, -2).trim();
        }
        
        if (completed) {
          updatedLine = `${prefix}~~${cleanText}~~`;
        } else {
          updatedLine = `${prefix}${cleanText}`;
        }
      }
    }

    lines[taskIndex] = updatedLine;
    fs.writeFileSync(filePath, lines.join('\n'), 'utf-8');

    return NextResponse.json({ success: true, updatedLine });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
