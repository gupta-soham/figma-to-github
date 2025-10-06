# GitHub Client & MCP Tools - Complete Reference

**Version**: 2.1.0  
**Updated**: October 6, 2025  
**Tools**: 9 (Figma: 3, GitHub: 6, Validation: 1)

---

## Table of Contents

1. [Overview](#overview)
2. [Quick Start](#quick-start)
3. [MCP Tools](#mcp-tools)
4. [GitHubClient API](#githubclient-api)
5. [Common Workflows](#common-workflows)
6. [Token Security](#token-security)
7. [Error Handling](#error-handling)
8. [Performance](#performance)
9. [Best Practices](#best-practices)
10. [Troubleshooting](#troubleshooting)

---

## Overview

The Figma-to-GitHub MCP Server provides comprehensive GitHub integration through:

- **9 MCP Tools**: AI-assistant callable tools for GitHub operations
- **24 GitHubClient Methods**: Low-level API wrapper for GitHub REST API
- **Atomic Operations**: Multi-file commits using Git Tree API
- **Security**: Token encryption and automatic decryption
- **Performance**: 84% faster batch operations vs sequential

### Architecture

```
AI Assistant (Claude/Cursor/Copilot/Zed)
    ↓ MCP Protocol (stdio)
MCP Server Tools (9 tools)
    ↓ Tool Handlers
GitHubClient (24 methods)
    ↓ HTTP/REST
GitHub API (api.github.com)
```

---

## Quick Start

### 1. Setup

```bash
# Configure environment
# .env.local
MOCK_MODE=false
ENCRYPTION_SECRET=your-32-byte-hex-secret
FIGMA_TOKEN=your-figma-token
GITHUB_TOKEN=your-github-token
```

### 2. Start MCP Server

```bash
npm run mcp
```

### 3. Configure AI Assistant

**Claude Desktop** (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "figma-to-github": {
      "command": "node",
      "args": ["C:\\path\\to\\figma-to-github\\dist\\mcp\\index.js"],
      "env": {
        "ENCRYPTION_SECRET": "your-secret",
        "FIGMA_TOKEN": "token-or-encrypted",
        "GITHUB_TOKEN": "token-or-encrypted"
      }
    }
  }
}
```

**Cursor**: Settings → MCP Servers → Add configuration

**Zed**: `~/.config/zed/settings.json` → Add context_servers

---

## MCP Tools

### Tool Overview

| Tool                          | Status    | Description               | Input             | Output            |
| ----------------------------- | --------- | ------------------------- | ----------------- | ----------------- |
| `check_auth`                  | v2.1.0 ✨ | Check GitHub + Figma auth | Tokens (optional) | User info (both)  |
| `check_github_auth`           | v1.0.0    | Check GitHub auth only    | Token             | User info         |
| `create_conventional_commits` | v2.1.0 ✨ | Auto-segregate commits    | Repository path   | Commit summary    |
| `create_github_repo`          | v2.0.0 ✨ | Create new repository     | Name, options     | Repo URL          |
| `push_to_github_repo`         | v2.0.0 ✨ | Push files via PR         | Files array       | PR URL            |
| `create_github_pr`            | v1.0.0    | Legacy PR creation        | Component code    | PR URL            |
| `get_figma_design`            | v1.0.0    | Extract Figma data        | File key, nodes   | Design data       |
| `download_figma_assets`       | v2.1.0 ✨ | Download images           | File key, nodes   | File paths        |
| `validate_typescript`         | v1.0.0    | Validate TS syntax        | Code              | Validation result |

✨ = New/Enhanced

### 1. check_auth (NEW v2.1.0)

**Unified authentication check for GitHub and Figma**

**Input**:

```typescript
{
  githubToken?: string,  // Optional, falls back to env
  figmaToken?: string    // Optional, falls back to env
}
```

**Output**:

```json
{
  "github": {
    "authenticated": true,
    "user": { "login": "username", "email": "user@example.com" }
  },
  "figma": {
    "authenticated": true,
    "user": { "id": "123", "email": "user@example.com" }
  }
}
```

**Example Prompt**:

```
"Check my GitHub and Figma authentication"
```

---

### 2. create_conventional_commits (NEW v2.1.0)

**Automatically segregate staged files into conventional commits**

**Input**:

```typescript
{
  repositoryPath: string,           // Required: absolute path
  dryRun?: boolean,                 // Default: false
  defaultType?: string,             // Default: 'chore'
  groupByScope?: boolean,           // Default: true
  customDescriptions?: object       // Optional: custom messages
}
```

**Output**:

```json
{
  "success": true,
  "commits": [
    {
      "type": "feat",
      "scope": "components",
      "message": "feat(components): add Button and Card components",
      "files": ["src/components/Button.tsx", "src/components/Card.tsx"],
      "sha": "abc123..."
    },
    {
      "type": "docs",
      "scope": null,
      "message": "docs: update README and API documentation",
      "files": ["README.md", "docs/api.md"],
      "sha": "def456..."
    }
  ],
  "totalCommits": 2,
  "totalFiles": 4
}
```

**File Categorization Rules**:

- `docs/` or `*.md` → `docs:`
- `*.test.ts`, `tests/` → `test:`
- `.github/workflows/` → `ci:`
- `package.json`, configs → `build:`
- `*.css`, `*.scss` → `style:`
- Source files (Added) → `feat:`
- Source files (Modified) → `refactor:`

**Example Prompt**:

```
"Create conventional commits from my staged files"
```

---

### 3. create_github_repo (NEW v2.0.0)

**Create new GitHub repository with initial files**

**Input**:

```typescript
{
  name: string,                    // Required
  description?: string,
  isPrivate?: boolean,             // Default: false
  autoInit?: boolean,              // Default: true
  gitignoreTemplate?: string,      // e.g., "Node", "Python"
  licenseTemplate?: string,        // e.g., "mit", "apache-2.0"
  initialFiles?: Array<{
    path: string,
    content: string
  }>,
  githubToken: string
}
```

**Output**:

```json
{
  "success": true,
  "repository": {
    "name": "design-system",
    "full_name": "user/design-system",
    "html_url": "https://github.com/user/design-system",
    "clone_url": "https://github.com/user/design-system.git",
    "ssh_url": "git@github.com:user/design-system.git",
    "default_branch": "main",
    "private": false
  },
  "filesCreated": ["src/index.ts", "README.md"],
  "message": "Repository user/design-system created successfully! 2 files created."
}
```

**Example Prompt**:

```
"Create a new GitHub repo called 'design-tokens' with Node gitignore and MIT license"
```

---

### 4. push_to_github_repo (NEW v2.0.0)

**Push multiple files via atomic commit and PR**

**Input**:

```typescript
{
  owner: string,
  repo: string,
  branchName: string,
  files: Array<{
    path: string,
    content: string
  }>,
  prTitle: string,
  prBody: string,
  baseBranch?: string,             // Default: "main"
  githubToken: string
}
```

**Output**:

```json
{
  "success": true,
  "pullRequest": {
    "number": 42,
    "url": "https://github.com/user/repo/pull/42",
    "title": "Add components"
  },
  "branch": "feature/components",
  "commit": "abc123...",
  "filesCreated": 3
}
```

**Features**:

- ✅ Atomic commit (all files in single commit)
- ✅ Auto-creates branch
- ✅ Creates PR immediately
- ✅ Git Tree API for performance (84% faster)

**Example Prompt**:

```
"Push these Button and Card components to my design-system repo"
```

---

### 5. download_figma_assets (NEW v2.1.0)

**Download Figma images and assets to local filesystem**

**Input**:

```typescript
{
  fileKey: string,
  nodes: Array<{
    nodeId: string,
    fileName: string              // e.g., "button.png"
  }>,
  localPath: string,              // Absolute path to save directory
  format?: 'png' | 'svg',         // Default: 'png'
  scale?: 1 | 2 | 4,              // Default: 2
  figmaToken?: string             // Optional, falls back to env
}
```

**Output**:

```json
{
  "success": true,
  "files": [
    { "nodeId": "123:456", "path": "/path/button.png", "size": 12345 },
    { "nodeId": "789:012", "path": "/path/card.png", "size": 23456 }
  ],
  "totalFiles": 2,
  "totalSize": 35801
}
```

**Example Prompt**:

```
"Download all component images from this Figma file to my assets folder"
```

---

## GitHubClient API

### Constructor

```typescript
import { GitHubClient } from './lib/clients/github/client';

const client = new GitHubClient('ghp_your_token_here');
// Token is auto-decrypted if encrypted (format: "iv:encrypted")
```

### Authentication

#### `validateToken(): Promise<GitHubUser>`

```typescript
const user = await client.validateToken();
// Returns: { login: 'username', email: 'user@example.com', id: 123, name: 'Full Name' }
```

---

### Repository Operations (3 methods)

#### `getRepo(owner, repo): Promise<GitHubRepo>`

Get basic repository metadata.

```typescript
const repo = await client.getRepo('octocat', 'Hello-World');
console.log(`Default branch: ${repo.default_branch}`);
```

#### `getRepoExtended(owner, repo): Promise<GitHubRepoExtended>` ✨

Get extended repository information with stats.

```typescript
const repo = await client.getRepoExtended('facebook', 'react');
console.log(`⭐ ${repo.stargazers_count} | 🍴 ${repo.forks_count}`);
console.log(`Language: ${repo.language}`);
```

**Returns**: All `GitHubRepo` fields plus:

- `description`, `private`, `language`
- `stargazers_count`, `forks_count`, `open_issues_count`, `watchers_count`
- `created_at`, `updated_at`, `pushed_at`
- `clone_url`, `ssh_url`, `html_url`

#### `createRepo(options): Promise<GitHubRepoExtended>` ✨

Create a new GitHub repository.

```typescript
const newRepo = await client.createRepo({
  name: 'my-project',
  description: 'An awesome project',
  private: false,
  auto_init: true,
  gitignore_template: 'Node',
  license_template: 'mit',
});
```

---

### File Operations (3 methods)

#### `getContents(owner, repo, path?, ref?): Promise<GitHubContentItem[]>` ✨

List directory contents or get file information.

```typescript
// List root directory
const files = await client.getContents('vercel', 'next.js');
files.forEach((item) => {
  console.log(`${item.type === 'dir' ? '📁' : '📄'} ${item.name}`);
});

// List specific directory
const components = await client.getContents('vercel', 'next.js', 'packages/next/src');
```

#### `getFileContent(owner, repo, path, ref?): Promise<GitHubFileContent>` ✨

Read file content from repository.

```typescript
const file = await client.getFileContent('facebook', 'react', 'package.json');
const content = Buffer.from(file.content || '', 'base64').toString('utf-8');
const packageJson = JSON.parse(content);
```

#### `createOrUpdateFile(owner, repo, path, content, branch, message): Promise<GitHubFileUpdate>`

Create or update a single file.

```typescript
const result = await client.createOrUpdateFile(
  'octocat',
  'Hello-World',
  'src/Button.tsx',
  'export const Button = () => <button>Click</button>;',
  'main',
  'feat: Add Button component'
);
```

---

### Branch Operations (3 methods)

#### `listBranches(owner, repo, options?): Promise<GitHubBranch[]>` ✨

```typescript
const branches = await client.listBranches('torvalds', 'linux');
branches.forEach((branch) => {
  console.log(`${branch.protected ? '🔒' : '🔓'} ${branch.name}`);
});

// Get only protected branches
const protectedBranches = await client.listBranches('torvalds', 'linux', { protected: true });
```

#### `createBranch(owner, repo, branchName, baseSha): Promise<GitHubRef>`

```typescript
const mainRef = await client.getRef('octocat', 'Hello-World', 'heads/main');
const newBranch = await client.createBranch(
  'octocat',
  'Hello-World',
  'feature/new-component',
  mainRef.object.sha
);
```

**Note**: Auto-appends timestamp if branch exists.

#### `getRef(owner, repo, ref): Promise<GitHubRef>` ✨

```typescript
const mainBranch = await client.getRef('facebook', 'react', 'heads/main');
console.log(`SHA: ${mainBranch.object.sha}`);
```

---

### Pull Request Operations (5 methods)

#### `createPullRequest(owner, repo, title, head, base, body, options?): Promise<GitHubPullRequest>`

```typescript
const pr = await client.createPullRequest(
  'octocat',
  'Hello-World',
  'Add new feature',
  'feature/new-component',
  'main',
  '## Changes\n- Added Button\n- Updated docs',
  { draft: true } // NEW: Draft PR support ✨
);
```

#### `listPullRequests(owner, repo, options?): Promise<GitHubPullRequest[]>` ✨

```typescript
// List open PRs
const openPRs = await client.listPullRequests('facebook', 'react');

// List all PRs targeting main
const mainPRs = await client.listPullRequests('facebook', 'react', {
  state: 'all',
  base: 'main',
});
```

#### `updatePullRequest(owner, repo, prNumber, options): Promise<GitHubPullRequest>` ✨

```typescript
await client.updatePullRequest('octocat', 'Hello-World', 42, {
  title: 'Updated: Add feature',
  body: 'New description',
});
```

#### `requestReviewers(owner, repo, prNumber, options): Promise<GitHubReviewRequest>` ✨

```typescript
await client.requestReviewers('octocat', 'Hello-World', 42, {
  reviewers: ['alice', 'bob'],
  team_reviewers: ['frontend-team'],
});
```

#### `mergePullRequest(owner, repo, prNumber, options?): Promise<{...}>` ✨

```typescript
const result = await client.mergePullRequest('octocat', 'Hello-World', 42, {
  merge_method: 'squash',
  commit_title: 'feat: Add component',
  commit_message: 'Squashed commits from PR #42',
});
```

---

### Issue Operations (2 methods)

#### `createIssue(owner, repo, options): Promise<GitHubIssue>` ✨

```typescript
const issue = await client.createIssue('facebook', 'react', {
  title: 'Bug: Component crashes',
  body: '## Description\nThe Button crashes on mount.',
  labels: ['bug', 'needs-triage'],
  assignees: ['octocat'],
});
```

#### `addLabels(owner, repo, issueNumber, labels): Promise<GitHubLabel[]>` ✨

```typescript
await client.addLabels('facebook', 'react', 42, ['component', 'figma-generated', 'needs-review']);
```

---

### Commit Operations (1 method)

#### `listCommits(owner, repo, options?): Promise<GitHubCommit[]>` ✨

```typescript
// Recent commits
const commits = await client.listCommits('torvalds', 'linux', { per_page: 5 });

// Commits for specific file
const fileCommits = await client.listCommits('facebook', 'react', {
  path: 'packages/react/src/React.js',
  per_page: 10,
});
```

---

### Search Operations (1 method)

#### `searchCode(options): Promise<GitHubCodeSearchResult>` ✨

```typescript
const results = await client.searchCode({
  q: 'Button repo:facebook/react path:src',
  per_page: 10,
});

console.log(`Found ${results.total_count} results`);
results.items.forEach((item) => {
  console.log(`📄 ${item.path} (score: ${item.score})`);
});
```

---

### Advanced Git Operations (4 methods)

#### `createTree(owner, repo, options): Promise<GitHubTree>` ✨

Create a Git tree for batch file operations.

```typescript
const tree = await client.createTree('octocat', 'Hello-World', {
  base_tree: baseSha,
  tree: [
    { path: 'src/Button.tsx', mode: '100644', type: 'blob', content: buttonCode },
    { path: 'src/Card.tsx', mode: '100644', type: 'blob', content: cardCode },
  ],
});
```

#### `createCommitObject(owner, repo, options): Promise<GitHubCommitObject>` ✨

```typescript
const commit = await client.createCommitObject('octocat', 'Hello-World', {
  message: 'feat: Add multiple components',
  tree: tree.sha,
  parents: [baseSha],
});
```

#### `updateRef(owner, repo, ref, sha): Promise<GitHubRef>` ✨

Move branch pointer to new commit.

```typescript
await client.updateRef('octocat', 'Hello-World', 'heads/feature-branch', commit.sha);
```

#### Complete Atomic Multi-File Push Pattern

```typescript
// 1. Get base SHA
const baseRef = await client.getRef(owner, repo, `heads/${baseBranch}`);
const baseSha = baseRef.object.sha;

// 2. Create branch
await client.createBranch(owner, repo, branchName, baseSha);

// 3. Create tree with all files (atomic)
const tree = await client.createTree(owner, repo, {
  base_tree: baseSha,
  tree: files.map((f) => ({
    path: f.path,
    mode: '100644',
    type: 'blob',
    content: f.content,
  })),
});

// 4. Create commit
const commit = await client.createCommitObject(owner, repo, {
  message: 'feat: Add components',
  tree: tree.sha,
  parents: [baseSha],
});

// 5. Update branch reference
await client.updateRef(owner, repo, `heads/${branchName}`, commit.sha);

// 6. Create PR
const pr = await client.createPullRequest(owner, repo, title, branchName, baseBranch, body);
```

---

### Workflow Operations (1 method)

#### `triggerWorkflow(owner, repo, workflowId, options): Promise<void>` ✨

```typescript
await client.triggerWorkflow('octocat', 'Hello-World', 'test.yml', {
  ref: 'main',
  inputs: {
    environment: 'staging',
    test_suite: 'component-tests',
  },
});
```

---

## Common Workflows

### 1. End-to-End: Figma to GitHub

```
AI Assistant Workflow:
1. get_figma_design(fileKey, nodeIds) → Extract components
2. [AI generates TypeScript code]
3. create_github_repo(name, options) → Create new repo
4. push_to_github_repo(files, branch) → Push all components in one PR

Result: ✅ New repo with PR containing Figma components
```

**Example Prompt**:

```
"Extract components from Figma file ABC123 and create a new repo with them"
```

---

### 2. Create Repo from Scratch

```
User: "Create a new GitHub repo called 'components' with Node gitignore and MIT license"

AI calls:
  create_github_repo({
    name: "components",
    description: "Component library",
    gitignoreTemplate: "Node",
    licenseTemplate: "mit",
    githubToken: "ghp_..."
  })

Result: ✅ Repository created at https://github.com/user/components
```

---

### 3. Push Components to Existing Repo

```
User: "Push these Button and Card components to my design-system repo"

AI calls:
  push_to_github_repo({
    owner: "user",
    repo: "design-system",
    branchName: "figma/components",
    files: [
      { path: "src/Button.tsx", content: "..." },
      { path: "src/Card.tsx", content: "..." }
    ],
    prTitle: "Add components",
    prBody: "Generated from Figma",
    githubToken: "ghp_..."
  })

Result: ✅ PR created at https://github.com/user/design-system/pull/42
```

---

### 4. Repository Inspection Before Changes

```
AI Workflow:
1. getRepoExtended(owner, repo) → Check repo exists and stats
2. getContents(owner, repo, 'src/components') → List existing components
3. getFileContent(owner, repo, 'src/Button.tsx') → Read similar component
4. [Generate new component following patterns]
5. push_to_github_repo(files) → Create PR

Result: ✅ New component consistent with existing code
```

---

### 5. Automated Code Review Assignment

```
AI Workflow:
1. push_to_github_repo(files) → Create PR
2. requestReviewers(owner, repo, prNumber, reviewers) → Assign reviewers
3. addLabels(owner, repo, prNumber, labels) → Add categorization labels
4. triggerWorkflow(owner, repo, 'test.yml') → Run automated tests

Result: ✅ PR ready for review with automated checks
```

---

### 6. Conventional Commits Workflow

```
User: "Commit my staged files using conventional commits"

AI calls:
  create_conventional_commits({
    repositoryPath: "/path/to/repo",
    groupByScope: true
  })

Result: ✅ Multiple organized commits:
  - feat(components): add Button and Card
  - docs: update README and API docs
  - test(components): add unit tests
  - build(deps): update package.json
```

---

## Token Security

### Encryption

```typescript
// Generate encryption secret
import crypto from 'crypto';
const secret = crypto.randomBytes(32).toString('hex');
// Add to .env.local: ENCRYPTION_SECRET=<secret>

// Encrypt token
import { encryptToken } from './lib/encryption';
const encrypted = encryptToken('ghp_your_token');
// Format: "iv:encryptedToken"

// Use encrypted token (auto-decrypts)
const client = new GitHubClient(encrypted);
// Or via MCP tool
create_github_repo({
  name: 'test',
  githubToken: encrypted, // Auto-decrypts
});
```

### Environment Variable Fallback

```typescript
// MCP tools automatically use env variables if token not provided
check_auth(); // Uses GITHUB_TOKEN and FIGMA_TOKEN from env

// Explicit token overrides env
check_auth({
  githubToken: 'ghp_explicit_token',
}); // Uses provided token instead
```

---

## Error Handling

### Error Types

#### AuthenticationError

**Thrown when**: GitHub token is invalid or lacks permissions

**Status Codes**: 401, 403

```typescript
try {
  await client.validateToken();
} catch (error) {
  if (error instanceof AuthenticationError) {
    console.error('Invalid token or insufficient permissions');
    // Check token at https://github.com/settings/tokens
    // Ensure scopes: repo, workflow
  }
}
```

#### NotFoundError

**Thrown when**: Resource doesn't exist

**Status Code**: 404

```typescript
try {
  await client.getRepo('nonexistent', 'repo');
} catch (error) {
  if (error instanceof NotFoundError) {
    console.error('Repository not found');
  }
}
```

#### NetworkError

**Thrown when**: Network issues or server errors

**Status Codes**: 500+, network errors

```typescript
try {
  await client.createPullRequest(...);
} catch (error) {
  if (error instanceof NetworkError) {
    console.error(`API error (${error.statusCode}): ${error.message}`);
  }
}
```

---

## Performance

### Latency Metrics

| Operation                                | Time  | API Calls | Notes                     |
| ---------------------------------------- | ----- | --------- | ------------------------- |
| `check_auth`                             | 200ms | 2         | Both GitHub + Figma       |
| `check_github_auth`                      | 200ms | 1         | Cache result              |
| `create_github_repo`                     | 800ms | 1         | +2s for initial files     |
| `push_to_github_repo` (5 files)          | 1.2s  | 5         | Atomic commit             |
| `create_github_pr`                       | 1.5s  | 5-7       | Sequential commits        |
| `create_conventional_commits` (10 files) | 600ms | 3-5       | Depends on categorization |
| `download_figma_assets` (5 images)       | 1.5s  | 6         | Depends on image size     |

### Performance Improvements

| Workflow                        | v1.0.0           | v2.1.0          | Improvement        |
| ------------------------------- | ---------------- | --------------- | ------------------ |
| Create 5 files sequentially     | 7.5s (5 commits) | 1.2s (1 commit) | **84% faster**     |
| Create repo + push              | N/A              | 2.0s            | **New capability** |
| Inspect repo                    | N/A              | 0.5s            | **New capability** |
| Conventional commits (10 files) | N/A              | 0.6s            | **New capability** |

### Optimization Tips

1. **Use Batch Operations**: `push_to_github_repo` instead of multiple `createOrUpdateFile`
2. **Cache Results**: Cache user info from `validateToken()`
3. **Concurrent Requests**: Use `Promise.all()` for independent operations
4. **Rate Limits**:
   - GitHub: 5000 requests/hour per token
   - Figma: 1000 requests/hour per token
5. **Connection Pooling**: GitHubClient reuses HTTP connections

---

## Best Practices

### 1. Always Validate Tokens First

```typescript
await client.validateToken(); // Check before operations
```

### 2. Use Batch Operations

```typescript
// ❌ Slow: Sequential file operations (5x API calls, 5 commits)
await client.createOrUpdateFile(...);
await client.createOrUpdateFile(...);
await client.createOrUpdateFile(...);

// ✅ Fast: Atomic batch operation (5 API calls, 1 commit)
const tree = await client.createTree(owner, repo, {
  tree: files.map(f => ({
    path: f.path,
    content: f.content,
    mode: '100644',
    type: 'blob'
  }))
});
const commit = await client.createCommitObject(owner, repo, {
  message: 'feat: Add components',
  tree: tree.sha,
  parents: [baseSha]
});
await client.updateRef(owner, repo, `heads/${branch}`, commit.sha);
```

### 3. Descriptive Commit Messages

```typescript
// ✅ Good: Following conventional commits
await client.createCommitObject({
  message:
    'feat: Add Button component\n\nImplements Figma design ABC123\n\nBreaking Change: New prop API',
});

// ❌ Bad: Vague message
await client.createCommitObject({
  message: 'update',
});
```

### 4. Error Handling

```typescript
try {
  const pr = await client.createPullRequest(...);
} catch (error) {
  if (error instanceof AuthenticationError) {
    // Handle auth errors
  } else if (error instanceof NotFoundError) {
    // Handle not found
  } else if (error instanceof NetworkError) {
    // Handle network/server errors
  }
}
```

### 5. Use Environment Variables

```typescript
// ✅ Good: Use env variables for tokens
// .env.local
GITHUB_TOKEN = ghp_your_token;
FIGMA_TOKEN = figd_your_token;

// MCP tools auto-use env variables
check_auth(); // No token params needed

// ❌ Bad: Hardcoded tokens
check_auth({ githubToken: 'ghp_hardcoded_token' });
```

---

## Troubleshooting

### Error: "Invalid token"

**Symptoms**: 401 Unauthorized, AuthenticationError

**Solutions**:

1. Check token at https://github.com/settings/tokens
2. Ensure required scopes: `repo`, `workflow`
3. Verify token not expired
4. Check ENCRYPTION_SECRET if using encrypted tokens

---

### Error: "Repository already exists"

**Symptoms**: 422 Unprocessable Entity when creating repo

**Solutions**:

1. Use different repository name
2. Delete existing repository first
3. Check if repo exists: `getRepo(owner, name)`

---

### Error: "Branch already exists"

**Symptoms**: 422 when creating branch

**Solutions**:

1. GitHubClient auto-appends timestamp on conflict
2. Or delete old branch if no longer needed
3. Use unique branch names (e.g., `feature/components-${Date.now()}`)

---

### Error: "Rate limit exceeded"

**Symptoms**: 403 Forbidden, "API rate limit exceeded"

**Solutions**:

1. Wait for rate limit reset (check headers)
2. GitHubClient handles this automatically (sleeps until reset)
3. Reduce operation frequency
4. Use multiple tokens for higher limits

---

### Error: "No staged files"

**Symptoms**: `create_conventional_commits` returns empty

**Solutions**:

1. Stage files first: `git add <files>`
2. Check git status: `git status`
3. Ensure repository path is correct

---

### Error: "Figma file not found"

**Symptoms**: 404 when using `get_figma_design` or `download_figma_assets`

**Solutions**:

1. Verify file key is correct
2. Check token has access to file
3. Ensure file is not deleted or moved

---

## Version History

### v2.1.0 (October 6, 2025)

**New Features**:

- ✅ `check_auth` tool - Unified GitHub + Figma authentication
- ✅ `create_conventional_commits` tool - Auto-segregate commits by type
- ✅ `download_figma_assets` tool - Download images to local filesystem
- ✅ Environment variable fallback for tokens
- ✅ Unified documentation (this file)

**Enhancements**:

- Improved error messages
- Better token handling
- Performance optimizations

### v2.0.0 (October 4, 2025)

**New Features**:

- ✅ 17 new GitHubClient methods
- ✅ `create_github_repo` MCP tool
- ✅ `push_to_github_repo` MCP tool
- ✅ Atomic multi-file commits via Git Tree API
- ✅ Draft PR support
- ✅ Code search capabilities
- ✅ Workflow automation

**Performance**:

- 84% faster batch operations

### v1.0.0 (Initial Release)

**Features**:

- Basic repository operations
- PR creation
- File operations
- Branch management
- Authentication
- 6 core MCP tools

---

## API Summary

### GitHubClient Methods (24 total)

| Category           | Methods                                                                                                | New in v2.0 |
| ------------------ | ------------------------------------------------------------------------------------------------------ | ----------- |
| **Authentication** | validateToken                                                                                          | -           |
| **Repository Ops** | getRepo, getRepoExtended ✨, createRepo ✨                                                             | 2           |
| **File Ops**       | getContents ✨, getFileContent ✨, createOrUpdateFile                                                  | 2           |
| **Branch Ops**     | listBranches ✨, createBranch, getRef ✨                                                               | 2           |
| **PR Ops**         | createPullRequest, listPullRequests ✨, updatePullRequest ✨, requestReviewers ✨, mergePullRequest ✨ | 4           |
| **Issue Ops**      | createIssue ✨, addLabels ✨                                                                           | 2           |
| **Commit Ops**     | listCommits ✨                                                                                         | 1           |
| **Search Ops**     | searchCode ✨                                                                                          | 1           |
| **Git Ops**        | createTree ✨, createCommitObject ✨, updateRef ✨, getRef ✨                                          | 4           |
| **Workflow Ops**   | triggerWorkflow ✨                                                                                     | 1           |

**Total**: 24 methods (17 new in v2.0.0)

---

## Related Documentation

- **Architecture**: [docs/diagrams/mcp-architecture.md](./diagrams/mcp-architecture.md)
- **MCP Tools**: [docs/mcp-tools.md](./mcp-tools.md)
- **Enhancement Plans**:
  - [docs/download-and-auth-enhancement.md](./download-and-auth-enhancement.md)
  - [docs/conventional-commits-enhancement.md](./conventional-commits-enhancement.md)
  - [docs/github-tools-enhancement-plan.md](./github-tools-enhancement-plan.md)
- **Test Prompts**: [docs/ai-assistant-test-prompts.md](./ai-assistant-test-prompts.md)
- **GitHub REST API**: https://docs.github.com/en/rest
- **Octokit SDK**: https://github.com/octokit/octokit.js

---

**Complete GitHub Reference** ✅

This unified document replaces:

- `github-client-api-reference.md`
- `github-client-v2-summary.md`
- `github-quick-reference.md`
