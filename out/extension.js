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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const fileWatcher_1 = require("./src/fileWatcher");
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
function activate(context) {
    console.log('Project Context Tracker extension activated!');
    // Initialize file watcher for the workspace
    (0, fileWatcher_1.initializeFileWatcher)(context);
    // Register the refresh command
    const refreshCommand = vscode.commands.registerCommand('projectContext.refresh', () => {
        (0, fileWatcher_1.refreshContext)();
    });
    context.subscriptions.push(refreshCommand);
    // Show a welcome message on first activation
    const root = (vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders[0])?.uri.fsPath;
    if (root) {
        vscode.window.showInformationMessage(`Project Context Tracker is now monitoring: ${root}`, 'Open CONTEXT.md').then(selection => {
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
function deactivate() {
    console.log('Project Context Tracker extension deactivated.');
    (0, fileWatcher_1.disposeFileWatcher)();
}
//# sourceMappingURL=extension.js.map