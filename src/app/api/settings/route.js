import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const settingsPath = path.join(process.cwd(), 'settings.json');

function getDefaults() {
  return {
    rawLogsFolder: "./raw_logs",
    trimmedLogsFolder: "./trimmed_logs",
    reflectionsFolder: "./reflections",
    todosFolder: "./todos",
    aiProvider: "Gemini",
    geminiApiKey: "",
    geminiModel: "gemini-2.5-flash",
    openaiApiKey: "",
    openaiModel: "gpt-4o-mini",
    ollamaUrl: "http://localhost:11434",
    ollamaModel: "llama3",
    sarvamApiKey: "",
    sarvamUrl: "https://api.sarvam.ai",
    ragMode: "full_file"
  };
}

export async function GET() {
  try {
    if (!fs.existsSync(settingsPath)) {
      const defaults = getDefaults();
      fs.writeFileSync(settingsPath, JSON.stringify(defaults, null, 2), 'utf-8');
      return NextResponse.json({ ...defaults, absolutePath: settingsPath });
    }
    const data = fs.readFileSync(settingsPath, 'utf-8');
    const config = JSON.parse(data);
    return NextResponse.json({ ...config, absolutePath: settingsPath });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const newSettings = await request.json();
    const folders = [
      newSettings.rawLogsFolder,
      newSettings.trimmedLogsFolder,
      newSettings.reflectionsFolder,
      newSettings.todosFolder
    ];
    // Dynamically check and create directories
    for (const folder of folders) {
      if (folder) {
        const resolvedPath = path.resolve(process.cwd(), folder);
        if (!fs.existsSync(resolvedPath)) {
          fs.mkdirSync(resolvedPath, { recursive: true });
        }
      }
    }
    fs.writeFileSync(settingsPath, JSON.stringify(newSettings, null, 2), 'utf-8');
    return NextResponse.json({ success: true, settings: newSettings, absolutePath: settingsPath });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
