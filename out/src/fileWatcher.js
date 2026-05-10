"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.initializeFileWatcher = initializeFileWatcher;
exports.refreshContext = refreshContext;
exports.disposeFileWatcher = disposeFileWatcher;
const vscode = __importStar(require("vscode"));
const utils_1 = require("./utils");
const contextGenerator_1 = require("./contextGenerator");
let debounceTimer = null;
let watcher = null;
let statusBarItem = null;
/**
 * Debounced context update
 */
function debouncedUpdate() {
    const debounceMs = (0, utils_1.getConfig)('debounceMs', 2000);
    if (debounceTimer) {
        clearTimeout(debounceTimer);
    }
    debounceTimer = setTimeout(() => {
        const success = (0, contextGenerator_1.updateContextFile)();
        if (success) {
            updateStatusBar(true);
        }
    }, debounceMs);
}
/**
 * Update status bar to show current state
 */
function updateStatusBar(isActive) {
    if (statusBarItem) {
        statusBarItem.text = isActive ? '$(check) Context: Live' : '$(sync) Context: Updating...';
        statusBarItem.color = isActive ? '#4CAF50' : '#FFC107';
    }
}
/**
 * Check if a path should trigger a context update
 */
function shouldTriggerUpdate(changedPath) {
    // Never trigger on CONTEXT.md itself
    if (changedPath.endsWith('CONTEXT.md') || changedPath.endsWith('CONTEXT.MD')) {
        return false;
    }
    // Never trigger on NOTES.md changes (we handle it separately)
    if (changedPath.endsWith('NOTES.md') || changedPath.endsWith('NOTES.MD')) {
        return true; // But we do want to update on NOTES.md changes
    }
    // Check exclusions
    return !(0, utils_1.shouldExclude)(changedPath);
}
/**
 * Handle file change events
 */
function onFileChange(uri) {
    const changedPath = uri.fsPath;
    if (shouldTriggerUpdate(changedPath)) {
        updateStatusBar(false);
        debouncedUpdate();
    }
}
/**
 * Initialize file watcher
 */
function initializeFileWatcher(context) {
    const root = (0, utils_1.getWorkspaceRoot)();
    if (!root) {
        console.log('Project Context Tracker: No workspace open');
        return;
    }
    // Create status bar item
    statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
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
    watcher = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(root, '**/*'), false, // don't ignore create
    false, // don't ignore change
    false // don't ignore delete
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
        const success = (0, contextGenerator_1.updateContextFile)();
        updateStatusBar(success);
    }, 500);
}
/**
 * Refresh context immediately
 */
function refreshContext() {
    updateStatusBar(false);
    if (debounceTimer) {
        clearTimeout(debounceTimer);
        debounceTimer = null;
    }
    const success = (0, contextGenerator_1.updateContextFile)();
    updateStatusBar(success);
    if (success) {
        vscode.window.showInformationMessage('Project Context updated successfully!');
    }
    else {
        vscode.window.showErrorMessage('Failed to update Project Context');
    }
}
/**
 * Cleanup resources
 */
function disposeFileWatcher() {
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
//# sourceMappingURL=fileWatcher.js.map