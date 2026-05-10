"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCurrentBranch = getCurrentBranch;
exports.getRecentCommits = getRecentCommits;
exports.getRecentlyModifiedFiles = getRecentlyModifiedFiles;
exports.getRecentFileChanges = getRecentFileChanges;
exports.getGitInfo = getGitInfo;
exports.formatCommitsMarkdown = formatCommitsMarkdown;
exports.extractFocusAreas = extractFocusAreas;
const utils_1 = require("./utils");
/**
 * Get current git branch
 */
function getCurrentBranch() {
    const root = (0, utils_1.getWorkspaceRoot)();
    if (!root) {
        return 'Not a git repository';
    }
    const output = (0, utils_1.execCommand)('git branch --show-current', root);
    return output || 'Not a git repository';
}
/**
 * Get recent git commits
 */
function getRecentCommits(count = 5) {
    const root = (0, utils_1.getWorkspaceRoot)();
    if (!root) {
        return [];
    }
    // Get commits with hash, message, and relative date
    const output = (0, utils_1.execCommand)(`git log --oneline -${count} --format="%h|%s|%ar|%ai"`, root);
    if (!output) {
        return [];
    }
    const commits = [];
    const lines = output.split('\n').filter(line => line.trim());
    for (const line of lines) {
        const parts = line.split('|');
        if (parts.length >= 4) {
            commits.push({
                hash: parts[0],
                message: parts[1],
                date: new Date(parts[3]),
                dateString: parts[2] // relative time like "2 days ago"
            });
        }
    }
    return commits;
}
/**
 * Get list of files modified in last N hours
 */
function getRecentlyModifiedFiles(hours = 24) {
    const root = (0, utils_1.getWorkspaceRoot)();
    if (!root) {
        return [];
    }
    // Get files changed in last N hours via git
    const sinceDate = new Date();
    sinceDate.setHours(sinceDate.getHours() - hours);
    const output = (0, utils_1.execCommand)(`git log --since="${sinceDate.toISOString()}" --name-only --pretty=format:""`, root);
    if (!output) {
        return [];
    }
    const files = new Set();
    const lines = output.split('\n').filter(line => line.trim());
    for (const line of lines) {
        if (line && !line.includes('/') || !line.includes('..')) {
            // Filter out directory entries
            files.add(line.trim());
        }
    }
    return Array.from(files).slice(0, 50); // Limit to 50 files
}
/**
 * Get list of new/modified files from recent commits
 */
function getRecentFileChanges(count = 10) {
    const root = (0, utils_1.getWorkspaceRoot)();
    if (!root) {
        return [];
    }
    const output = (0, utils_1.execCommand)(`git diff --name-status HEAD~${count}..HEAD`, root);
    if (!output) {
        return [];
    }
    const changes = [];
    const lines = output.split('\n').filter(line => line.trim());
    for (const line of lines) {
        const parts = line.split('\t');
        if (parts.length >= 2) {
            const statusMap = {
                'A': 'Added',
                'M': 'Modified',
                'D': 'Deleted',
                'R': 'Renamed',
                'C': 'Copied'
            };
            changes.push({
                file: parts[1],
                changeType: statusMap[parts[0]] || parts[0]
            });
        }
    }
    return changes;
}
/**
 * Get all git information at once
 */
function getGitInfo() {
    return {
        currentBranch: getCurrentBranch(),
        recentCommits: getRecentCommits(5),
        isGitRepository: getCurrentBranch() !== 'Not a git repository'
    };
}
/**
 * Format git commits as markdown
 */
function formatCommitsMarkdown(commits) {
    if (commits.length === 0) {
        return '_No recent commits_';
    }
    return commits.map(commit => {
        return `- \`${commit.hash}\` ${commit.message} (${commit.dateString})`;
    }).join('\n');
}
/**
 * Extract keywords from recent commit messages to identify focus areas
 */
function extractFocusAreas(commits) {
    const focusKeywords = {
        'Authentication': ['auth', 'login', 'password', 'oauth', 'token', 'session', 'signup'],
        'API Development': ['api', 'route', 'endpoint', 'rest', 'graphql', 'fetch'],
        'Database': ['db', 'database', 'migration', 'schema', 'sql', 'model'],
        'UI/Frontend': ['ui', 'component', 'button', 'modal', 'form', 'style', 'css', 'layout'],
        'Bug Fixes': ['fix', 'bug', 'error', 'crash', 'issue', 'patch'],
        'Testing': ['test', 'spec', 'unit', 'e2e', 'coverage'],
        'Documentation': ['doc', 'readme', 'comment', 'docs'],
        'Performance': ['perf', 'optimize', 'fast', 'lazy', 'cache'],
        'DevOps': ['deploy', 'docker', 'ci', 'cd', 'pipeline', 'build']
    };
    const areas = new Set();
    for (const commit of commits) {
        const message = commit.message.toLowerCase();
        for (const [area, keywords] of Object.entries(focusKeywords)) {
            for (const keyword of keywords) {
                if (message.includes(keyword)) {
                    areas.add(area);
                    break;
                }
            }
        }
    }
    return Array.from(areas);
}
//# sourceMappingURL=gitAnalyzer.js.map