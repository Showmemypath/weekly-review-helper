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
  };
}

export function trimDailyLog(content) {
  const lines = content.split('\n');
  let extracting = false;
  const extractedLines = [];

  const logHeaderRegex = /^#{1,6}\s+.*daily\s*log.*/i;
  const generalHeaderRegex = /^#{1,6}\s+/;
  const dividerRegex = /^[-*_]{3,}\s*$/;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (logHeaderRegex.test(lines[i])) {
      extracting = true;
      extractedLines.push(lines[i]);
      continue;
    }

    if (extracting) {
      if (generalHeaderRegex.test(lines[i])) {
        break;
      }
      if (dividerRegex.test(line)) {
        let foundNextHeader = false;
        for (let j = i + 1; j < lines.length; j++) {
          if (lines[j].trim() === '') continue;
          if (generalHeaderRegex.test(lines[j])) {
            foundNextHeader = true;
          }
          break;
        }
        if (foundNextHeader) {
          break;
        }
      }
      extractedLines.push(lines[i]);
    }
  }

  return extractedLines.join('\n').trim();
}

export async function POST() {
  try {
    const config = getSettings();
    const rawDir = path.resolve(process.cwd(), config.rawLogsFolder);
    const trimmedDir = path.resolve(process.cwd(), config.trimmedLogsFolder);

    if (!fs.existsSync(rawDir)) {
      return NextResponse.json({ error: 'Raw logs directory does not exist' }, { status: 400 });
    }
    if (!fs.existsSync(trimmedDir)) {
      fs.mkdirSync(trimmedDir, { recursive: true });
    }

    const files = fs.readdirSync(rawDir).filter(file => file.endsWith('.md'));
    const processed = [];

    for (const file of files) {
      const rawFilePath = path.join(rawDir, file);
      const content = fs.readFileSync(rawFilePath, 'utf-8');
      const trimmed = trimDailyLog(content);

      if (trimmed) {
        // Output file prefix 'd_'
        const outputFileName = file.startsWith('d_') ? file : `d_${file}`;
        const outputFilePath = path.join(trimmedDir, outputFileName);
        fs.writeFileSync(outputFilePath, trimmed, 'utf-8');
        processed.push({ original: file, trimmed: outputFileName });
      }
    }

    return NextResponse.json({ success: true, processed, count: processed.length });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
