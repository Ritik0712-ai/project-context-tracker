import * as path from 'path';
import * as fs from 'fs';
import { getWorkspaceRoot, getConfig, readFileContent, writeFileContent } from './utils';

const DEFAULT_NOTES_CONTENT = `# Developer Notes

Add your project decisions, context, and notes here.

## Architecture Decisions

- [List key architectural choices and why]

## API Design

- [API conventions, patterns used]

## Known Issues

- [Document any known limitations or workarounds]

## Future Plans

- [Upcoming features or improvements]
`;

/**
 * Get the NOTES.md file path
 */
export function getNotesFilePath(): string | null {
  const root = getWorkspaceRoot();
  if (!root) { return null; }
  
  const fileName = getConfig<string>('notesFileName', 'NOTES.md');
  return path.join(root, fileName);
}

/**
 * Check if NOTES.md exists
 */
export function notesFileExists(): boolean {
  const filePath = getNotesFilePath();
  if (!filePath) { return false; }
  
  return fs.existsSync(filePath);
}

/**
 * Get NOTES.md content
 */
export function getNotesContent(): string {
  const filePath = getNotesFilePath();
  if (!filePath) { return ''; }
  
  const content = readFileContent(filePath);
  return content || '';
}

/**
 * Create NOTES.md if it doesn't exist
 */
export function ensureNotesFileExists(): boolean {
  const filePath = getNotesFilePath();
  if (!filePath) { return false; }
  
  if (fs.existsSync(filePath)) {
    return true;
  }
  
  return writeFileContent(filePath, DEFAULT_NOTES_CONTENT);
}

/**
 * Format NOTES.md content for embedding in CONTEXT.md
 */
export function formatNotesForContext(): string {
  const content = getNotesContent();
  
  if (!content) {
    return '_No developer notes yet. Edit NOTES.md to add context._';
  }
  
  return content;
}
