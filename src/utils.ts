import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';

/**
 * Excluded directories and file patterns
 */
export const EXCLUDED_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  '.next',
  '.cache',
  '__pycache__',
  '.nuxt',
  '.svelte-kit',
  'coverage',
  '.turbo',
  '.vercel',
  '.output'
]);

export const EXCLUDED_PATTERNS = [
  /\.lock$/,
  /\.env$/,
  /\.env\./,
  /\.gitignore$/,
  /\.DS_Store$/,
  'Thumbs.db',
  /\.log$/
];

/**
 * Check if a path should be excluded
 */
export function shouldExclude(filePath: string): boolean {
  const normalizedPath = filePath.replace(/\\/g, '/');
  const parts = normalizedPath.split('/');
  
  for (const part of parts) {
    if (EXCLUDED_DIRS.has(part)) {
      return true;
    }
  }
  
  for (const pattern of EXCLUDED_PATTERNS) {
    if (pattern instanceof RegExp) {
      if (pattern.test(filePath)) {
        return true;
      }
    } else {
      if (filePath.includes(pattern)) {
        return true;
      }
    }
  }
  
  return false;
}

/**
 * Read JSON file safely
 */
export function readJsonFile<T>(filePath: string): T | null {
  try {
    if (!fs.existsSync(filePath)) {
      return null;
    }
    const content = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(content) as T;
  } catch (error) {
    console.error(`Error reading JSON file ${filePath}:`, error);
    return null;
  }
}

/**
 * Read file content safely
 */
export function readFileContent(filePath: string): string | null {
  try {
    if (!fs.existsSync(filePath)) {
      return null;
    }
    return fs.readFileSync(filePath, 'utf-8');
  } catch (error) {
    console.error(`Error reading file ${filePath}:`, error);
    return null;
  }
}

/**
 * Write file content safely
 */
export function writeFileContent(filePath: string, content: string): boolean {
  try {
    fs.writeFileSync(filePath, content, 'utf-8');
    return true;
  } catch (error) {
    console.error(`Error writing file ${filePath}:`, error);
    return false;
  }
}

/**
 * Execute shell command and return output
 */
export function execCommand(command: string, cwd: string): string {
  try {
    const { execSync } = require('child_process');
    return execSync(command, {
      cwd,
      encoding: 'utf-8',
      timeout: 10000,
      maxBuffer: 1024 * 1024 * 10,
      windowsHide: true
    }).trim();
  } catch (error: any) {
    // Command failed or not in git repo
    return '';
  }
}

/**
 * Get folder tree structure
 */
export interface TreeNode {
  name: string;
  type: 'file' | 'directory';
  children?: TreeNode[];
  path: string;
}

export function buildFolderTree(
  rootPath: string,
  currentPath: string = rootPath,
  currentDepth: number = 0,
  maxDepth: number = 3
): TreeNode | null {
  if (shouldExclude(path.relative(rootPath, currentPath))) {
    return null;
  }
  
  try {
    const stats = fs.statSync(currentPath);
    
    if (stats.isFile()) {
      return {
        name: path.basename(currentPath),
        type: 'file',
        path: path.relative(rootPath, currentPath)
      };
    }
    
    if (stats.isDirectory()) {
      const children: TreeNode[] = [];
      const entries = fs.readdirSync(currentPath);
      
      for (const entry of entries) {
        if (shouldExclude(entry)) {
          continue;
        }
        
        const childPath = path.join(currentPath, entry);
        const childNode = currentDepth < maxDepth - 1
          ? buildFolderTree(rootPath, childPath, currentDepth + 1, maxDepth)
          : buildSimpleNode(rootPath, childPath, entry);
        
        if (childNode) {
          children.push(childNode);
        }
      }
      
      // Sort: directories first, then files, alphabetically
      children.sort((a, b) => {
        if (a.type !== b.type) {
          return a.type === 'directory' ? -1 : 1;
        }
        return a.name.localeCompare(b.name);
      });
      
      return {
        name: path.basename(currentPath),
        type: 'directory',
        children,
        path: path.relative(rootPath, currentPath) || '.'
      };
    }
  } catch (error) {
    console.error(`Error building tree for ${currentPath}:`, error);
  }
  
  return null;
}

function buildSimpleNode(rootPath: string, filePath: string, name: string): TreeNode | null {
  try {
    const stats = fs.statSync(filePath);
    if (stats.isDirectory()) {
      return {
        name,
        type: 'directory',
        path: path.relative(rootPath, filePath)
      };
    }
    return {
      name,
      type: 'file',
      path: path.relative(rootPath, filePath)
    };
  } catch {
    return null;
  }
}

/**
 * Format tree as markdown
 */
export function treeToMarkdown(node: TreeNode, prefix: string = '', isLast: boolean = true): string[] {
  const lines: string[] = [];
  const connector = isLast ? '└── ' : '├── ';
  const childPrefix = prefix + (isLast ? '    ' : '│   ');
  
  if (node.path !== '.') {
    const icon = node.type === 'directory' ? '📁 ' : '📄 ';
    lines.push(`${prefix}${connector}${icon}${node.name}`);
  } else if (node.children) {
    lines.push(`📁 ${node.name}`);
  }
  
  if (node.children) {
    for (let i = 0; i < node.children.length; i++) {
      const child = node.children[i];
      const childIsLast = i === node.children.length - 1;
      lines.push(...treeToMarkdown(child, childPrefix, childIsLast));
    }
  }
  
  return lines;
}

/**
 * Get workspace root path
 */
export function getWorkspaceRoot(): string | null {
  const folders = vscode.workspace.workspaceFolders;
  if (folders && folders.length > 0) {
    return folders[0].uri.fsPath;
  }
  return null;
}

/**
 * Get configuration value
 */
export function getConfig<T>(key: string, defaultValue: T): T {
  const config = vscode.workspace.getConfiguration('projectContextTracker');
  return config.get<T>(key, defaultValue);
}

/**
 * Format date for display
 */
export function formatDate(date: Date): string {
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

/**
 * Check if file was modified within last N hours
 */
export function wasModifiedRecently(filePath: string, hours: number): boolean {
  try {
    const stats = fs.statSync(filePath);
    const now = new Date();
    const fileTime = stats.mtime;
    const diffMs = now.getTime() - fileTime.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    return diffHours <= hours;
  } catch {
    return false;
  }
}
