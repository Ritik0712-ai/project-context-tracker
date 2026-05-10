import * as vscode from 'vscode';
import { getWorkspaceRoot, getConfig, shouldExclude } from './utils';
import { updateContextFile } from './contextGenerator';

let debounceTimer: NodeJS.Timeout | null = null;
let watcher: vscode.FileSystemWatcher | null = null;
let statusBarItem: vscode.StatusBarItem | null = null;

/**
 * Debounced context update
 */
function debouncedUpdate(): void {
  const debounceMs = getConfig<number>('debounceMs', 2000);
  
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }
  
  debounceTimer = setTimeout(() => {
    const success = updateContextFile();
    if (success) {
      updateStatusBar(true);
    }
  }, debounceMs);
}

/**
 * Update status bar to show current state
 */
function updateStatusBar(isActive: boolean): void {
  if (statusBarItem) {
    statusBarItem.text = isActive ? '$(check) Context: Live' : '$(sync) Context: Updating...';
    statusBarItem.color = isActive ? '#4CAF50' : '#FFC107';
  }
}

/**
 * Check if a path should trigger a context update
 */
function shouldTriggerUpdate(changedPath: string): boolean {
  // Never trigger on CONTEXT.md itself
  if (changedPath.endsWith('CONTEXT.md') || changedPath.endsWith('CONTEXT.MD')) {
    return false;
  }
  
  // Never trigger on NOTES.md changes (we handle it separately)
  if (changedPath.endsWith('NOTES.md') || changedPath.endsWith('NOTES.MD')) {
    return true; // But we do want to update on NOTES.md changes
  }
  
  // Check exclusions
  return !shouldExclude(changedPath);
}

/**
 * Handle file change events
 */
function onFileChange(uri: vscode.Uri): void {
  const changedPath = uri.fsPath;
  
  if (shouldTriggerUpdate(changedPath)) {
    updateStatusBar(false);
    debouncedUpdate();
  }
}

/**
 * Initialize file watcher
 */
export function initializeFileWatcher(context: vscode.ExtensionContext): void {
  const root = getWorkspaceRoot();
  if (!root) {
    console.log('Project Context Tracker: No workspace open');
    return;
  }
  
  // Create status bar item
  statusBarItem = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Left,
    100
  );
  statusBarItem.text = '$(sync) Context: Initializing...';
  statusBarItem.tooltip = 'Project Context Tracker';
  statusBarItem.show();
  context.subscriptions.push(statusBarItem);
  
  // Create file system watcher
  const globPatterns = [
    '**/*',
    '!**/node_modules/**',
    '!**/.git/**',
    '!**/dist/**',
    '!**/build/**',
    '!**/.next/**'
  ];
  
  watcher = vscode.workspace.createFileSystemWatcher(
    new vscode.RelativePattern(root, '**/*'),
    false, // don't ignore create
    false, // don't ignore change
    false  // don't ignore delete
  );
  
  // Listen for all file system events
  watcher.onDidCreate(uri => onFileChange(uri));
  watcher.onDidChange(uri => onFileChange(uri));
  watcher.onDidDelete(uri => onFileChange(uri));
  
  context.subscriptions.push(watcher);
  
  // Also watch for rename operations by watching the workspace
  vscode.workspace.onDidRenameFiles(event => {
    for (const file of event.files) {
      if (shouldTriggerUpdate(file.newUri.fsPath)) {
        updateStatusBar(false);
        debouncedUpdate();
        break;
      }
    }
  });
  
  // Initial context generation
  setTimeout(() => {
    const success = updateContextFile();
    updateStatusBar(success);
  }, 500);
}

/**
 * Refresh context immediately
 */
export function refreshContext(): void {
  updateStatusBar(false);
  
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
  
  const success = updateContextFile();
  updateStatusBar(success);
  
  if (success) {
    vscode.window.showInformationMessage('Project Context updated successfully!');
  } else {
    vscode.window.showErrorMessage('Failed to update Project Context');
  }
}

/**
 * Cleanup resources
 */
export function disposeFileWatcher(): void {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
  
  if (watcher) {
    watcher.dispose();
    watcher = null;
  }
  
  if (statusBarItem) {
    statusBarItem.dispose();
    statusBarItem = null;
  }
}
