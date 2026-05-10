# Project Context Tracker

A VS Code extension that automatically maintains a `CONTEXT.md` file at the root of your workspace. This provides AI assistants and developers with instant understanding of the project without any additional explanation.

## Features

- **Auto-generated CONTEXT.md**: Updates automatically when files change
- **Project Overview**: Detects project name, description, and tech stack
- **Folder Structure**: Clean tree view (excludes node_modules, .git, etc.)
- **Dependencies**: Lists production and dev dependencies
- **Git Activity**: Shows recent commits, current branch
- **Active Files**: Lists files modified in last 24 hours
- **Developer Notes**: Embeds your NOTES.md for manual context
- **Project Intelligence**: Auto-detects what you're working on based on patterns

## Installation

### Option 1: Download from Releases ⭐ (Recommended)

1. Go to the [Releases](https://github.com/Ritik0712-ai/project-context-tracker/releases) page
2. Download `project-context-tracker-0.0.1.vsix`
3. In VS Code:
   - Press `Cmd+Shift+P` (Mac) / `Ctrl+Shift+P` (Windows/Linux)
   - Type **"Install from VSIX"**
   - Select the downloaded `.vsix` file
4. Reload VS Code when prompted

### Option 2: Build from Source

```bash
# Clone the repository
git clone https://github.com/Ritik0712-ai/project-context-tracker.git
cd project-context-tracker

# Install dependencies
npm install

# Package the extension
npm install -g @vscode/vsce
vsce package

# Install the .vsix file
code --install-extension project-context-tracker-*.vsix
```

### Option 3: Install via Developer Mode (Local Development)

If you want to modify the extension:

```bash
git clone https://github.com/Ritik0712-ai/project-context-tracker.git
cd project-context-tracker
npm install

# Run in development mode (opens new VS Code window)
npm run watch
```

## Usage

### Automatic Behavior

The extension activates automatically when you open a workspace. It:

1. Creates a `CONTEXT.md` file at your workspace root
2. Creates a `NOTES.md` file if it doesn't exist (for your manual notes)
3. Watches for file changes and updates CONTEXT.md after 2 seconds of inactivity
4. Shows "Context: Live" in the status bar

### Manual Refresh

Press `Cmd+Shift+P` and search for **"Project Context: Refresh Now"** to force an immediate update.

## Configuration

Access via `Cmd+,` (Preferences: Open Settings):

| Setting | Default | Description |
|---------|---------|-------------|
| `projectContextTracker.debounceMs` | 2000 | Delay before regenerating (ms) |
| `projectContextTracker.maxFolderDepth` | 3 | Max depth for folder tree |
| `projectContextTracker.contextFileName` | CONTEXT.md | Generated file name |
| `projectContextTracker.notesFileName` | NOTES.md | Developer's notes file |

## Generated CONTEXT.md Structure

```markdown
# Project Context
> Last updated: Nov 5, 2024...

---

## 1. Project Overview
**Name:** my-project
**Tech Stack:** Next.js, TypeScript, Tailwind CSS

## 2. Folder Structure
```
📁 src
├── 📄 page.tsx
└── 📁 components
```

## 3. Dependencies
| Package | Version |
|---------|---------|
| `next` | `^14.0.0` |

## 4. Recent Git Activity
**Current Branch:** main
**Recent Commits:**
- `abc123` feat: add new feature (2 days ago)

## 5. Active Files (Last 24 Hours)
- `src/components/Button.tsx`
- `src/utils/helper.ts`

## 6. Developer Notes
*(From NOTES.md)*
Your manual notes here...

## 7. Inferred Project Intelligence
**Developer is currently working on:** UI/Frontend Development
```

## File Exclusions

The following are never included:
- `node_modules`, `.git`, `dist`, `build`, `.next`
- `*.lock` files, `.env` files
- `__pycache__`, `.cache`, `.DS_Store`

## Commands

| Command | Description |
|---------|-------------|
| `Project Context: Refresh Now` | Force regenerate CONTEXT.md |

## Requirements

- VS Code 1.85.0 or higher
- Git (for git activity features)

## Supported Project Types

- Node.js / npm projects (package.json)
- Python projects (requirements.txt)
- Go projects (go.mod)
- Java/Maven projects (pom.xml)
- Rust projects (Cargo.toml)
- Dart/Flutter projects (pubspec.yaml)

## License

MIT
