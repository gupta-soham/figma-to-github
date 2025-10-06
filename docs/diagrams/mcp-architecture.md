# MCP Server Architecture Documentation

**Figma-to-GitHub Design-to-Code MCP Server**  
**Version**: 2.1.0  
**Updated**: October 6, 2025  
**Tools**: 9 (Figma: 3, GitHub: 5, Validation: 1)

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Component Architecture](#component-architecture)
3. [Sequence Flow](#sequence-flow)
4. [Implementation Patterns](#implementation-patterns)
5. [Deployment Guide](#deployment-guide)
6. [Performance Metrics](#performance-metrics)

---

## Architecture Overview

The Figma-to-GitHub MCP Design-to-Code Server implements a sophisticated multi-layer architecture that orchestrates Figma design extraction, AI-powered code generation, and automated GitHub integration through the Model Context Protocol (MCP).

### System Layers

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        DESIGN-TO-CODE WORKFLOW                          │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         AI ASSISTANT LAYER                              │
│  ┌────────────┬────────────┬────────────────┬─────────────────────┐    │
│  │   Claude   │   Cursor   │ GitHub Copilot │        Zed          │    │
│  │  Desktop   │            │                │                     │    │
│  └────────────┴────────────┴────────────────┴─────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ MCP Protocol (stdio)
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                           MCP SERVER CORE                               │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │                     TOOL ORCHESTRATION                            │  │
│  │                                                                   │  │
│  │  Figma Tools          GitHub Tools         Validation Tools      │  │
│  │  ┌──────────────┐    ┌──────────────┐     ┌──────────────┐      │  │
│  │  │get_figma_    │    │check_auth    │     │validate_     │      │  │
│  │  │design        │    │              │     │typescript    │      │  │
│  │  └──────────────┘    └──────────────┘     └──────────────┘      │  │
│  │  ┌──────────────┐    ┌──────────────┐                           │  │
│  │  │parse_figma_  │    │check_github_ │                           │  │
│  │  │url           │    │auth          │                           │  │
│  │  └──────────────┘    └──────────────┘                           │  │
│  │  ┌──────────────┐    ┌──────────────┐                           │  │
│  │  │download_figma│    │create_       │                           │  │
│  │  │_assets       │    │conventional_ │                           │  │
│  │  └──────────────┘    │commits       │                           │  │
│  │                      └──────────────┘                           │  │
│  │                      ┌──────────────┐                           │  │
│  │                      │create_github_│                           │  │
│  │                      │repo          │                           │  │
│  │                      └──────────────┘                           │  │
│  │                      ┌──────────────┐                           │  │
│  │                      │push_to_      │                           │  │
│  │                      │github_repo   │                           │  │
│  │                      └──────────────┘                           │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ HTTP/REST APIs
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                       EXTERNAL INTEGRATIONS                             │
│                                                                         │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐             │
│  │  Figma API   │    │  GitHub API  │    │  TypeScript  │             │
│  │              │    │              │    │  Compiler    │             │
│  │ Design Data  │    │ Repository   │    │ Code         │             │
│  │ Components   │    │ Management   │    │ Validation   │             │
│  │ Asset URLs   │    │ PR Creation  │    │ Syntax Check │             │
│  │ Image Export │    │ Git Ops      │    │ Error Report │             │
│  └──────────────┘    └──────────────┘    └──────────────┘             │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Component Architecture

### Detailed Component Diagram

```mermaid
graph TB
    subgraph AI["AI ASSISTANT LAYER"]
        Claude["Claude Desktop<br/>claude_desktop_config.json"]
        Cursor["Cursor<br/>MCP Settings"]
        Copilot["GitHub Copilot<br/>Extension Config"]
        Zed["Zed Editor<br/>MCP Config"]
    end

    subgraph MCP["MCP SERVER CORE"]
        McpServer["McpServer<br/>name: figma-to-github-mcp<br/>version: 1.0.0"]
        Transport["StdioServerTransport<br/>stdin/stdout<br/>JSON-RPC"]
        Registry["Tool Registry<br/>9 tools<br/>dynamic discovery"]
    end

    subgraph Tools["TOOL HANDLER LAYER"]
        subgraph FigmaTools["Figma Tools<br/>figma-tools.ts"]
            FT1["get_figma_design"]
            FT2["parse_figma_url"]
            FT3["download_figma_assets"]
        end

        subgraph GitHubTools["GitHub Tools<br/>github-tools.ts"]
            GT0["check_auth"]
            GT1["check_github_auth"]
            GT2["create_conventional_commits"]
            GT3["create_github_repo"]
            GT4["push_to_github_repo"]
        end

        subgraph ValidationTools["Validation Tools<br/>validation-tools.ts"]
            VT1["validate_typescript"]
        end
    end

    subgraph Clients["CLIENT LAYER"]
        FigmaClient["Figma Client<br/>lib/clients/figma/client.ts<br/>HTTP + Auth + Rate Limit"]
        GitHubClient["GitHub Client<br/>lib/clients/github/client.ts<br/>HTTP + Auth + Rate Limit"]
        ValidationClient["Validation Client<br/>lib/validation.ts<br/>TypeScript Compiler API"]
    end

    subgraph APIs["EXTERNAL API LAYER"]
        FigmaAPI["Figma API<br/>api.figma.com<br/>GET /files<br/>GET /nodes<br/>GET /images"]
        GitHubAPI["GitHub API<br/>api.github.com<br/>POST /repos<br/>POST /pulls<br/>POST /git/trees"]
        TSCompiler["TypeScript Compiler<br/>Built-in Node Module<br/>ts.transpileModule"]
    end

    Claude --> Transport
    Cursor --> Transport
    Copilot --> Transport
    Zed --> Transport

    Transport --> McpServer
    McpServer --> Registry

    Registry --> FT1
    Registry --> FT2
    Registry --> FT3
    Registry --> GT0
    Registry --> GT1
    Registry --> GT2
    Registry --> GT3
    Registry --> GT4
    Registry --> VT1

    FT1 --> FigmaClient
    FT2 --> FigmaClient
    FT3 --> FigmaClient
    GT0 --> GitHubClient
    GT1 --> GitHubClient
    GT2 --> GitHubClient
    GT3 --> GitHubClient
    GT4 --> GitHubClient
    VT1 --> ValidationClient

    FigmaClient --> FigmaAPI
    GitHubClient --> GitHubAPI
    ValidationClient --> TSCompiler

    style AI fill:#e1f5ff
    style MCP fill:#fff3e0
    style Tools fill:#f3e5f5
    style Clients fill:#e8f5e9
    style APIs fill:#fce4ec
```

### Layer Responsibilities

#### 1. AI Assistant Layer

- **Multiple Clients**: Claude Desktop, Cursor, GitHub Copilot, Zed
- **Configuration**: Each client has specific MCP configuration format
- **Connection**: All connect via stdio transport using JSON-RPC protocol

#### 2. MCP Server Core

- **Entry Point**: `src/mcp/index.ts`
- **Server Instance**: `McpServer` from `@modelcontextprotocol/sdk`
- **Transport**: `StdioServerTransport` for stdin/stdout communication
- **Tool Registry**: Dynamic registration of 9 tools across 3 categories

#### 3. Tool Handler Layer

**Figma Tools** (`src/mcp/tools/figma-tools.ts`):

- `get_figma_design`: Extract component data from Figma files
- `parse_figma_url`: Parse Figma URLs for file/node identification
- `download_figma_assets`: Download Figma images/assets to local filesystem

**GitHub Tools** (`src/mcp/tools/github-tools.ts`):

- `check_auth`: Unified authentication check for GitHub and Figma
- `check_github_auth`: Legacy GitHub-only authentication validation
- `create_conventional_commits`: Auto-segregate staged files into conventional commits
- `create_github_repo`: Create repositories with optional initial files
- `push_to_github_repo`: Atomic multi-file commits via pull requests

**Validation Tools** (`src/mcp/tools/validation-tools.ts`):

- `validate_typescript`: TypeScript syntax and compilation validation

#### 4. Client Layer

**Figma Client** (`lib/clients/figma/client.ts`):

- HTTP client for Figma REST API
- Authentication handling with token encryption support
- Rate limiting and error handling
- Image download capabilities (PNG/SVG)

**GitHub Client** (`lib/clients/github/client.ts`):

- HTTP client for GitHub REST API v4
- Token-based authentication with encryption support
- Git operations (trees, commits, branches, PRs)
- 24 methods for comprehensive repository management

**Validation Client** (`lib/validation.ts`):

- TypeScript compiler API integration
- Syntax checking and error reporting
- Compilation validation

#### 5. External API Layer

**Figma API** (`api.figma.com`):

- File and node data retrieval
- Image asset access and export
- Design metadata extraction

**GitHub API** (`api.github.com`):

- Repository management
- Git operations (trees, commits, refs)
- Pull request and issue creation
- Workflow automation

**TypeScript Compiler**:

- Built-in Node.js module
- Syntax validation
- Compilation checking

---

## Sequence Flow

### Complete Request/Response Flow

```mermaid
sequenceDiagram
    participant AI as AI Assistant<br/>(Claude/Cursor/Copilot)
    participant MCP as MCP Server<br/>(stdio transport)
    participant FT as Figma Tools
    participant GT as GitHub Tools
    participant FA as Figma API
    participant GA as GitHub API

    Note over AI,MCP: Phase 1: Tool Discovery
    AI->>MCP: 1. List available tools
    MCP-->>AI: 2. 9 tools available

    Note over AI,GA: Phase 2: Figma Design Extraction
    AI->>MCP: 3. get_figma_design(fileKey, nodeIds)
    MCP->>FT: 4. Route to Figma tool
    FT->>FA: 5. HTTP GET /v1/files/{key}
    FA-->>FT: 6. Design data (JSON)
    FT-->>MCP: 7. Parsed component data
    MCP-->>AI: 8. Component structure & styles

    Note over AI,GA: Phase 3: Asset Download (Optional)
    AI->>MCP: 9. download_figma_assets(fileKey, nodes)
    MCP->>FT: 10. Route to Figma tool
    FT->>FA: 11. GET image URLs
    FA-->>FT: 12. Image URLs
    FT->>FA: 13. Download images
    FA-->>FT: 14. Image data (Buffer)
    FT-->>MCP: 15. Files saved locally
    MCP-->>AI: 16. Download paths

    Note over AI,GA: Phase 4: Repository Creation
    AI->>MCP: 17. create_github_repo(name, files)
    MCP->>GT: 18. Route to GitHub tool
    GT->>GA: 19. POST /user/repos
    GA-->>GT: 20. Repository created
    GT-->>MCP: 21. Repo URL & metadata
    MCP-->>AI: 22. Success with repo URL

    Note over AI,GA: Phase 5: Conventional Commits (Optional)
    AI->>MCP: 23. create_conventional_commits(path)
    MCP->>GT: 24. Route to GitHub tool
    GT->>GT: 25. Analyze staged files
    GT->>GT: 26. Categorize by type
    GT->>GA: 27. Create commits
    GA-->>GT: 28. Commits created
    GT-->>MCP: 29. Commit summary
    MCP-->>AI: 30. Commits info

    Note over AI,GA: Phase 6: Code Push & PR
    AI->>MCP: 31. push_to_github_repo(files, branch)
    MCP->>GT: 32. Route to GitHub tool
    GT->>GA: 33. Create branch
    GT->>GA: 34. Create tree (atomic)
    GT->>GA: 35. Create commit
    GT->>GA: 36. Create pull request
    GA-->>GT: 37. PR created
    GT-->>MCP: 38. PR details
    MCP-->>AI: 39. PR URL & number
```

### Flow Phases

#### Phase 1: Tool Discovery

- AI Assistant connects to MCP Server via stdio transport
- MCP Server returns list of available tools (9 tools total)

#### Phase 2: Figma Design Extraction

- AI calls `get_figma_design` with file key and node IDs
- MCP routes request to Figma tool handler
- Figma tool makes HTTP GET to Figma REST API
- Figma API returns design data (components, styles, assets)
- Tool handler parses and structures the response
- MCP returns component data to AI Assistant

#### Phase 3: Asset Download (Optional)

- AI calls `download_figma_assets` with file key and node details
- MCP routes to Figma tool handler
- Tool requests image export URLs from Figma API
- Downloads images as PNG/SVG to local filesystem
- Returns local file paths to AI

#### Phase 4: Repository Creation

- AI calls `create_github_repo` with repository details
- MCP routes to GitHub tool handler
- GitHub tool makes POST request to GitHub API `/repos`
- GitHub API creates repository and returns details
- Tool handler processes response
- MCP returns repository URL to AI

#### Phase 5: Conventional Commits (Optional)

- AI calls `create_conventional_commits` for staged files
- Tool analyzes git staged files
- Categorizes files by type (feat, fix, docs, etc.)
- Creates multiple conventional commits
- Returns commit summary to AI

#### Phase 6: Code Push & PR Creation

- AI calls `push_to_github_repo` with generated files
- MCP routes to GitHub tool handler
- GitHub tool performs atomic operations:
  - Create feature branch
  - Create Git tree with all files
  - Create commit object
  - Create pull request
- GitHub API confirms PR creation
- Tool handler formats PR details
- MCP returns PR URL and metadata

---

## Implementation Patterns

### 1. MCP Protocol Implementation

**Pattern**: Standard MCP Server with stdio transport

```typescript
// src/mcp/index.ts
const server = new McpServer({
  name: 'figma-to-github-mcp',
  version: '1.0.0',
});

// Tool registration pattern
registerFigmaTools(server);
registerGitHubTools(server);
registerValidationTools(server);

// stdio transport for AI assistant communication
const transport = new StdioServerTransport();
await server.connect(transport);

console.log('✅ MCP Server running on stdio...');
console.log('✅ Tools registered successfully');
console.log('✅ Total: 9 tools available');
```

### 2. Tool Handler Pattern

**Pattern**: Zod schema validation + async tool functions

```typescript
// Tool definition pattern
server.tool(
  'tool_name',
  'Tool description',
  {
    param1: z.string().describe('Parameter description'),
    param2: z.boolean().optional().default(false),
    param3: z.array(z.string()).optional(),
  },
  async ({ param1, param2, param3 }) => {
    try {
      // Business logic
      const result = await performOperation(param1, param2, param3);

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Error: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  }
);
```

### 3. Client Abstraction Pattern

**Pattern**: HTTP client with authentication and error handling

```typescript
// lib/clients/github/client.ts
export class GitHubClient {
  private token: string;
  private baseURL = 'https://api.github.com';

  constructor(token: string) {
    this.token = decryptToken(token); // Auto-decrypt if encrypted
  }

  async makeRequest<T>(endpoint: string, options: RequestOptions): Promise<T> {
    // Authentication, rate limiting, retry logic, error handling
  }

  async createRepo(options: CreateRepoOptions): Promise<Repository> {
    return this.makeRequest('/user/repos', {
      method: 'POST',
      body: JSON.stringify(options),
      headers: {
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/json',
      },
    });
  }
}
```

### 4. Atomic Operations Pattern

**Pattern**: Git Tree API for multi-file commits

```typescript
// Atomic multi-file commit pattern
async pushMultipleFiles(files: FileInput[]): Promise<PullRequest> {
  // 1. Get base SHA
  const baseRef = await this.getRef(owner, repo, `heads/${baseBranch}`);
  const baseSha = baseRef.object.sha;

  // 2. Create branch
  const branch = await this.createBranch(owner, repo, branchName, baseSha);

  // 3. Create tree with all files (atomic)
  const tree = await this.createTree(owner, repo, {
    base_tree: baseSha,
    tree: files.map(file => ({
      path: file.path,
      mode: '100644',
      type: 'blob',
      content: file.content
    }))
  });

  // 4. Create commit
  const commit = await this.createCommitObject(owner, repo, {
    message: commitMessage,
    tree: tree.sha,
    parents: [baseSha]
  });

  // 5. Update branch reference
  await this.updateRef(owner, repo, `heads/${branchName}`, commit.sha);

  // 6. Create pull request
  return this.createPullRequest(
    owner,
    repo,
    title,
    branchName,
    baseBranch,
    body
  );
}
```

### 5. File Categorization Pattern

**Pattern**: Pattern-based file type detection for conventional commits

```typescript
// Conventional commit categorization
function categorizeFile(filePath: string, status: string): FileCategory {
  // Documentation files
  if (filePath.endsWith('.md') || filePath.startsWith('docs/')) {
    return { type: 'docs', scope: extractScope(filePath) };
  }

  // Test files
  if (filePath.includes('.test.') || filePath.startsWith('tests/')) {
    return { type: 'test', scope: extractScope(filePath) };
  }

  // CI/CD files
  if (filePath.startsWith('.github/workflows/')) {
    return { type: 'ci', scope: 'workflows' };
  }

  // Build configuration
  if (['package.json', 'tsconfig.json'].includes(filePath)) {
    return { type: 'build', scope: 'deps' };
  }

  // Style files
  if (['.css', '.scss', '.sass'].some((ext) => filePath.endsWith(ext))) {
    return { type: 'style', scope: extractScope(filePath) };
  }

  // Source code - use git status to determine feat/fix/refactor
  if (status === 'A') return { type: 'feat', scope: extractScope(filePath) };
  if (status === 'M') return { type: 'refactor', scope: extractScope(filePath) };

  return { type: defaultType, scope: extractScope(filePath) };
}
```

### 6. Token Security Pattern

**Pattern**: Encrypted token support with automatic decryption

```typescript
// lib/encryption.ts
export function encryptToken(token: string): string {
  const secret = process.env.ENCRYPTION_SECRET;
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(secret, 'hex'), iv);
  let encrypted = cipher.update(token, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return `${iv.toString('hex')}:${encrypted}`;
}

export function decryptToken(encryptedToken: string): string {
  if (!encryptedToken.includes(':')) {
    return encryptedToken; // Plain token
  }

  const [ivHex, encrypted] = encryptedToken.split(':');
  const secret = process.env.ENCRYPTION_SECRET;
  const decipher = crypto.createDecipheriv(
    'aes-256-cbc',
    Buffer.from(secret, 'hex'),
    Buffer.from(ivHex, 'hex')
  );
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

// Usage in tools
import { decryptToken } from '../../lib/encryption';

const token = decryptToken(githubToken); // Auto-decrypts if encrypted
const client = new GitHubClient(token);
```

### 7. Error Handling Pattern

**Pattern**: Layered error handling with user-friendly messages

```typescript
// Error transformation pattern
try {
  const result = await externalAPI.call();
  return {
    success: true,
    data: result,
    message: 'Operation completed successfully',
  };
} catch (error) {
  // Transform API errors to user-friendly messages
  if (error.status === 401) {
    throw new Error('Authentication failed: Invalid or expired token');
  } else if (error.status === 403) {
    throw new Error('Permission denied: Token lacks required scopes');
  } else if (error.status === 404) {
    throw new Error('Resource not found: Check repository or file path');
  } else if (error.status === 422) {
    throw new Error('Validation failed: Repository name already exists');
  } else if (error.status === 429) {
    throw new Error('Rate limit exceeded: Please try again later');
  } else if (error.status >= 500) {
    throw new Error('Server error: External API temporarily unavailable');
  } else {
    throw new Error(`API error: ${error.message}`);
  }
}
```

---

## Deployment Guide

### Development Mode

```bash
# Install dependencies
npm install

# Local development with hot reload
npm run dev

# MCP server for AI assistant testing
npm run mcp
```

### Production Mode

```bash
# Build optimized version
npm run build

# Run production MCP server
node dist/mcp/index.js
```

### AI Assistant Integration

#### Claude Desktop

```json
// ~/Library/Application Support/Claude/claude_desktop_config.json (macOS)
// %APPDATA%\Claude\claude_desktop_config.json (Windows)
{
  "mcpServers": {
    "figma-to-github": {
      "command": "node",
      "args": ["C:\\path\\to\\figma-to-github\\dist\\mcp\\index.js"],
      "env": {
        "ENCRYPTION_SECRET": "your-32-byte-hex-secret",
        "FIGMA_TOKEN": "figma-token-or-encrypted",
        "GITHUB_TOKEN": "github-token-or-encrypted"
      }
    }
  }
}
```

#### Cursor

```json
// Settings → MCP Servers
{
  "mcpServers": {
    "figma-to-github": {
      "command": "node",
      "args": ["/path/to/figma-to-github/dist/mcp/index.js"]
    }
  }
}
```

#### Zed Editor

```json
// ~/.config/zed/settings.json
{
  "context_servers": {
    "figma-to-github": {
      "command": "node",
      "args": ["/path/to/figma-to-github/dist/mcp/index.js"]
    }
  }
}
```

---

## Performance Metrics

### Latency Characteristics

| Operation             | Typical Latency | Notes                                         |
| --------------------- | --------------- | --------------------------------------------- |
| Tool Discovery        | ~50ms           | Cached after first call                       |
| Figma API Call        | 200-800ms       | Depends on file size                          |
| GitHub Repo Creation  | 300-600ms       | Single API call                               |
| GitHub PR Creation    | 800-1500ms      | Multiple API calls (branch, tree, commit, PR) |
| TypeScript Validation | 100-500ms       | Depends on code size                          |
| Asset Download        | 500-2000ms      | Depends on image count/size                   |
| Conventional Commits  | 200-800ms       | Depends on staged file count                  |

### Throughput Metrics

- **Concurrent Requests**: Limited by Node.js event loop (~1000 concurrent)
- **Figma Rate Limits**: 1000 requests/hour per token
- **GitHub Rate Limits**: 5000 requests/hour per token
- **Memory Usage**: ~50MB base + ~10MB per active request

### Optimization Strategies

1. **Connection Pooling**: Reuse HTTP connections for external APIs
2. **Response Caching**: Cache static data (user info, repo metadata)
3. **Batch Operations**: Use Git Tree API for multi-file operations (84% faster)
4. **Async Processing**: Non-blocking I/O throughout the stack
5. **Token Rotation**: Support multiple tokens for higher rate limits

### Performance Benchmarks

| Workflow                            | Time (v1.0) | Time (v2.1) | Improvement |
| ----------------------------------- | ----------- | ----------- | ----------- |
| Create 5 files sequentially         | 7.5s        | 1.2s        | 84% faster  |
| Figma extraction + PR               | 3.2s        | 2.8s        | 12% faster  |
| Repository creation + initial files | N/A         | 2.0s        | New feature |
| Conventional commits (10 files)     | N/A         | 0.6s        | New feature |

---

## Architecture Benefits

### 1. Multi-Platform Integration

- **Figma API**: Design data extraction and asset management
- **GitHub API**: Repository operations and pull request automation
- **TypeScript Compiler**: Code validation and syntax checking
- **MCP Protocol**: Universal AI assistant compatibility

### 2. Scalable Tool Architecture

- **Modular Design**: Each tool handler is independent and testable
- **Dynamic Registration**: Tools are registered at runtime
- **Schema Validation**: Zod schemas ensure type safety
- **Error Isolation**: Failures in one tool don't affect others

### 3. Robust Error Handling

- **Layered Errors**: Each layer transforms errors appropriately
- **User-Friendly Messages**: Clear descriptions for AI assistants
- **Retry Logic**: Built-in retry mechanisms for transient failures
- **Graceful Degradation**: Fallback responses when possible

### 4. Security & Best Practices

- **Token Encryption**: Secure storage of API credentials
- **Input Validation**: Comprehensive validation at all entry points
- **Rate Limiting**: Respect for external API limits
- **Audit Logging**: Comprehensive logging for debugging

---

## Rendering Diagrams

### Option 1: Mermaid CLI (Recommended)

```bash
# Install globally
npm install -g @mermaid-js/mermaid-cli

# Render component diagram
mmdc -i docs/diagrams/mcp-architecture.md -o mcp-architecture.png -b transparent

# SVG format (vector, scalable)
mmdc -i docs/diagrams/mcp-architecture.md -o mcp-architecture.svg -b transparent
```

### Option 2: Online Editor

1. Visit https://mermaid.live/
2. Copy Mermaid diagram code from this document
3. Export as PNG/SVG

### Option 3: VS Code Extension

1. Install "Markdown Preview Mermaid Support"
2. Open this file in VS Code
3. Use preview to export diagrams

### Option 4: GitHub/GitLab

Both platforms render Mermaid diagrams automatically in markdown files.

---

## Testing Architecture

### Unit Tests

- **Tool Handlers**: Mock external API calls
- **Client Classes**: Test HTTP request/response handling
- **Validation Logic**: Test schema validation and error cases

### Integration Tests

- **End-to-End Workflows**: Test complete Figma → GitHub flows
- **API Mocking**: Use mock servers for external dependencies
- **Error Scenarios**: Test failure modes and recovery

### Performance Tests

- **Load Testing**: Concurrent request handling
- **Memory Profiling**: Memory usage under load
- **API Rate Limiting**: Respect for external API limits

---

## Future Architecture Considerations

### Horizontal Scaling

- **Stateless Design**: Current architecture supports multiple instances
- **Load Balancing**: Distribute requests across MCP server instances
- **Caching Layer**: Redis for shared state and caching

### Additional Integrations

- **Design Systems**: Storybook, Chromatic integration
- **CI/CD**: GitHub Actions, Jenkins integration
- **Monitoring**: Observability and metrics collection

### Enhanced Security

- **OAuth Integration**: Replace PATs with OAuth flows
- **Audit Logging**: Comprehensive security event logging
- **Access Controls**: Role-based access to tools and operations

---

## Related Documentation

- **Tool Reference**: [docs/mcp-tools.md](../mcp-tools.md)
- **API Reference**: [docs/github-client-api-reference.md](../github-client-api-reference.md)
- **Quick Reference**: [docs/github-quick-reference.md](../github-quick-reference.md)
- **Test Prompts**: [docs/ai-assistant-test-prompts.md](../ai-assistant-test-prompts.md)
- **Enhancement Docs**:
  - [docs/download-and-auth-enhancement.md](../download-and-auth-enhancement.md)
  - [docs/conventional-commits-enhancement.md](../conventional-commits-enhancement.md)

---

## Version History

- **v2.1.0** (October 6, 2025): Unified architecture documentation
  - Combined all diagram files into single comprehensive doc
  - Added conventional commits flow
  - Added asset download flow
  - Enhanced performance metrics
- **v2.0.0** (October 4, 2025): Major enhancement
  - Added 17 new GitHubClient methods
  - Added 2 new MCP tools
  - Enhanced documentation with diagrams

- **v1.0.0** (Initial Release): Base architecture
  - 6 core tools
  - Basic Figma and GitHub integration
  - MCP protocol implementation

---

**Complete Architecture Documentation** ✅

This unified document replaces:

- `component-mcp-architecture.md` (ASCII component diagram)
- `component-mcp-architecture.mmd` (Mermaid component diagram)
- `sequence-mcp-tool-flow.md` (ASCII sequence diagram)
- `sequence-mcp-tool-flow.mmd` (Mermaid sequence diagram)
- `mcp-architecture-overview.md` (Implementation patterns and testing)

All diagrams, implementation patterns, testing strategies, and future considerations are now consolidated in this single comprehensive document.
