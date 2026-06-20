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
  };
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const folderKey = searchParams.get('folder');
    const fileName = searchParams.get('file');

    let folderAbsolutePath;
    if (folderKey === 'reportConfig') {
      folderAbsolutePath = path.resolve(process.cwd(), '.helper_data');
    } else if (folderKey === 'root') {
      folderAbsolutePath = process.cwd();
    } else {
      const config = getSettings();
      const folderRelativePath = config[folderKey];
      if (!folderRelativePath) {
        return NextResponse.json({ error: `Invalid folder key: ${folderKey}` }, { status: 400 });
      }
      folderAbsolutePath = path.resolve(process.cwd(), folderRelativePath);
    }

    if (!fs.existsSync(folderAbsolutePath)) {
      fs.mkdirSync(folderAbsolutePath, { recursive: true });
    }

    if (fileName) {
      const fileAbsolutePath = path.join(folderAbsolutePath, fileName);
      if (!fs.existsSync(fileAbsolutePath)) {
        return NextResponse.json({ error: 'File not found' }, { status: 404 });
      }
      const content = fs.readFileSync(fileAbsolutePath, 'utf-8');
      return NextResponse.json({ content, fileName, folderKey });
    } else {
      const files = fs.readdirSync(folderAbsolutePath)
        .filter(file => file.endsWith('.md') || file.endsWith('.json') || file.endsWith('.txt'))
        .map(file => {
          const stats = fs.statSync(path.join(folderAbsolutePath, file));
          return {
            name: file,
            mtime: stats.mtime,
            size: stats.size
          };
        });
      files.sort((a, b) => b.name.localeCompare(a.name));
      return NextResponse.json({ files, folderKey });
    }
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { folder, file, content } = await request.json();
    
    let folderAbsolutePath;
    if (folder === 'reportConfig') {
      folderAbsolutePath = path.resolve(process.cwd(), '.helper_data');
    } else if (folder === 'root') {
      folderAbsolutePath = process.cwd();
    } else {
      const config = getSettings();
      const folderRelativePath = config[folder];
      if (!folderRelativePath) {
        return NextResponse.json({ error: `Invalid folder key: ${folder}` }, { status: 400 });
      }
      folderAbsolutePath = path.resolve(process.cwd(), folderRelativePath);
    }

    if (!fs.existsSync(folderAbsolutePath)) {
      fs.mkdirSync(folderAbsolutePath, { recursive: true });
    }

    const fileAbsolutePath = path.join(folderAbsolutePath, file);
    fs.writeFileSync(fileAbsolutePath, content, 'utf-8');
    return NextResponse.json({ success: true, file, folder });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const folder = searchParams.get('folder');
    const file = searchParams.get('file');

    let folderAbsolutePath;
    if (folder === 'reportConfig') {
      folderAbsolutePath = path.resolve(process.cwd(), '.helper_data');
    } else if (folder === 'root') {
      folderAbsolutePath = process.cwd();
    } else {
      const config = getSettings();
      const folderRelativePath = config[folder];
      if (!folderRelativePath) {
        return NextResponse.json({ error: `Invalid folder key: ${folder}` }, { status: 400 });
      }
      folderAbsolutePath = path.resolve(process.cwd(), folderRelativePath);
    }

    const fileAbsolutePath = path.join(folderAbsolutePath, file);
    if (!fs.existsSync(fileAbsolutePath)) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    fs.unlinkSync(fileAbsolutePath);
    return NextResponse.json({ success: true, file, folder });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}


