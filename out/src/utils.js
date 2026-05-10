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
exports.EXCLUDED_PATTERNS = exports.EXCLUDED_DIRS = void 0;
exports.shouldExclude = shouldExclude;
exports.readJsonFile = readJsonFile;
exports.readFileContent = readFileContent;
exports.writeFileContent = writeFileContent;
exports.execCommand = execCommand;
exports.buildFolderTree = buildFolderTree;
exports.treeToMarkdown = treeToMarkdown;
exports.getWorkspaceRoot = getWorkspaceRoot;
exports.getConfig = getConfig;
exports.formatDate = formatDate;
exports.wasModifiedRecently = wasModifiedRecently;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const vscode = __importStar(require("vscode"));
/**
 * Excluded directories and file patterns
 */
exports.EXCLUDED_DIRS = new Set([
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
exports.EXCLUDED_PATTERNS = [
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
function shouldExclude(filePath) {
    const normalizedPath = filePath.replace(/\\/g, '/');
    const parts = normalizedPath.split('/');
    for (const part of parts) {
        if (exports.EXCLUDED_DIRS.has(part)) {
            return true;
        }
    }
    for (const pattern of exports.EXCLUDED_PATTERNS) {
        if (pattern instanceof RegExp) {
            if (pattern.test(filePath)) {
                return true;
            }
        }
        else {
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
function readJsonFile(filePath) {
    try {
        if (!fs.existsSync(filePath)) {
            return null;
        }
        const content = fs.readFileSync(filePath, 'utf-8');
        return JSON.parse(content);
    }
    catch (error) {
        console.error(`Error reading JSON file ${filePath}:`, error);
        return null;
    }
}
/**
 * Read file content safely
 */
function readFileContent(filePath) {
    try {
        if (!fs.existsSync(filePath)) {
            return null;
        }
        return fs.readFileSync(filePath, 'utf-8');
    }
    catch (error) {
        console.error(`Error reading file ${filePath}:`, error);
        return null;
    }
}
/**
 * Write file content safely
 */
function writeFileContent(filePath, content) {
    try {
        fs.writeFileSync(filePath, content, 'utf-8');
        return true;
    }
    catch (error) {
        console.error(`Error writing file ${filePath}:`, error);
        return false;
    }
}
/**
 * Execute shell command and return output
 */
function execCommand(command, cwd) {
    try {
        const { execSync } = require('child_process');
        return execSync(command, {
            cwd,
            encoding: 'utf-8',
            timeout: 10000,
            maxBuffer: 1024 * 1024 * 10,
            windowsHide: true
        }).trim();
    }
    catch (error) {
        // Command failed or not in git repo
        return '';
    }
}
function buildFolderTree(rootPath, currentPath = rootPath, currentDepth = 0, maxDepth = 3) {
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
            const children = [];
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
    }
    catch (error) {
        console.error(`Error building tree for ${currentPath}:`, error);
    }
    return null;
}
function buildSimpleNode(rootPath, filePath, name) {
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
    }
    catch {
        return null;
    }
}
/**
 * Format tree as markdown
 */
function treeToMarkdown(node, prefix = '', isLast = true) {
    const lines = [];
    const connector = isLast ? '└── ' : '├── ';
    const childPrefix = prefix + (isLast ? '    ' : '│   ');
    if (node.path !== '.') {
        const icon = node.type === 'directory' ? '📁 ' : '📄 ';
        lines.push(`${prefix}${connector}${icon}${node.name}`);
    }
    else if (node.children) {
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
function getWorkspaceRoot() {
    const folders = vscode.workspace.workspaceFolders;
    if (folders && folders.length > 0) {
        return folders[0].uri.fsPath;
    }
    return null;
}
/**
 * Get configuration value
 */
function getConfig(key, defaultValue) {
    const config = vscode.workspace.getConfiguration('projectContextTracker');
    return config.get(key, defaultValue);
}
/**
 * Format date for display
 */
function formatDate(date) {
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
function wasModifiedRecently(filePath, hours) {
    try {
        const stats = fs.statSync(filePath);
        const now = new Date();
        const fileTime = stats.mtime;
        const diffMs = now.getTime() - fileTime.getTime();
        const diffHours = diffMs / (1000 * 60 * 60);
        return diffHours <= hours;
    }
    catch {
        return false;
    }
}
//# sourceMappingURL=utils.js.map