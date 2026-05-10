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
exports.getNotesFilePath = getNotesFilePath;
exports.notesFileExists = notesFileExists;
exports.getNotesContent = getNotesContent;
exports.ensureNotesFileExists = ensureNotesFileExists;
exports.formatNotesForContext = formatNotesForContext;
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const utils_1 = require("./utils");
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
function getNotesFilePath() {
    const root = (0, utils_1.getWorkspaceRoot)();
    if (!root) {
        return null;
    }
    const fileName = (0, utils_1.getConfig)('notesFileName', 'NOTES.md');
    return path.join(root, fileName);
}
/**
 * Check if NOTES.md exists
 */
function notesFileExists() {
    const filePath = getNotesFilePath();
    if (!filePath) {
        return false;
    }
    return fs.existsSync(filePath);
}
/**
 * Get NOTES.md content
 */
function getNotesContent() {
    const filePath = getNotesFilePath();
    if (!filePath) {
        return '';
    }
    const content = (0, utils_1.readFileContent)(filePath);
    return content || '';
}
/**
 * Create NOTES.md if it doesn't exist
 */
function ensureNotesFileExists() {
    const filePath = getNotesFilePath();
    if (!filePath) {
        return false;
    }
    if (fs.existsSync(filePath)) {
        return true;
    }
    return (0, utils_1.writeFileContent)(filePath, DEFAULT_NOTES_CONTENT);
}
/**
 * Format NOTES.md content for embedding in CONTEXT.md
 */
function formatNotesForContext() {
    const content = getNotesContent();
    if (!content) {
        return '_No developer notes yet. Edit NOTES.md to add context._';
    }
    return content;
}
//# sourceMappingURL=notesManager.js.map