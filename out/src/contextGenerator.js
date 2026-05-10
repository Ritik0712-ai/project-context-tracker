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
exports.generateContext = generateContext;
exports.updateContextFile = updateContextFile;
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const utils_1 = require("./utils");
const gitAnalyzer_1 = require("./gitAnalyzer");
const notesManager_1 = require("./notesManager");
const projectIntelligence_1 = require("./projectIntelligence");
/**
 * Detect project type and read project info
 */
function detectProjectInfo() {
    const root = (0, utils_1.getWorkspaceRoot)();
    if (!root) {
        return { name: 'Unknown Project', description: '', techStack: [] };
    }
    // Try package.json (Node.js/npm projects)
    const packagePath = path.join(root, 'package.json');
    const packageData = (0, utils_1.readJsonFile)(packagePath);
    if (packageData) {
        const techStack = detectTechStack(packageData);
        return {
            name: packageData.name || path.basename(root),
            description: packageData.description || '',
            techStack
        };
    }
    // Try requirements.txt (Python projects)
    const requirementsPath = path.join(root, 'requirements.txt');
    if (fs.existsSync(requirementsPath)) {
        const content = (0, utils_1.readFileContent)(requirementsPath) || '';
        const deps = content.split('\n')
            .filter(line => line.trim() && !line.startsWith('#'))
            .slice(0, 10);
        return {
            name: path.basename(root),
            description: 'Python Project',
            techStack: ['Python', ...deps.map(d => d.split('==')[0].split('>=')[0].trim())]
        };
    }
    // Try go.mod (Go projects)
    const goModPath = path.join(root, 'go.mod');
    if (fs.existsSync(goModPath)) {
        const content = (0, utils_1.readFileContent)(goModPath) || '';
        const match = content.match(/module\s+([^\s]+)/);
        return {
            name: match ? match[1] : path.basename(root),
            description: 'Go Project',
            techStack: ['Go']
        };
    }
    // Try pom.xml (Java/Maven projects)
    const pomPath = path.join(root, 'pom.xml');
    if (fs.existsSync(pomPath)) {
        const content = (0, utils_1.readFileContent)(pomPath) || '';
        const nameMatch = content.match(/<artifactId>([^<]+)<\/artifactId>/);
        const descMatch = content.match(/<description>([^<]+)<\/description>/);
        return {
            name: nameMatch ? nameMatch[1] : path.basename(root),
            description: descMatch ? descMatch[1] : 'Java/Maven Project',
            techStack: ['Java', 'Maven']
        };
    }
    // Try Cargo.toml (Rust projects)
    const cargoPath = path.join(root, 'Cargo.toml');
    if (fs.existsSync(cargoPath)) {
        const content = (0, utils_1.readFileContent)(cargoPath) || '';
        const nameMatch = content.match(/name\s*=\s*"([^"]+)"/);
        return {
            name: nameMatch ? nameMatch[1] : path.basename(root),
            description: 'Rust Project',
            techStack: ['Rust']
        };
    }
    // Try pubspec.yaml (Dart/Flutter projects)
    const pubspecPath = path.join(root, 'pubspec.yaml');
    if (fs.existsSync(pubspecPath)) {
        const content = (0, utils_1.readFileContent)(pubspecPath) || '';
        const nameMatch = content.match(/name:\s*([^\s]+)/);
        const descMatch = content.match(/description:\s*([^\n]+)/);
        return {
            name: nameMatch ? nameMatch[1] : path.basename(root),
            description: descMatch ? descMatch[1] : 'Dart/Flutter Project',
            techStack: ['Dart', 'Flutter']
        };
    }
    // Fallback: use folder name
    return {
        name: path.basename(root),
        description: readFirstParagraphOfReadme() || 'Project',
        techStack: []
    };
}
/**
 * Detect tech stack from package.json
 */
function detectTechStack(packageData) {
    const stack = [];
    const allDeps = {
        ...packageData.dependencies,
        ...packageData.devDependencies
    };
    // Frontend frameworks
    if (allDeps.next) {
        stack.push('Next.js');
    }
    else if (allDeps['@angular/core']) {
        stack.push('Angular');
    }
    else if (allDeps.svelte) {
        stack.push('Svelte');
    }
    else if (allDeps.vue) {
        stack.push('Vue.js');
    }
    else if (allDeps.react) {
        stack.push('React');
    }
    // Backend frameworks
    if (allDeps['@nestjs/core']) {
        stack.push('NestJS');
    }
    else if (allDeps.express) {
        stack.push('Express');
    }
    else if (allDeps.fastify) {
        stack.push('Fastify');
    }
    else if (allDeps.koa) {
        stack.push('Koa');
    }
    // Database/ORM
    if (allDeps.prisma) {
        stack.push('Prisma');
    }
    else if (allDeps.mongoose) {
        stack.push('Mongoose');
    }
    else if (allDeps.typeorm) {
        stack.push('TypeORM');
    }
    else if (allDeps.sequelize) {
        stack.push('Sequelize');
    }
    // Styling
    if (allDeps['tailwindcss']) {
        stack.push('Tailwind CSS');
    }
    else if (allDeps['styled-components']) {
        stack.push('styled-components');
    }
    else if (allDeps['@emotion/react']) {
        stack.push('Emotion');
    }
    // Build tools
    if (allDeps.vite) {
        stack.push('Vite');
    }
    else if (allDeps.webpack) {
        stack.push('Webpack');
    }
    // Testing
    if (allDeps.jest) {
        stack.push('Jest');
    }
    else if (allDeps.vitest) {
        stack.push('Vitest');
    }
    else if (allDeps.cypress) {
        stack.push('Cypress');
    }
    // State management
    if (allDeps['@reduxjs/toolkit']) {
        stack.push('Redux Toolkit');
    }
    else if (allDeps.zustand) {
        stack.push('Zustand');
    }
    else if (allDeps.jotai) {
        stack.push('Jotai');
    }
    // TypeScript
    if (allDeps.typescript) {
        stack.push('TypeScript');
    }
    return stack.length > 0 ? stack : ['Node.js'];
}
/**
 * Read first paragraph from README.md
 */
function readFirstParagraphOfReadme() {
    const root = (0, utils_1.getWorkspaceRoot)();
    if (!root) {
        return null;
    }
    const readmePath = path.join(root, 'README.md');
    const content = (0, utils_1.readFileContent)(readmePath);
    if (!content) {
        return null;
    }
    // Get first paragraph (text before first empty line)
    const lines = content.split('\n');
    const paragraphs = [];
    let currentParagraph = '';
    for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed === '') {
            if (currentParagraph) {
                paragraphs.push(currentParagraph);
                currentParagraph = '';
            }
        }
        else if (!trimmed.startsWith('#') && !trimmed.startsWith('!')) {
            currentParagraph += ' ' + trimmed;
        }
    }
    if (currentParagraph) {
        paragraphs.push(currentParagraph);
    }
    return paragraphs[0]?.trim().slice(0, 200) || null;
}
/**
 * Get dependencies from package.json
 */
function getDependenciesMarkdown() {
    const root = (0, utils_1.getWorkspaceRoot)();
    if (!root) {
        return '';
    }
    const packagePath = path.join(root, 'package.json');
    const packageData = (0, utils_1.readJsonFile)(packagePath);
    if (!packageData) {
        // Try requirements.txt for Python
        const requirementsPath = path.join(root, 'requirements.txt');
        const content = (0, utils_1.readFileContent)(requirementsPath);
        if (content) {
            const deps = content.split('\n')
                .filter(line => line.trim() && !line.startsWith('#'))
                .slice(0, 15);
            return `| Package | Version |\n|---------|---------|\n` +
                deps.map(d => {
                    const parts = d.split(/==|>=|<=/);
                    return `| ${parts[0]} | ${parts[1] || 'latest'} |`;
                }).join('\n');
        }
        return '_No dependencies file found_';
    }
    let md = '';
    if (packageData.dependencies && Object.keys(packageData.dependencies).length > 0) {
        md += '| Package | Version |\n|---------|---------|\n';
        for (const [name, version] of Object.entries(packageData.dependencies).slice(0, 20)) {
            md += `| \`${name}\` | \`${version}\` |\n`;
        }
    }
    if (packageData.devDependencies && Object.keys(packageData.devDependencies).length > 0) {
        md += '\n**Dev Dependencies:**\n\n';
        md += '| Package | Version |\n|---------|---------|\n';
        for (const [name, version] of Object.entries(packageData.devDependencies).slice(0, 15)) {
            md += `| \`${name}\` | \`${version}\` |\n`;
        }
    }
    return md || '_No dependencies found_';
}
/**
 * Get folder structure as markdown
 */
function getFolderStructureMarkdown() {
    const root = (0, utils_1.getWorkspaceRoot)();
    if (!root) {
        return '_No workspace open_';
    }
    const maxDepth = (0, utils_1.getConfig)('maxFolderDepth', 3);
    const tree = (0, utils_1.buildFolderTree)(root, root, 0, maxDepth);
    if (!tree || !tree.children) {
        return '_Unable to generate folder structure_';
    }
    const lines = [];
    for (let i = 0; i < tree.children.length; i++) {
        const child = tree.children[i];
        const isLast = i === tree.children.length - 1;
        lines.push(...(0, utils_1.treeToMarkdown)(child, '', isLast));
    }
    return lines.join('\n');
}
/**
 * Get active files (modified in last 24 hours)
 */
function getActiveFilesMarkdown() {
    const root = (0, utils_1.getWorkspaceRoot)();
    if (!root) {
        return '_No workspace open_';
    }
    // Try git-based approach first
    const gitFiles = (0, gitAnalyzer_1.getRecentlyModifiedFiles)(24);
    if (gitFiles.length > 0) {
        return gitFiles.map(f => `- \`${f}\``).join('\n');
    }
    // Fallback: scan filesystem
    const recentFiles = [];
    const workspaceRoot = root;
    function scanDirectory(dir, depth = 0) {
        if (depth > 3 || !workspaceRoot) {
            return;
        }
        try {
            const entries = fs.readdirSync(dir);
            const oneDayAgo = Date.now() - (24 * 60 * 60 * 1000);
            for (const entry of entries) {
                if (entry.startsWith('.')) {
                    continue;
                }
                const fullPath = path.join(dir, entry);
                try {
                    const stats = fs.statSync(fullPath);
                    if (stats.isFile()) {
                        if (stats.mtime.getTime() > oneDayAgo) {
                            const relativePath = path.relative(workspaceRoot, fullPath);
                            if (relativePath) {
                                recentFiles.push(relativePath);
                            }
                        }
                    }
                    else if (stats.isDirectory()) {
                        scanDirectory(fullPath, depth + 1);
                    }
                }
                catch {
                    // Skip
                }
            }
        }
        catch {
            // Skip
        }
    }
    scanDirectory(root);
    if (recentFiles.length === 0) {
        return '_No files modified in the last 24 hours_';
    }
    return recentFiles.slice(0, 20).map(f => `- \`${f}\``).join('\n');
}
/**
 * Generate the complete CONTEXT.md content
 */
function generateContext() {
    const root = (0, utils_1.getWorkspaceRoot)();
    if (!root) {
        return '# Project Context\n\n_No workspace open_';
    }
    // Ensure NOTES.md exists
    (0, notesManager_1.ensureNotesFileExists)();
    const now = new Date();
    const projectInfo = detectProjectInfo();
    const gitInfo = (0, gitAnalyzer_1.getGitInfo)();
    const intelligence = (0, projectIntelligence_1.gatherProjectIntelligence)();
    const lines = [];
    // Header with timestamp
    lines.push('# Project Context');
    lines.push('');
    lines.push(`> **Last updated:** ${(0, utils_1.formatDate)(now)}`);
    lines.push('');
    lines.push('---');
    lines.push('');
    // Project Overview
    lines.push('## 1. Project Overview');
    lines.push('');
    lines.push(`**Name:** ${projectInfo.name}`);
    lines.push('');
    if (projectInfo.description) {
        lines.push(`**Description:** ${projectInfo.description}`);
        lines.push('');
    }
    if (projectInfo.techStack.length > 0) {
        lines.push('**Tech Stack:**');
        lines.push('');
        for (const tech of projectInfo.techStack) {
            lines.push(`- ${tech}`);
        }
        lines.push('');
    }
    lines.push('---');
    lines.push('');
    // Folder Structure
    lines.push('## 2. Folder Structure');
    lines.push('');
    lines.push('```');
    lines.push(getFolderStructureMarkdown());
    lines.push('```');
    lines.push('');
    lines.push('---');
    lines.push('');
    // Dependencies
    lines.push('## 3. Dependencies');
    lines.push('');
    lines.push(getDependenciesMarkdown());
    lines.push('');
    lines.push('---');
    lines.push('');
    // Git Activity
    lines.push('## 4. Recent Git Activity');
    lines.push('');
    lines.push(`**Current Branch:** \`${gitInfo.currentBranch}\``);
    lines.push('');
    lines.push('**Recent Commits:**');
    lines.push('');
    lines.push((0, gitAnalyzer_1.formatCommitsMarkdown)(gitInfo.recentCommits));
    lines.push('');
    lines.push('---');
    lines.push('');
    // Active Files
    lines.push('## 5. Active Files (Last 24 Hours)');
    lines.push('');
    lines.push(getActiveFilesMarkdown());
    lines.push('');
    lines.push('---');
    lines.push('');
    // Developer Notes
    lines.push('## 6. Developer Notes');
    lines.push('');
    lines.push('*(From NOTES.md)*');
    lines.push('');
    lines.push((0, notesManager_1.formatNotesForContext)());
    lines.push('');
    lines.push('---');
    lines.push('');
    // Project Intelligence
    lines.push('## 7. Inferred Project Intelligence');
    lines.push('');
    lines.push('*(Auto-detected from recent activity)*');
    lines.push('');
    lines.push((0, projectIntelligence_1.formatProjectIntelligenceMarkdown)(intelligence));
    lines.push('');
    lines.push('---');
    lines.push('');
    lines.push('_*This section is auto-generated based on file changes and git history*_');
    return lines.join('\n');
}
/**
 * Write CONTEXT.md to workspace root
 */
function updateContextFile() {
    const root = (0, utils_1.getWorkspaceRoot)();
    if (!root) {
        return false;
    }
    const fileName = (0, utils_1.getConfig)('contextFileName', 'CONTEXT.md');
    const filePath = path.join(root, fileName);
    const content = generateContext();
    try {
        fs.writeFileSync(filePath, content, 'utf-8');
        return true;
    }
    catch (error) {
        console.error('Error writing CONTEXT.md:', error);
        return false;
    }
}
//# sourceMappingURL=contextGenerator.js.map