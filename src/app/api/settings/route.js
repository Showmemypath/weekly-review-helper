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
    let config;
    if (!fs.existsSync(settingsPath)) {
      config = getDefaults();
    } else {
      const data = fs.readFileSync(settingsPath, 'utf-8');
      config = JSON.parse(data);
    }

    // Standardize profiles shape
    const activeProfile = config.activeProfile || 'default';
    const profiles = config.profiles || {
      default: {
        rawLogsFolder: config.rawLogsFolder || "./raw_logs",
        trimmedLogsFolder: config.trimmedLogsFolder || "./trimmed_logs",
        reflectionsFolder: config.reflectionsFolder || "./reflections",
        todosFolder: config.todosFolder || "./todos",
        aiProvider: config.aiProvider || "Gemini",
        geminiApiKey: config.geminiApiKey || "",
        geminiModel: config.geminiModel || "gemini-2.5-flash",
        openaiApiKey: config.openaiApiKey || "",
        openaiModel: config.openaiModel || "gpt-4o-mini",
        ollamaUrl: config.ollamaUrl || "http://localhost:11434",
        ollamaModel: config.ollamaModel || "llama3",
        sarvamApiKey: config.sarvamApiKey || "",
        sarvamUrl: config.sarvamUrl || "https://api.sarvam.ai",
        ragMode: config.ragMode || "full_file"
      }
    };

    const finalConfig = {
      ...config,
      activeProfile,
      profiles
    };

    // Save back if was missing profile structure
    if (!config.profiles || !config.activeProfile) {
      fs.writeFileSync(settingsPath, JSON.stringify(finalConfig, null, 2), 'utf-8');
    }

    return NextResponse.json({ ...finalConfig, absolutePath: settingsPath });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const newSettings = await request.json();
    const activeProfile = newSettings.activeProfile || 'default';
    const profiles = newSettings.profiles || { default: getDefaults() };

    // Get selected profile configuration
    const activeConfig = profiles[activeProfile] || getDefaults();

    // Dynamically check and create directories for active config
    const folders = [
      activeConfig.rawLogsFolder,
      activeConfig.trimmedLogsFolder,
      activeConfig.reflectionsFolder,
      activeConfig.todosFolder
    ];
    for (const folder of folders) {
      if (folder) {
        const resolvedPath = path.resolve(process.cwd(), folder);
        if (!fs.existsSync(resolvedPath)) {
          fs.mkdirSync(resolvedPath, { recursive: true });
        }
      }
    }

    // Merge root variables with active profile configuration
    const mergedSettings = {
      ...newSettings,
      ...activeConfig, // Elevate folders & keys to root so all other endpoints load them directly
      activeProfile,
      profiles
    };

    fs.writeFileSync(settingsPath, JSON.stringify(mergedSettings, null, 2), 'utf-8');
    return NextResponse.json({ success: true, settings: mergedSettings, absolutePath: settingsPath });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
