import * as vscode from 'vscode';
import { initializeFileWatcher, refreshContext, disposeFileWatcher } from './src/fileWatcher';

/**
 * VS Code Extension: Project Context Tracker
 * 
 * Automatically maintains a CONTEXT.md file at the root of the current workspace.
 * The context file includes project overview, folder structure, dependencies,
 * git activity, active files, developer notes, and inferred project intelligence.
 */

// The module 'vscode' contains the VS Code extensibility API
// Import via: const vscode = require('vscode');

/**
 * Called when the extension is activated.
 * This is triggered when VS Code opens a workspace containing files.
 */
export function activate(context: vscode.ExtensionContext) {
  console.log('Project Context Tracker extension activated!');
  
  // Initialize file watcher for the workspace
  initializeFileWatcher(context);
  
  // Register the refresh command
  const refreshCommand = vscode.commands.registerCommand(
    'projectContext.refresh',
    () => {
      refreshContext();
    }
  );
  
  context.subscriptions.push(refreshCommand);
  
  // Show a welcome message on first activation
  const root = (vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders[0])?.uri.fsPath;
  if (root) {
    vscode.window.showInformationMessage(
      `Project Context Tracker is now monitoring: ${root}`,
      'Open CONTEXT.md'
    ).then(selection => {
      if (selection === 'Open CONTEXT.md') {
        const contextPath = vscode.Uri.file(`${root}/CONTEXT.md`);
        vscode.workspace.openTextDocument(contextPath).then(doc => {
          vscode.window.showTextDocument(doc);
        });
      }
    });
  }
}

/**
 * Called when the extension is deactivated.
 * Clean up any resources.
 */
export function deactivate() {
  console.log('Project Context Tracker extension deactivated.');
  disposeFileWatcher();
}
