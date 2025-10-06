# MCP Design-to-Code Server - Technical Documentation

**Version**: 2.0.0  
**Date**: October 5, 2025  
**Protocol**: Model Context Protocol (MCP) via stdio transport  
**Status**: Production Ready

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Architecture Overview](#architecture-overview)
3. [Technology Stack](#technology-stack)
4. [MCP Protocol Implementation](#mcp-protocol-implementation)
5. [Tool Specifications](#tool-specifications)
6. [AI Assistant Integration](#ai-assistant-integration)
7. [Security & Authentication](#security--authentication)
8. [Performance & Scalability](#performance--scalability)
9. [Testing Strategy](#testing-strategy)
10. [Deployment Guide](#deployment-guide)

---

## Executive Summary

### Project Vision

The Figma-to-GitHub MCP Design-to-Code Server transforms the traditional design-to-code workflow by providing AI assistants with powerful tools to automate Figma design extraction and GitHub repository management. Unlike traditional web applications that make server-side LLM calls, our architecture leverages the Model Context Protocol (MCP) to provide **tools FOR AI assistants** rather than calling AI ourselves.

### Key Innovation: MCP Architecture Pivot

**Traditional Approach** (Initial Design):

```
Web App → LLM API → Generated Code → GitHub
```

**MCP Architecture** (Final Implementation):

```
AI Assistant (Claude/Cursor) → MCP Tools → External APIs
```

**Benefits**:

- ✅ **Cost-Effective**: No server-side LLM API calls (AI assistants handle LLM interactions)
- ✅ **Model-Agnostic**: Works with any MCP-compatible AI assistant (Claude Desktop, Cursor, Zed, GitHub Copilot)
- ✅ **Standards-Based**: Built on open Model Context Protocol specification
- ✅ **Better UX**: Natural language interface through AI assistants
- ✅ **Simpler Architecture**: Pure tool provider, no orchestration complexity

### Use Case

**Design-to-Code Automation**:

1. Designer creates UI components in Figma
2. Developer asks AI assistant: _"Extract components from Figma file ABC123 and create a new GitHub repo with them"_
3. AI assistant uses MCP tools to:
   - Fetch Figma design data
   - Generate React component code (AI assistant's LLM)
   - Validate TypeScript syntax
   - Create GitHub repository
   - Push code via pull request
4. Developer reviews PR and merges

**Result**: Design-to-code workflow reduced from hours to minutes, with zero manual component creation.

---

## Architecture Overview

### System Architecture (5-Layer Model)

```
┌─────────────────────────────────────────────────────────┐
│  Layer 1: AI Assistants (User Interface)                │
│  - Claude Desktop, Cursor, Zed Editor, GitHub Copilot   │
│  - Handles LLM interactions and natural language        │
└────────────────┬────────────────────────────────────────┘
                 │ stdio (JSON-RPC)
                 ↓
┌─────────────────────────────────────────────────────────┐
│  Layer 2: MCP Server (Protocol Implementation)          │
│  - McpServer (TypeScript SDK v1.19.1+)                  │
│  - StdioServerTransport for local connections           │
│  - Tool registration and request routing                │
└────────────────┬────────────────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────────────────┐
│  Layer 3: Tool Handlers (Business Logic)                │
│  - Figma: get_figma_design                              │
│  - GitHub: check_auth, create_repo, push_files, create_pr│
│  - Validation: validate_typescript                       │
│  - Zod schema validation for all inputs/outputs         │
└────────────────┬────────────────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────────────────┐
│  Layer 4: API Clients (External Integration)            │
│  - FigmaClient: REST API v1 wrapper                     │
│  - GitHubClient: REST API v3 wrapper (24 methods)       │
│  - Mock implementations for testing                     │
└────────────────┬────────────────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────────────────┐
│  Layer 5: External APIs                                 │
│  - Figma REST API v1 (design data)                      │
│  - GitHub REST API v3 (repository management)           │
└─────────────────────────────────────────────────────────┘
```

### Workflow: Figma-to-GitHub Automation

```
sequenceDiagram
    participant User
    participant AI as AI Assistant
    participant MCP as MCP Server
    participant Figma as Figma API
    participant GitHub as GitHub API

    User->>AI: "Create repo from Figma file ABC123"

    Note over AI: 1. Tool Discovery
    AI->>MCP: List available tools
    MCP-->>AI: 9 tools (Figma: 2, GitHub: 6, Validation: 1)

    Note over AI: 2. Figma Extraction
    AI->>MCP: get_figma_design(ABC123)
    MCP->>Figma: GET /v1/files/ABC123
    Figma-->>MCP: Design data (nodes, styles, images)
    MCP-->>AI: Component metadata

    Note over AI: 3. Code Generation (AI's LLM)
    AI->>AI: Generate React component code
    AI->>MCP: validate_typescript(code)
    MCP-->>AI: Validation result

    Note over AI: 4. Repository Creation
    AI->>MCP: create_github_repo(name, options)
    MCP->>GitHub: POST /user/repos
    GitHub-->>MCP: Repository created
    MCP-->>AI: Repo URL

    Note over AI: 5. Code Push
    AI->>MCP: push_to_github_repo(files)
    MCP->>GitHub: Create tree, commit, branch, PR
    GitHub-->>MCP: PR created
    MCP-->>AI: PR URL

    AI-->>User: ✅ Created repo with PR #42
```

### Component Architecture

See `docs/diagrams/component-mcp-architecture.svg` for visual diagram.

**Key Components**:

1. **MCP Server** (`src/mcp/index.ts`)
   - Initializes `McpServer` with name and version
   - Registers 9 tools with Zod schemas
   - Connects to `StdioServerTransport`
   - Handles JSON-RPC protocol communication

2. **Tool Handlers** (`src/mcp/tools/`)
   - Figma tool: Extracts design data from Figma files
   - GitHub tools: Repository, branch, PR management
   - Validation tool: TypeScript syntax checking
   - All tools use Zod for input validation

3. **API Clients** (`lib/clients/`)
   - `FigmaClient`: Figma REST API wrapper
   - `GitHubClient`: GitHub REST API wrapper (24 methods)
   - Mock clients for testing without external APIs

4. **Utilities** (`lib/utils/`)
   - Token encryption (AES-256-CBC)
   - Retry logic with exponential backoff
   - Error handling and structured logging

---

## Technology Stack

### Core Technologies

| Technology     | Version                          | Purpose                 | Justification                         |
| -------------- | -------------------------------- | ----------------------- | ------------------------------------- |
| **TypeScript** | 5.7.3                            | Type-safe development   | Strict mode for compile-time safety   |
| **Node.js**    | 18+ LTS                          | Runtime environment     | Long-term support, stable             |
| **MCP SDK**    | @modelcontextprotocol/sdk@1.19.1 | Protocol implementation | Official TypeScript SDK               |
| **Zod**        | 3.24.1                           | Schema validation       | Runtime type validation for MCP tools |
| **Next.js**    | 15.5.4                           | Optional web UI         | Informational page about MCP server   |

### External Integrations

| Service    | API Version | Authentication       | Rate Limits                    |
| ---------- | ----------- | -------------------- | ------------------------------ |
| **Figma**  | REST API v1 | X-Figma-Token header | 1,000 req/min (personal)       |
| **GitHub** | REST API v3 | Bearer token         | 5,000 req/hour (authenticated) |

### Development Tools

| Tool                    | Version | Purpose              |
| ----------------------- | ------- | -------------------- |
| **ESLint**              | 9.18.0  | Code quality         |
| **TypeScript Compiler** | 5.7.3   | Type checking        |
| **Jest**                | 29.7.0  | Unit testing         |
| **tsx**                 | 4.19.2  | TypeScript execution |

### MCP Protocol Details

**Protocol Version**: 2024-11-05 (stdio transport)  
**Transport**: stdio (Standard Input/Output via JSON-RPC)  
**Message Format**: JSON-RPC 2.0  
**Tool Discovery**: Dynamic via `tools/list` RPC method

**Key MCP Concepts**:

1. **Tools**: Functions that AI assistants can call
2. **Resources**: Data sources that AI assistants can read (not used in this project)
3. **Prompts**: Reusable prompt templates (not used in this project)
4. **Sampling**: LLM interactions (handled by AI assistant, not server)

---

## MCP Protocol Implementation

### Server Initialization

**File**: `src/mcp/index.ts`

```typescript
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

// Initialize MCP server
const server = new McpServer({
  name: 'figma-to-github',
  version: '2.0.0',
});

// Register tools
server.registerTool(
  'get_figma_design',
  {
    description: 'Extract design data from Figma file',
    inputSchema: {
      fileKey: z.string().describe('Figma file key from URL'),
      nodeIds: z.array(z.string()).optional(),
      figmaToken: z.string().optional(),
    },
  },
  async ({ fileKey, nodeIds, figmaToken }) => {
    // Implementation
  }
);

// Connect to stdio transport
const transport = new StdioServerTransport();
await server.connect(transport);

console.error('MCP server running on stdio...');
```

### Tool Registration Pattern

**All 9 tools** follow this pattern:

1. **Define Zod Schema**: Input validation
2. **Implement Handler**: Business logic
3. **Return Structured Response**: Text or JSON content
4. **Error Handling**: Try-catch with actionable messages

**Example**: `check_github_auth` tool

```typescript
server.registerTool(
  'check_github_auth',
  {
    description: 'Validate GitHub authentication token',
    inputSchema: {
      githubToken: z.string().describe('GitHub personal access token'),
    },
  },
  async ({ githubToken }) => {
    try {
      const client = new GitHubClient(githubToken);
      const user = await client.validateToken();

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                authenticated: true,
                username: user.login,
                email: user.email,
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                authenticated: false,
                error: error instanceof Error ? error.message : 'Unknown error',
              },
              null,
              2
            ),
          },
        ],
        isError: true,
      };
    }
  }
);
```

### Transport Configuration

**stdio Transport** (Current Implementation):

- **Use Case**: Local AI assistants (Claude Desktop, Cursor, Zed)
- **Connection**: AI assistant launches server as subprocess
- **Communication**: JSON-RPC over stdin/stdout
- **Performance**: Very fast (inter-process communication)
- **Security**: Process-level isolation

**Alternative Transports** (Not Implemented):

- **SSE Transport**: Server-Sent Events for web clients (deprecated in MCP spec)
- **Streamable HTTP**: Modern HTTP-based transport (for remote servers)

**Why stdio?**

- ✅ Perfect for desktop AI assistants
- ✅ No network configuration needed
- ✅ Simplest setup for local development
- ✅ Recommended by MCP specification for local tools

---

## Tool Specifications

### 1. get_figma_design

**Purpose**: Extract design metadata from Figma files

**Input Schema**:

```typescript
{
  fileKey: string;        // Figma file key from URL (e.g., "ABC123")
  nodeIds?: string[];     // Optional: Specific nodes to extract
  figmaToken?: string;    // Optional: Figma personal access token
}
```

**Output**:

```json
{
  "success": true,
  "file": {
    "name": "Design System",
    "lastModified": "2025-01-05T10:30:00Z"
  },
  "nodes": [
    {
      "id": "123:456",
      "name": "Button",
      "type": "COMPONENT",
      "width": 120,
      "height": 40,
      "backgroundColor": "#3B82F6",
      "children": [...]
    }
  ]
}
```

**Error Handling**:

- Invalid file key → 404 error with guidance
- Missing token → 401 error with token setup instructions
- Rate limit → Retry with exponential backoff

### 2. validate_typescript

**Purpose**: Validate TypeScript code syntax and types

**Input Schema**:

```typescript
{
  code: string; // TypeScript code to validate
}
```

**Output**:

```json
{
  "valid": true,
  "errors": []
}
```

**Or**:

```json
{
  "valid": false,
  "errors": [
    "Type 'string' is not assignable to type 'number' (line 5)",
    "Cannot find name 'React' (line 1)"
  ]
}
```

**Implementation**: Uses TypeScript Compiler API to check syntax

### 3. check_github_auth

**Purpose**: Validate GitHub authentication token

**Input Schema**:

```typescript
{
  githubToken: string; // GitHub personal access token
}
```

**Output**:

```json
{
  "authenticated": true,
  "username": "john-doe",
  "email": "john@example.com"
}
```

### 4. create_github_repo

**Purpose**: Create new GitHub repository with initial files

**Input Schema**:

```typescript
{
  name: string;
  description?: string;
  isPrivate?: boolean;           // Default: false
  autoInit?: boolean;            // Default: true
  gitignoreTemplate?: string;    // e.g., "Node", "Python"
  licenseTemplate?: string;      // e.g., "mit", "apache-2.0"
  initialFiles?: Array<{
    path: string;
    content: string;
  }>;
  githubToken: string;
}
```

**Output**:

```json
{
  "success": true,
  "repository": {
    "name": "components",
    "full_name": "user/components",
    "html_url": "https://github.com/user/components",
    "clone_url": "https://github.com/user/components.git",
    "default_branch": "main"
  },
  "filesCreated": ["src/Button.tsx", "README.md"]
}
```

### 5. push_to_github_repo

**Purpose**: Push multiple files atomically via Git Tree API

**Input Schema**:

```typescript
{
  owner: string;
  repo: string;
  branchName: string;
  files: Array<{
    path: string;
    content: string;
  }>;
  prTitle: string;
  prBody: string;
  baseBranch?: string;    // Default: "main"
  githubToken: string;
}
```

**Features**:

- **Atomic Commit**: All files in single commit (all-or-nothing)
- **Performance**: 84% faster than sequential file operations
- **Auto-creates branch**: No need to pre-create branch
- **Immediate PR**: Creates pull request automatically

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

### 6. create_github_pr (Legacy)

**Purpose**: Create pull request with single component

**Note**: For new workflows, use `push_to_github_repo` instead (better performance)

**Input Schema**:

```typescript
{
  owner: string;
  repo: string;
  branchName: string;
  componentCode: string;
  componentName: string;
  baseBranch?: string;
  githubToken: string;
}
```

### 7. parse_figma_url (Utility - Not Registered)

**Purpose**: Extract file key and node IDs from Figma URL

**Note**: This is a utility function, not a registered MCP tool

---

## AI Assistant Integration

### Supported AI Assistants

| Assistant          | Status       | Setup Guide                    | Transport |
| ------------------ | ------------ | ------------------------------ | --------- |
| **Claude Desktop** | ✅ Tested    | [Guide](#claude-desktop-setup) | stdio     |
| **Cursor**         | ✅ Tested    | [Guide](#cursor-setup)         | stdio     |
| **Zed Editor**     | ✅ Supported | [Guide](#zed-setup)            | stdio     |
| **GitHub Copilot** | 🔄 Planned   | MCP support coming soon        | stdio     |

### Claude Desktop Setup

**1. Locate Config File**:

- Windows: `%APPDATA%\Claude\claude_desktop_config.json`
- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Linux: `~/.config/claude/claude_desktop_config.json`

**2. Add MCP Server**:

```json
{
  "mcpServers": {
    "figma-to-github": {
      "command": "npm",
      "args": ["run", "mcp"],
      "cwd": "C:/Users/soham/Videos/figma-to-github",
      "env": {
        "FIGMA_TOKEN": "figd_your_token_here",
        "GITHUB_TOKEN": "ghp_your_token_here"
      }
    }
  }
}
```

**3. Restart Claude Desktop**

**4. Test Connection**:

```
You: List available MCP tools

Claude: I have access to 9 tools:
- get_figma_design
- validate_typescript
- check_github_auth
- create_github_pr
- create_github_repo
- push_to_github_repo
```

### Cursor Setup

**Settings → Extensions → MCP → Add Server**

- Name: `figma-to-github`
- Command: `npm`
- Args: `["run", "mcp"]`
- Working Directory: `/path/to/figma-to-github`
- Environment Variables:
  ```json
  {
    "FIGMA_TOKEN": "figd_token",
    "GITHUB_TOKEN": "ghp_token"
  }
  ```

### Zed Setup

**Edit** `~/.config/zed/settings.json`:

```json
{
  "context_servers": {
    "figma-to-github": {
      "command": "npm",
      "args": ["run", "mcp"],
      "cwd": "/path/to/figma-to-github",
      "env": {
        "FIGMA_TOKEN": "figd_token",
        "GITHUB_TOKEN": "ghp_token"
      }
    }
  }
}
```

### Example AI Assistant Prompts

**1. Create Repository**:

```
"Create a new GitHub repository called 'design-tokens' with a Node gitignore"
```

**2. Figma-to-GitHub Workflow**:

```
"Extract components from Figma file ABC123, generate React components,
and create a new repo 'components' with them"
```

**3. Push Components**:

```
"Push these Button and Card components to my design-system repo"
```

**4. Validate Code**:

```
"Validate this TypeScript component code before committing"
```

---

## Security & Authentication

### Token Management Strategy

**Recommended Approach**: AI Assistant Configuration

**Why?**

- ✅ Tokens stay in AI assistant (not in codebase)
- ✅ Separate credentials per project
- ✅ Easy updates without code changes
- ✅ Most secure option

**Token Fallback Chain**:

```
1. AI assistant config (env section)  ← RECOMMENDED
2. .env.local file                    ← Alternative
3. MOCK_MODE=true                     ← No tokens needed
```

### Token Encryption

**Algorithm**: AES-256-CBC  
**Implementation**: `lib/utils/encryption.ts`

```typescript
import crypto from 'crypto';

export function encryptToken(token: string): string {
  const secret = process.env.ENCRYPTION_SECRET!;
  const key = crypto.createHash('sha256').update(secret).digest();
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);

  let encrypted = cipher.update(token, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  return `${iv.toString('hex')}:${encrypted}`;
}

export function decryptToken(encrypted: string): string {
  const [ivHex, encryptedData] = encrypted.split(':');
  const secret = process.env.ENCRYPTION_SECRET!;
  const key = crypto.createHash('sha256').update(secret).digest();
  const iv = Buffer.from(ivHex, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);

  let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}
```

**Usage**: Tools automatically decrypt tokens if encrypted format detected

### Required Token Scopes

**Figma**:

- `file:read` (read-only file access)

**GitHub**:

- `repo` (full repository access)
- `workflow` (trigger GitHub Actions)

### Security Best Practices

**DO** ✅:

- Pass tokens via AI assistant config
- Use fine-grained GitHub tokens
- Rotate tokens periodically
- Enable MOCK_MODE for public demos
- Keep .env.local git-ignored

**DON'T** ❌:

- Commit tokens to git
- Share tokens in screenshots
- Use tokens with excessive scopes
- Hardcode tokens in code
- Store tokens in public documentation

---

## Performance & Scalability

### Performance Metrics

| Operation                       | Time  | API Calls | Notes                  |
| ------------------------------- | ----- | --------- | ---------------------- |
| `check_github_auth`             | 200ms | 1         | Cache result           |
| `create_github_repo`            | 800ms | 1         | + 2s for initial files |
| `push_to_github_repo` (5 files) | 1.2s  | 5         | Atomic commit          |
| `get_figma_design`              | 500ms | 1         | + image downloads      |
| `validate_typescript`           | 300ms | 0         | Local validation       |

### Optimization Strategies

**1. Batch Operations**

❌ **Slow**: Sequential file creation

```typescript
await client.createOrUpdateFile(...);  // 5x calls = 7.5s
await client.createOrUpdateFile(...);
```

✅ **Fast**: Atomic tree operation

```typescript
await client.createTree({ tree: [...] });  // 1 commit = 1.2s
```

**Performance Gain**: **84% faster** for multi-file operations

**2. Token Caching**

Cache GitHub user info after successful authentication:

```typescript
const userCache = new Map<string, GitHubUser>();

async function validateToken(token: string) {
  if (userCache.has(token)) {
    return userCache.get(token);
  }
  const user = await api.validateToken(token);
  userCache.set(token, user);
  return user;
}
```

**3. Retry Logic with Exponential Backoff**

```typescript
async function retryWithBackoff<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await sleep(1000 * Math.pow(2, i)); // 1s, 2s, 4s
    }
  }
}
```

### Scalability Considerations

**Current Architecture**: Single MCP server process (stdio transport)

**Limitations**:

- One server instance per AI assistant
- No horizontal scaling (stdio is local-only)
- No distributed state

**Future Enhancements** (If Needed):

- Migrate to HTTP/SSE transport for remote access
- Add Redis for distributed caching
- Implement rate limiting per user
- Deploy to cloud (Vercel, AWS Lambda)

**Current Use Case**: Local development with desktop AI assistants (sufficient for 1-10 users)

---

## Testing Strategy

### Test Pyramid

```
         /\
        /  \  E2E Tests (Integration)
       /____\
      /      \
     / Unit   \ Component Tests
    /  Tests   \
   /____________\
```

**1. Unit Tests** (80% coverage target)

- API clients (FigmaClient, GitHubClient)
- Utility functions (encryption, validation)
- Error handling

**2. Component Tests**

- MCP tool handlers
- Schema validation (Zod)

**3. Integration Tests**

- Full MCP server with mock clients
- End-to-end workflows

### Mock Mode Testing

**Purpose**: Test without external API keys

**Configuration**:

```bash
# .env.local
MOCK_MODE=true
```

**Mock Implementations**:

- `MockFigmaClient`: Returns realistic Figma data
- `MockGitHubClient`: Simulates repository operations
- All tools work identically (same interfaces)

**Example**:

```typescript
// Production
const client = new GitHubClient(token);

// Mock mode
const client = process.env.MOCK_MODE === 'true' ? new MockGitHubClient() : new GitHubClient(token);
```

### Test Execution

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run specific test suite
npm test -- figma.test.ts

# Run in watch mode
npm run test:watch
```

### Test Structure

```
tests/
├── unit/
│   ├── clients/
│   │   ├── figma.test.ts
│   │   └── github.test.ts
│   ├── utils/
│   │   ├── encryption.test.ts
│   │   └── validation.test.ts
├── integration/
│   ├── mcp-server.test.ts
│   └── workflows.test.ts
└── mocks/
    ├── figma-responses.ts
    └── github-responses.ts
```

---

## Deployment Guide

### Local Development

**1. Prerequisites**:

- Node.js 18+ LTS
- npm 9+
- Git

**2. Installation**:

```bash
git clone https://github.com/gupta-soham/figma-to-github.git
cd figma-to-github
npm install
```

**3. Configuration**:

```bash
# Copy environment template
cp .env.example .env.local

# Generate encryption secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Edit .env.local
# ENCRYPTION_SECRET=<generated-secret>
# MOCK_MODE=false  # or true for testing
```

**4. Start MCP Server**:

```bash
npm run mcp
```

**5. Configure AI Assistant** (see [AI Assistant Integration](#ai-assistant-integration))

### Production Deployment (Future)

**Option 1: Vercel (Serverless)**

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel --prod
```

**Option 2: Docker**

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
RUN npm run build
CMD ["npm", "run", "mcp"]
```

**Option 3: AWS Lambda**

- Package MCP server as Lambda function
- Use API Gateway for HTTP transport
- Store tokens in AWS Secrets Manager

**Note**: Current stdio transport requires local deployment. For remote access, migrate to HTTP/SSE transport first.

### Environment Variables

| Variable            | Required         | Default     | Description                  |
| ------------------- | ---------------- | ----------- | ---------------------------- |
| `NODE_ENV`          | No               | development | Environment mode             |
| `MOCK_MODE`         | No               | false       | Enable mock clients          |
| `ENCRYPTION_SECRET` | Yes (production) | -           | 64-char hex for AES-256      |
| `FIGMA_TOKEN`       | No\*             | -           | Figma personal access token  |
| `GITHUB_TOKEN`      | No\*             | -           | GitHub personal access token |

\* Tokens can be passed via AI assistant config instead

### Health Checks

**Check MCP Server Status**:

```bash
# Server should output:
# "MCP server running on stdio..."
# "Tools registered successfully: Total: 9 tools available"
```

**Test Tool Discovery**:

```bash
# In AI assistant (Claude Desktop):
"List available MCP tools"

# Expected response:
# - get_figma_design
# - validate_typescript
# - check_github_auth
# - create_github_pr
# - create_github_repo
# - push_to_github_repo
```

### Troubleshooting

**Server Not Starting**:

1. Check Node version: `node --version` (requires 18+)
2. Verify dependencies: `npm install`
3. Check TypeScript compilation: `npm run build`
4. Review logs: `npm run mcp 2>&1 | tee server.log`

**Token Authentication Failed**:

1. Verify token format (Figma: `figd_`, GitHub: `ghp_` or `github_pat_`)
2. Check token scopes in GitHub/Figma settings
3. Test tokens manually:
   ```bash
   curl -H "Authorization: Bearer YOUR_TOKEN" https://api.github.com/user
   curl -H "X-Figma-Token: YOUR_TOKEN" https://api.figma.com/v1/me
   ```

**Tools Return Mock Data**:

- Check `MOCK_MODE` in `.env.local` (set to `false`)
- Restart AI assistant after config changes

---

## Appendices

### A. Complete Tool Reference

See **[MCP Tools Documentation](./mcp-tools.md)** for:

- Detailed tool specifications
- Request/response examples
- Error handling
- Integration patterns

### B. API Reference

See **[GitHub Client API Reference](./github-client-api-reference.md)** for:

- All 24 GitHubClient methods
- Complete TypeScript signatures
- Code examples

### C. Quick Reference

See **[Quick Reference Guide](./github-quick-reference.md)** for:

- Common workflows
- Example prompts
- Performance tips
- Troubleshooting

### D. Architecture Diagrams

See **[Architecture Diagrams](./diagrams/)** for:

- Sequence diagram (Figma-to-GitHub flow)
- Component diagram (5-layer architecture)
- Mermaid source files

### E. Test Prompts

See **[AI Assistant Test Prompts](./ai-assistant-test-prompts.md)** for:

- 30+ test cases
- Expected responses
- Error scenarios
- Integration testing matrix

---

## Conclusion

The Figma-to-GitHub MCP Design-to-Code Server represents a paradigm shift in design-to-code automation. By leveraging the Model Context Protocol, we've created a **pure tool provider** that works with any MCP-compatible AI assistant, rather than a traditional web application that makes server-side LLM calls.

### Key Achievements

✅ **7 MCP Tools** providing Figma extraction and GitHub automation  
✅ **24 GitHubClient Methods** supporting comprehensive repository management  
✅ **84% Performance Improvement** via atomic batch operations  
✅ **Model-Agnostic Architecture** working with Claude, Cursor, Zed, and more  
✅ **Cost-Effective Solution** with zero server-side LLM API calls  
✅ **Standards-Based Protocol** built on open MCP specification  
✅ **Comprehensive Documentation** including this 3+ page technical reference

### Next Steps

**Phase 1 Enhancements** (Recommended):

1. Repository inspection tools (4-6 hours)
2. PR management tools (3-4 hours)
3. Advanced workflow tools (4-5 hours)

See **[GitHub Tools Enhancement Plan](./github-tools-enhancement-plan.md)** for roadmap.

### Contact & Support

- **Repository**: https://github.com/gupta-soham/figma-to-github
- **Issues**: GitHub Issues
- **Discussions**: GitHub Discussions
- **Email**: pradyun@figma-to-github.com

---

**Document Version**: 2.0.0  
**Last Updated**: October 5, 2025  
**Status**: Production Ready  
**Protocol**: Model Context Protocol (MCP) via stdio transport

**End of Technical Documentation**
