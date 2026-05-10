import * as path from 'path';
import * as fs from 'fs';
import { getWorkspaceRoot, readFileContent, readJsonFile } from './utils';
import { 
  getRecentCommits, 
  extractFocusAreas, 
  getRecentFileChanges,
  GitCommit 
} from './gitAnalyzer';

export interface ProjectIntelligence {
  currentFocus: string;
  recentFocusAreas: string[];
  activeFeatures: string[];
  newModules: string[];
  recentAdditions: string[];
}

/**
 * Analyze recent file modifications to infer current focus
 */
function analyzeRecentFiles(): string[] {
  const root = getWorkspaceRoot();
  if (!root) { return []; }
  
  try {
    const files: { file: string; mtime: number }[] = [];
    
    function scanDirectory(dir: string, depth: number = 0) {
      if (depth > 3) { return; }
      
      try {
        const entries = fs.readdirSync(dir);
        
        for (const entry of entries) {
          if (entry.startsWith('.') || entry === 'node_modules') { continue; }
          
          const fullPath = path.join(dir, entry);
          
          try {
            const stats = fs.statSync(fullPath);
            
            if (stats.isFile()) {
              files.push({ file: fullPath, mtime: stats.mtime.getTime() });
            } else if (stats.isDirectory()) {
              scanDirectory(fullPath, depth + 1);
            }
          } catch {
            // Skip inaccessible files
          }
        }
      } catch {
        // Skip inaccessible directories
      }
    }
    
    scanDirectory(root);
    
    // Sort by modification time (newest first)
    files.sort((a, b) => b.mtime - a.mtime);
    
    // Get top 10 most recently modified files
    const recentFiles = files.slice(0, 10).map(f => f.file);
    
    // Analyze file paths to infer focus
    const focusPatterns: { pattern: RegExp; focus: string }[] = [
      { pattern: /components?\//i, focus: 'UI/Frontend Development' },
      { pattern: /pages?|views?/i, focus: 'Page/View Development' },
      { pattern: /api|routes?|endpoints?/i, focus: 'API Development' },
      { pattern: /models?|schemas?|database/i, focus: 'Database/Backend' },
      { pattern: /tests?|specs?/i, focus: 'Testing' },
      { pattern: /contexts?|stores?|redux|zustand/i, focus: 'State Management' },
      { pattern: /utils?|helpers?|lib/i, focus: 'Utility Development' },
      { pattern: /middleware/i, focus: 'Middleware/Server Logic' },
      { pattern: /auth|login|signup/i, focus: 'Authentication' },
      { pattern: /config/i, focus: 'Configuration' }
    ];
    
    const inferredFocus = new Set<string>();
    
    for (const file of recentFiles) {
      for (const { pattern, focus } of focusPatterns) {
        if (pattern.test(file)) {
          inferredFocus.add(focus);
        }
      }
    }
    
    return Array.from(inferredFocus);
  } catch (error) {
    console.error('Error analyzing recent files:', error);
    return [];
  }
}

/**
 * Detect new modules/features by looking at recently added directories
 */
function detectNewModules(): string[] {
  const root = getWorkspaceRoot();
  if (!root) { return []; }
  
  const modules: string[] = [];
  
  try {
    function scanForModules(dir: string, depth: number = 0) {
      if (depth > 2) { return; }
      
      try {
        const entries = fs.readdirSync(dir);
        
        for (const entry of entries) {
          if (entry.startsWith('.') || entry === 'node_modules') { continue; }
          
          const fullPath = path.join(dir, entry);
          
          try {
            const stats = fs.statSync(fullPath);
            
            if (stats.isDirectory()) {
              // Check if it's a meaningful module (has multiple files)
              try {
                const subFiles = fs.readdirSync(fullPath);
                if (subFiles.length > 1) {
                  // Check if it was created recently (within last 7 days)
                  const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
                  if (stats.ctime.getTime() > sevenDaysAgo) {
                    modules.push(entry);
                  }
                }
              } catch {
                // Skip
              }
              
              scanForModules(fullPath, depth + 1);
            }
          } catch {
            // Skip
          }
        }
      } catch {
        // Skip
      }
    }
    
    scanForModules(root);
  } catch (error) {
    console.error('Error detecting new modules:', error);
  }
  
  return modules.slice(0, 5);
}

/**
 * Detect recently added dependencies (inferred new features)
 */
function detectRecentAdditions(): string[] {
  const root = getWorkspaceRoot();
  if (!root) { return []; }
  
  // Check package.json for dependencies
  const packagePath = path.join(root, 'package.json');
  const packageData = readJsonFile<{ dependencies?: Record<string, string>; 
                                      devDependencies?: Record<string, string> }>(packagePath);
  
  if (!packageData) { return []; }
  
  const allDeps = { ...packageData.dependencies, ...packageData.devDependencies };
  
  // Categorize dependencies to infer features
  const featurePatterns: { pattern: RegExp; feature: string }[] = [
    { pattern: /^(next|react|vue|angular|svelte)/i, feature: 'Frontend Framework' },
    { pattern: /^(express|fastify|hapi|koa|@nestjs)/i, feature: 'Backend Framework' },
    { pattern: /^(prisma|typeorm|sequelize|mongoose)/i, feature: 'ORM/Database' },
    { pattern: /^(tailwind|bootstrap|material-ui|chakra)/i, feature: 'CSS Framework' },
    { pattern: /^(redux|zustand|jotai|recoil)/i, feature: 'State Management' },
    { pattern: /^(axios|fetch|graphql|urql)/i, feature: 'API/HTTP Client' },
    { pattern: /^(jest|vitest|mocha|cypress)/i, feature: 'Testing' },
    { pattern: /^(passport|auth0|firebase|supabase)/i, feature: 'Authentication' },
    { pattern: /^(stripe|paypal|braintree)/i, feature: 'Payments' },
    { pattern: /^(socket\.io|@pusher)/i, feature: 'Real-time/WebSockets' }
  ];
  
  const features = new Set<string>();
  
  for (const [dep, version] of Object.entries(allDeps)) {
    for (const { pattern, feature } of featurePatterns) {
      if (pattern.test(dep)) {
        features.add(feature);
      }
    }
  }
  
  return Array.from(features).slice(0, 5);
}

/**
 * Get primary focus based on commit analysis
 */
function getPrimaryFocusFromCommits(commits: GitCommit[]): string {
  const recentCommits = commits.slice(0, 5);
  const areas = extractFocusAreas(recentCommits);
  
  if (areas.length === 0) {
    return 'General Development';
  }
  
  // Return the first/top area as current focus
  return areas[0];
}

/**
 * Main function to gather all project intelligence
 */
export function gatherProjectIntelligence(): ProjectIntelligence {
  const commits = getRecentCommits(10);
  const recentFileChanges = getRecentFileChanges(10);
  
  // Get current focus from recent commits
  const currentFocus = getPrimaryFocusFromCommits(commits);
  
  // Get focus areas from commits
  const recentFocusAreas = extractFocusAreas(commits);
  
  // Analyze recently modified files
  const activeFeatures = analyzeRecentFiles();
  
  // Detect new modules
  const newModules = detectNewModules();
  
  // Detect recent additions (dependencies)
  const recentAdditions = detectRecentAdditions();
  
  return {
    currentFocus,
    recentFocusAreas,
    activeFeatures,
    newModules,
    recentAdditions
  };
}

/**
 * Format project intelligence as markdown
 */
export function formatProjectIntelligenceMarkdown(intelligence: ProjectIntelligence): string {
  const lines: string[] = [];
  
  lines.push('### Current Focus');
  lines.push('');
  lines.push(`**Developer is currently working on:** ${intelligence.currentFocus}`);
  lines.push('');
  
  if (intelligence.recentFocusAreas.length > 0) {
    lines.push('### Recent Focus Areas (Last 7 Days)');
    lines.push('');
    for (const area of intelligence.recentFocusAreas) {
      lines.push(`- ${area}`);
    }
    lines.push('');
  }
  
  if (intelligence.activeFeatures.length > 0) {
    lines.push('### Active Development Areas');
    lines.push('');
    lines.push('Based on recent file modifications:');
    for (const feature of intelligence.activeFeatures.slice(0, 5)) {
      lines.push(`- ${feature}`);
    }
    lines.push('');
  }
  
  if (intelligence.newModules.length > 0) {
    lines.push('### New Modules/Features Detected');
    lines.push('');
    for (const module of intelligence.newModules) {
      lines.push(`- 📁 \`${module}\` - Created recently`);
    }
    lines.push('');
  }
  
  if (intelligence.recentAdditions.length > 0) {
    lines.push('### Technologies in Use');
    lines.push('');
    lines.push('Based on dependencies:');
    for (const tech of intelligence.recentAdditions) {
      lines.push(`- ${tech}`);
    }
    lines.push('');
  }
  
  return lines.join('\n');
}
