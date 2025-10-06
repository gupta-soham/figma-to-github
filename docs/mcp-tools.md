# MCP Tools Documentation

**Version**: 2.1.0  
**Last Updated**: January 2025  
**Tools**: 9 tools for AI assistants (2 Figma, 6 GitHub, 1 Validation)

---

## Overview

The MCP server provides tools enabling AI assistants (Claude Desktop, Cursor, GitHub Copilot) to interact with Figma and GitHub. These tools support extracting Figma designs, downloading assets, creating repositories, pushing code, managing pull requests, auto-generating conventional commits, and validating authentication.

---

## Table of Contents

### Figma Tools

1. [get_figma_design](#get_figma_design)
2. [download_figma_assets](#download_figma_assets-new)

### GitHub Tools

3. [check_auth](#check_auth-new)
4. [check_github_auth](#check_github_auth)
5. [create_conventional_commits](#create_conventional_commits-new)
6. [create_github_repo](#create_github_repo)
7. [push_to_github_repo](#push_to_github_repo)
8. [create_github_pr](#create_github_pr)

### Validation Tools

9. [validate_typescript](#validate_typescript)

---

## Figma Tools

### get_figma_design

Extracts design data from Figma files including components, styles, and assets.

### Input Schema

```typescript
{
  fileKey: string;           // Figma file key from URL
  nodeIds?: string[];        // Optional specific node IDs
  figmaToken?: string;       // Optional token (reads from env if not provided)
}
```

### Output

**Success**:

```json
{
  "name": "Design System",
  "nodes": {
    "123:456": {
      "name": "Button",
      "type": "COMPONENT",
      "styles": { ... }
    }
  }
}
```

### Example Usage

**Claude Desktop**:

```
Extract the design from https://www.figma.com/file/ABC123/My-Design
```

---

### download_figma_assets (NEW)

Downloads Figma assets to local filesystem as PNG or SVG files.

### Input Schema

```typescript
{
  fileKey: string;                    // Figma file key from URL
  nodes: Array<{                      // Nodes to download
    nodeId: string;                   // Node ID
    fileName: string;                 // Output filename
  }>;
  localPath: string;                  // Local directory path
  figmaToken?: string;                // Optional token (reads from env if not provided)
  format?: 'png' | 'svg';             // Export format (default: 'png')
  scale?: 1 | 2 | 4;                  // PNG scale (default: 2)
}
```

### Output

**Success**:

```json
{
  "success": true,
  "filesDownloaded": 3,
  "files": [
    {
      "nodeId": "123:456",
      "fileName": "button.png",
      "path": "/path/to/assets/button.png",
      "size": 12345
    }
  ]
}
```

### Example Usage

**Claude Desktop**:

```
Download the button component as PNG to ./assets/
```

---

## GitHub Tools

### check_auth (NEW)

Validates GitHub and/or Figma authentication. Tokens are optional and read from environment variables if not provided.

### Input Schema

```typescript
{
  githubToken?: string;      // Optional GitHub PAT (reads from GITHUB_TOKEN env)
  figmaToken?: string;       // Optional Figma token (reads from FIGMA_TOKEN env)
}
```

### Output

**Success**:

```json
{
  "github": {
    "status": "authenticated",
    "user": {
      "login": "octocat",
      "name": "The Octocat",
      "email": "octocat@github.com"
    }
  },
  "figma": {
    "status": "authenticated",
    "user": {
      "email": "user@example.com",
      "handle": "designer",
      "id": "12345"
    }
  }
}
```

### Example Usage

**Claude Desktop**:

```
Check my GitHub and Figma authentication
```

---

### create_conventional_commits (NEW)

Automatically segregate staged Git files into multiple commits following the [Conventional Commits](https://www.conventionalcommits.org/) specification.

### Input Schema

```typescript
{
  repositoryPath: string;                // Absolute path to git repository
  dryRun?: boolean;                      // Preview without creating commits (default: false)
  defaultType?: string;                  // Default type for source files (default: "chore")
                                         // Options: feat, fix, docs, style, refactor, test, chore, perf, ci, build
  groupByScope?: boolean;                // Group commits by detected scope (default: true)
  customDescriptions?: Record<string, string>;  // Override auto-generated descriptions
}
```

### Output

**Success**:

```json
{
  "success": true,
  "dryRun": false,
  "commits": [
    {
      "type": "docs",
      "message": "docs: update README",
      "files": ["README.md"],
      "sha": "abc123..."
    },
    {
      "type": "feat",
      "scope": "components",
      "message": "feat(components): add Button component",
      "files": ["src/components/Button.tsx"],
      "sha": "def456..."
    },
    {
      "type": "test",
      "message": "test: add unit tests (2 files)",
      "files": ["tests/button.test.ts", "tests/card.test.ts"],
      "sha": "ghi789..."
    }
  ],
  "summary": {
    "totalFiles": 4,
    "totalCommits": 3,
    "commitTypes": ["docs", "feat", "test"]
  }
}
```

### Automatic Categorization Rules

The tool automatically categorizes files based on path and extension:

- **docs**: `docs/**`, `*.md` files
- **test**: `*.test.ts`, `*.spec.js`, `tests/**`, `__tests__/**`
- **ci**: `.github/workflows/**`, CI/CD YAML files
- **build**: `package.json`, `tsconfig.json`, config files
- **style**: `*.css`, `*.scss`, `*.sass`, `tailwind.config.js`
- **perf**: Files with "performance", "perf", "benchmark" in path
- **feat/fix/refactor**: Source files (auto-detected or use `defaultType`)

**Scope Detection**:

- Extracted from file path: `src/components/Button.tsx` → scope: `components`
- Can be disabled with `groupByScope: false`

### Example Usage

**Claude Desktop**:

```
I have several staged files. Create conventional commits for them.
Repository: /Users/dev/my-project
```

**With Custom Configuration**:

```
Create conventional commits with dry run:
- Repository: C:/projects/my-app
- Default type for source files: "feat"
- Custom descriptions: {"test": "add comprehensive test coverage"}
- Dry run: true
```

**Response (Dry Run)**:

```
✅ Preview of 3 commits (dry run - not created):

1. docs: update API documentation
   - README.md
   - docs/api.md

2. feat(auth): add authentication system
   - src/auth/login.ts
   - src/auth/register.ts

3. test: add comprehensive test coverage
   - tests/auth.test.ts
   - tests/user.test.ts

Total: 6 files → 3 commits
```

### Use Cases

- Auto-organize messy staging area into semantic commits
- Enforce conventional commit standards in team workflows
- Prepare clean commit history before creating PRs
- Save time on manual commit message writing
- Ensure consistent commit types across projects

---

## check_github_auth

Validates a GitHub personal access token and returns user information.

### Input Schema

```typescript
{
  githubToken: string; // GitHub PAT (plain or encrypted)
}
```

### Output

**Success**:

```json
{
  "valid": true,
  "user": {
    "login": "octocat",
    "name": "The Octocat",
    "email": "octocat@github.com"
  }
}
```

**Error**:

```json
{
  "error": "GitHub authentication failed: Invalid token"
}
```

### Example Usage

**Claude Desktop**:

```
Please check if my GitHub token is valid: ghp_abc123...
```

**Response**:

```
✅ Token is valid!
Authenticated as: octocat (The Octocat)
Email: octocat@github.com
```

### Use Cases

- Verify token before creating repositories
- Check token permissions
- Validate encrypted tokens
- Debug authentication issues

---

## create_github_repo (NEW)

Creates a new GitHub repository with optional initial files.

### Input Schema

```typescript
{
  name: string                    // Repository name (required)
  description?: string            // Repository description
  isPrivate?: boolean             // Make private (default: false)
  autoInit?: boolean              // Initialize with README (default: true)
  gitignoreTemplate?: string      // e.g., "Node", "Python", "React"
  licenseTemplate?: string        // e.g., "mit", "apache-2.0", "gpl-3.0"
  initialFiles?: Array<{          // Optional initial files
    path: string                  // File path (e.g., "src/index.ts")
    content: string               // File content
  }>
  githubToken: string             // GitHub PAT
}
```

### Output

**Success**:

```json
{
  "success": true,
  "repository": {
    "name": "my-awesome-project",
    "full_name": "octocat/my-awesome-project",
    "html_url": "https://github.com/octocat/my-awesome-project",
    "clone_url": "https://github.com/octocat/my-awesome-project.git",
    "ssh_url": "git@github.com:octocat/my-awesome-project.git",
    "default_branch": "main",
    "private": false,
    "description": "An awesome project"
  },
  "filesCreated": ["src/index.ts", "src/utils.ts"],
  "message": "Repository octocat/my-awesome-project created successfully! 2 files created."
}
```

**Error**:

```json
{
  "success": false,
  "error": "Repository name already exists"
}
```

### Example Usage

**Simple Repository**:

```
Create a new public GitHub repository called "design-system" with Node gitignore and MIT license.
```

**AI Assistant Action**:

```typescript
create_github_repo({
  name: 'design-system',
  description: 'Component library from Figma designs',
  isPrivate: false,
  autoInit: true,
  gitignoreTemplate: 'Node',
  licenseTemplate: 'mit',
  githubToken: 'ghp_...',
});
```

**With Initial Files**:

```
Create a new repo called "button-components" and add these files:
- src/Button.tsx: [component code]
- src/Button.css: [styles]
- README.md: [documentation]
```

**AI Assistant Action**:

```typescript
create_github_repo({
  name: 'button-components',
  description: 'Button components from Figma',
  autoInit: true,
  initialFiles: [
    {
      path: 'src/Button.tsx',
      content: 'export const Button = () => <button>Click</button>;',
    },
    {
      path: 'src/Button.css',
      content: '.button { padding: 12px; }',
    },
    {
      path: 'README.md',
      content: '# Button Components\n\nGenerated from Figma designs.',
    },
  ],
  githubToken: 'ghp_...',
});
```

### Use Cases

- Create component library repositories
- Initialize new projects with boilerplate
- Set up repositories from Figma designs
- Create demo/example repositories
- Automate repository setup workflows

### Notes

- Repository name must be unique for the authenticated user
- Initial files are created 2 seconds after repo creation (GitHub API delay)
- If file creation fails, repository is still created
- Default branch is `main` unless GitHub account settings override

---

## push_to_github_repo (NEW)

Push multiple files to an existing repository via a pull request. Uses Git Tree API for atomic commits.

### Input Schema

```typescript
{
  owner: string                   // Repository owner
  repo: string                    // Repository name
  branchName: string              // New branch name (e.g., "feature/add-components")
  files: Array<{                  // Files to push (required)
    path: string                  // File path (e.g., "src/Button.tsx")
    content: string               // File content
  }>
  prTitle: string                 // Pull request title
  prBody: string                  // Pull request description
  baseBranch?: string             // Base branch (default: "main")
  githubToken: string             // GitHub PAT
}
```

### Output

**Success**:

```json
{
  "success": true,
  "pullRequest": {
    "number": 42,
    "url": "https://github.com/octocat/Hello-World/pull/42",
    "title": "Add Button and Card components"
  },
  "branch": "feature/add-components",
  "commit": "abc123def456...",
  "filesCreated": 3
}
```

**Error**:

```json
{
  "error": "Branch already exists"
}
```

### Example Usage

**Push Multiple Components**:

```
Push these React components to my design-system repo:
- Button.tsx
- Card.tsx
- Input.tsx
```

**AI Assistant Action**:

```typescript
push_to_github_repo({
  owner: 'octocat',
  repo: 'design-system',
  branchName: 'figma/add-form-components',
  files: [
    {
      path: 'src/components/Button.tsx',
      content: buttonCode,
    },
    {
      path: 'src/components/Card.tsx',
      content: cardCode,
    },
    {
      path: 'src/components/Input.tsx',
      content: inputCode,
    },
  ],
  prTitle: 'Add form components from Figma',
  prBody: '## Components\n- Button\n- Card\n- Input\n\nGenerated from Figma design file.',
  baseBranch: 'main',
  githubToken: 'ghp_...',
});
```

### Use Cases

- Push Figma-generated components
- Create multi-file pull requests
- Atomic commits (all files or none)
- Update multiple related files
- Batch code generation

### Advanced Features

- **Atomic Commits**: All files committed together using Git Tree API
- **Auto Branch Creation**: Creates branch automatically if it doesn't exist
- **Timestamp Suffix**: Adds timestamp if branch name conflicts
- **Multiple File Types**: Supports any file type (tsx, css, md, json, etc.)

### Notes

- All files are created in a single commit
- Branch name must not exist (or will be auto-suffixed)
- PR is created immediately after commit
- Base branch must exist in repository

---

## create_github_pr

Creates a pull request with component code. Legacy tool, consider using `push_to_github_repo` for better control.

### Input Schema

```typescript
{
  owner: string                   // Repository owner
  repo: string                    // Repository name
  componentName: string           // Component name (e.g., "Button")
  componentCode: string           // TypeScript React code
  cssCode?: string                // Optional CSS/Tailwind styles
  githubToken: string             // GitHub PAT
  baseBranch?: string             // Base branch (default: "main")
}
```

### Output

**Success**:

```json
{
  "success": true,
  "pullRequest": {
    "number": 42,
    "url": "https://github.com/octocat/design-system/pull/42",
    "title": "Add Button Component"
  },
  "branch": "figma/add-button-component",
  "commit": "abc123..."
}
```

### Example Usage

**Single Component**:

```
Create a PR to add this Button component to my design-system repo:
[component code]
```

**AI Assistant Action**:

```typescript
create_github_pr({
  owner: 'octocat',
  repo: 'design-system',
  componentName: 'Button',
  componentCode: 'export const Button = ...',
  cssCode: '.button { ... }',
  githubToken: 'ghp_...',
});
```

### Migration Note

⚠️ **Recommended**: Use `push_to_github_repo` instead for:

- Multiple files in one commit
- Better PR customization
- More flexible file paths

---

## Token Security

### Encryption Support

All tools support encrypted tokens using the format:

```
iv:encryptedToken
```

Set `ENCRYPTION_SECRET` in `.env.local`:

```bash
ENCRYPTION_SECRET=your-32-byte-hex-secret
```

### Example

```typescript
// Encrypted token
const encryptedToken = 'abc123:def456...';

// Tools automatically decrypt
await create_github_repo({
  name: 'test',
  githubToken: encryptedToken, // Auto-decrypted
});
```

### Best Practices

1. **Never commit plain tokens** to repositories
2. **Use encrypted tokens** in MCP configurations
3. **Rotate tokens regularly** (GitHub Settings → Developer → PAT)
4. **Minimum permissions**: `repo`, `workflow` scopes
5. **Store encryption secret** securely (environment variable)

---

## Error Handling

### Common Errors

**Invalid Token**:

```json
{
  "error": "GitHub authentication failed: Invalid token"
}
```

**Repository Exists**:

```json
{
  "error": "Repository name already exists"
}
```

**Branch Exists**:

```json
{
  "error": "Branch already exists"
}
```

**Rate Limit**:

```json
{
  "error": "Rate limit exceeded. Please try again later."
}
```

### Error Recovery

AI assistants should:

1. Parse error messages
2. Suggest fixes to user
3. Retry with corrected parameters
4. Escalate if unresolvable

---

## Integration Examples

### Claude Desktop

**Configuration** (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "figma-to-github": {
      "command": "node",
      "args": ["C:\\path\\to\\figma-to-github\\dist\\mcp\\index.js"],
      "env": {
        "ENCRYPTION_SECRET": "your-secret-here"
      }
    }
  }
}
```

**Usage**:

```
Claude, create a new GitHub repository called "components" with Node gitignore
and MIT license, then push these Button and Card components from Figma.
```

---

### Cursor

**Configuration** (Settings → MCP):

```json
{
  "mcp": {
    "servers": {
      "figma-to-github": {
        "command": "npm",
        "args": ["run", "mcp"],
        "cwd": "C:\\path\\to\\figma-to-github"
      }
    }
  }
}
```

**Usage**:

```
@mcp Create a repo "design-tokens" and push these color variables
```

---

## Workflows

### End-to-End: Figma to GitHub

**User Request**:

```
Extract components from Figma file ABC123 and create a new GitHub repo with them
```

**AI Assistant Steps**:

1. **Validate GitHub token**:

   ```typescript
   check_github_auth({ githubToken: 'ghp_...' });
   ```

2. **Fetch Figma design**:

   ```typescript
   get_figma_design({ fileKey: "ABC123", ... })
   ```

3. **Generate code** (AI processing)

4. **Create repository**:

   ```typescript
   create_github_repo({
     name: 'figma-components',
     description: 'Components from Figma file ABC123',
     gitignoreTemplate: 'Node',
     licenseTemplate: 'mit',
   });
   ```

5. **Push components**:
   ```typescript
   push_to_github_repo({
     owner: 'user',
     repo: 'figma-components',
     branchName: 'initial-components',
     files: [
       { path: 'src/Button.tsx', content: '...' },
       { path: 'src/Card.tsx', content: '...' },
       { path: 'README.md', content: '...' },
     ],
     prTitle: 'Add initial components from Figma',
     prBody: 'Generated from Figma file ABC123',
   });
   ```

**Result**: New repository with PR containing Figma components

---

### Workflow: Update Existing Repo

**User Request**:

```
Add these new components to my existing design-system repo
```

**AI Assistant Steps**:

1. **Check repo exists** (optional):

   ```typescript
   // Uses GitHubClient internally
   ```

2. **Push components**:
   ```typescript
   push_to_github_repo({
     owner: 'user',
     repo: 'design-system',
     branchName: 'figma/update-2025-10-04',
     files: [
       /* new components */
     ],
     prTitle: 'Add updated components',
     prBody: 'Updates from Figma design review',
   });
   ```

**Result**: PR with new components in existing repo

---

## Testing

### Mock Mode

Set `MOCK_MODE=true` in `.env.local` to test without real GitHub API:

```bash
MOCK_MODE=true
```

**Mock Responses**:

- `check_github_auth`: Returns test user
- `create_github_repo`: Simulates repo creation
- `push_to_github_repo`: Simulates PR creation

### Test Prompts

See [AI Assistant Test Prompts](./ai-assistant-test-prompts.md) for comprehensive test cases.

---

## Troubleshooting

### Issue: "Repository not found"

**Cause**: Repository doesn't exist or token lacks access

**Solution**:

1. Verify repository exists: `https://github.com/owner/repo`
2. Check token has `repo` scope
3. Verify owner/repo spelling

---

### Issue: "Branch already exists"

**Cause**: Branch name conflicts with existing branch

**Solution**:

1. Use unique branch names (add date/timestamp)
2. Delete old branch if no longer needed
3. Tool automatically appends timestamp on conflict

---

### Issue: "Rate limit exceeded"

**Cause**: Too many API requests (5000/hour for authenticated)

**Solution**:

1. Wait for rate limit reset
2. GitHubClient handles this automatically
3. Reduce frequency of operations

---

## Performance

### Benchmarks

| Operation                       | Time   | API Calls |
| ------------------------------- | ------ | --------- |
| `check_github_auth`             | ~200ms | 1         |
| `create_github_repo`            | ~800ms | 1         |
| `push_to_github_repo` (5 files) | ~1.2s  | 5         |
| `create_github_pr`              | ~1.5s  | 5-7       |

### Optimization Tips

1. **Batch file operations**: Use `push_to_github_repo` for multiple files
2. **Cache validation**: Call `check_github_auth` once per session
3. **Parallel operations**: Create repo and prepare files simultaneously

---

## Version History

### v2.0.0 (October 4, 2025)

**NEW Tools**:

- `create_github_repo`: Create repositories with initial files
- `push_to_github_repo`: Atomic multi-file commits via PR

**Enhancements**:

- Encrypted token support
- Better error messages
- Mock mode for testing

### v1.0.0 (Initial Release)

- `check_github_auth`: Token validation
- `create_github_pr`: Single component PRs

---

## See Also

- [GitHub Client API Reference](./github-client-api-reference.md)
- [Enhancement Plan](./github-tools-enhancement-plan.md)
- [Test Prompts](./ai-assistant-test-prompts.md)
- [MCP Server Documentation](https://modelcontextprotocol.io)
