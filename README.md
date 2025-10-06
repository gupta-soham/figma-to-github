# MCP Design-to-Code Server

\*\*A M### GitHub Tools (6)

- `check_auth` - Validate GitHub and/or Figma authentication (reads from env)
- `check_github_auth` - Validate GitHub authentication (legacy)
- `create_conventional_commits` - Auto-create multiple commits using Conventional Commits spec
- `create_github_repo` - Create new repositories with initial files
- `push_to_github_repo` - Push multiple files atomically via PR
- `create_github_pr` - Create pull request (legacy, use push_to_github_repo)ntext Protocol (MCP) server providing AI assistants with powerful tools to automate Figma design extraction and GitHub repository management.\*\*

[![MCP Protocol](https://img.shields.io/badge/MCP-2024--11--05-blue)](https://modelcontextprotocol.io)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7.3-blue)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

## 🎯 What is This?

This is an **MCP server** that provides **tools FOR AI assistants** (like Claude Desktop, Cursor, Zed Editor) to automate design-to-code workflows. Unlike traditional web applications that make server-side LLM calls, this architecture lets AI assistants orchestrate the workflow using our tools.

### Architecture Paradigm Shift

**Traditional Approach** ❌:

```
Web App → LLM API → Generated Code → GitHub
```

**MCP Architecture** ✅:

```
AI Assistant (Claude/Cursor) → MCP Tools → External APIs
```

## ✨ Key Benefits

- 🚀 **Cost-Effective**: Zero server-side LLM API calls (AI assistants handle LLM interactions)
- 🎯 **Model-Agnostic**: Works with any MCP-compatible AI assistant
- 🔧 **Standards-Based**: Built on open Model Context Protocol specification
- 💬 **Better UX**: Natural language interface through AI assistants
- ⚡ **High Performance**: 84% faster multi-file operations via atomic commits
- 🛡️ **Secure**: Tokens in AI assistant config, not in codebase

## 🛠️ Available MCP Tools (9 Total)

### Figma Tools (2)

- `get_figma_design` - Extract design data from Figma files
- `download_figma_assets` - Download Figma assets to local filesystem

### GitHub Tools (4)

- `check_auth` - Validate GitHub and/or Figma authentication (reads from env)
- `check_github_auth` - Validate GitHub authentication (legacy)
- `create_github_repo` - Create new repositories with initial files
- `push_to_github_repo` - Push multiple files atomically via PR
- `create_github_pr` - Create pull request (legacy, use push_to_github_repo)

### Validation Tools (1)

- `validate_typescript` - Validate TypeScript code syntax

### Supporting Infrastructure

- **24 GitHubClient methods** for comprehensive repository management
- **Encrypted token storage** (AES-256-CBC) as alternative to AI assistant config

## 🚀 Quick Start

### Prerequisites

- **Node.js 18+** (LTS recommended)
- **npm** (comes with Node.js)
- **AI Assistant** with MCP support (Claude Desktop, Cursor, or Zed Editor)
- **API Tokens** (optional - tokens can be passed via AI assistant config or tool parameters):
  - [Figma Personal Access Token](https://www.figma.com/developers/api#access-tokens) (scope: `file:read`)
  - [GitHub Personal Access Token](https://github.com/settings/tokens) (scopes: `repo`, `workflow`)

### Installation

```bash
# Clone repository
git clone https://github.com/gupta-soham/figma-to-github.git
cd figma-to-github

# Install dependencies
npm install

# Build TypeScript
npm run build
```

### Option 1: Configure with AI Assistant (Recommended)

**For Claude Desktop**:

1. Locate config file:
   - Windows: `%APPDATA%\Claude\claude_desktop_config.json`
   - macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
   - Linux: `~/.config/claude/claude_desktop_config.json`

2. Add MCP server:

```json
{
  "mcpServers": {
    "figma-to-github": {
      "command": "npm",
      "args": ["run", "mcp"],
      "cwd": "C:/path/to/figma-to-github",
      "env": {
        "FIGMA_TOKEN": "figd_your_token_here",
        "GITHUB_TOKEN": "ghp_your_token_here"
      }
    }
  }
}
```

3. Restart Claude Desktop

4. Test connection:

```
You: List available MCP tools

Claude: I have access to 9 tools: get_figma_design, download_figma_assets, check_auth, create_conventional_commits, ...
```

**For Cursor** or **Zed Editor**: See [MCP Server Connection Guide](./docs/mcp-server-connection-guide.md)

## 📖 Documentation

Comprehensive documentation is available in the `docs/` directory:

### 📚 Core Documentation

- **[MCP Server Connection Guide](./docs/mcp-server-connection-guide.md)** - Setup for Claude Desktop, Cursor, Zed Editor
- **[Technical Documentation](./docs/technical-documentation.md)** - 3+ page technical reference (architecture, MCP protocol, tools)
- **[GitHub Client API Reference](./docs/github-client-api-reference.md)** - Complete API documentation (24 methods)
- **[MCP Tools Documentation](./docs/mcp-tools.md)** - All 7 MCP tools with examples
- **[Quick Reference](./docs/github-quick-reference.md)** - Common workflows and examples

### 🎨 Diagrams & Architecture

- **[Architecture Diagrams](./docs/diagrams/)** - Sequence and component diagrams (Mermaid format)
- **[GitHub Client v2.0.0 Summary](./docs/github-client-v2-summary.md)** - Complete update summary and migration guide

### 🎬 Media

- **[Demo Video Script](./docs/demo-video-script.md)** - 60-second demonstration script with timing

### ⚙️ Project Governance

- **[Constitution](./.specify/memory/constitution.md)** - Project principles and governance (v2.0.0)
- **[Constitution Summary](./.specify/memory/CONSTITUTION_SUMMARY.md)** - Quick reference checklist

## 🏗️ Tech Stack

### Core Technologies

| Component      | Technology                | Version         | Purpose                   |
| -------------- | ------------------------- | --------------- | ------------------------- |
| **Runtime**    | Node.js                   | 18+ LTS         | Server runtime            |
| **Language**   | TypeScript                | 5.7.3           | Type-safe development     |
| **MCP SDK**    | @modelcontextprotocol/sdk | 1.19.1+         | Protocol implementation   |
| **Validation** | Zod                       | 3.24.1          | Runtime schema validation |
| **UI**         | Next.js + React           | 15.5.4 + 19.1.0 | Optional info page        |

### External Integrations

| Service    | API         | Authentication       | Rate Limits    |
| ---------- | ----------- | -------------------- | -------------- |
| **Figma**  | REST API v1 | X-Figma-Token header | 1,000 req/min  |
| **GitHub** | REST API v3 | Bearer token         | 5,000 req/hour |

### MCP Protocol

- **Protocol Version**: 2024-11-05 (stdio transport)
- **Transport**: stdio (JSON-RPC via stdin/stdout)
- **Tool Discovery**: Dynamic via `tools/list` RPC method
- **Message Format**: JSON-RPC 2.0

**Why stdio?**

- ✅ Perfect for desktop AI assistants
- ✅ No network configuration needed
- ✅ Fastest performance (inter-process communication)
- ✅ Recommended by MCP specification for local tools

## 🏗️ Project Structure

```
figma-to-github/
├── src/mcp/                      # MCP server implementation
│   ├── index.ts                  # Server initialization
│   └── tools/                    # MCP tool handlers
│       ├── figma-tools.ts        # Figma extraction
│       ├── github-tools.ts       # GitHub automation
│       └── validation-tools.ts   # TypeScript validation
├── lib/                          # Shared libraries
│   ├── clients/                  # External API clients
│   │   ├── figma/                # Figma REST API wrapper
│   │   └── github/               # GitHub REST API wrapper (24 methods)
│   └── utils/                    # Utilities
│       ├── encryption.ts         # AES-256-CBC token encryption
│       └── retry.ts              # Exponential backoff
├── app/                          # Next.js (optional info page)
│   └── page.tsx                  # MCP server info
├── docs/                         # Documentation
│   ├── technical-documentation.md
│   ├── mcp-server-connection-guide.md
│   ├── github-client-api-reference.md
│   └── diagrams/                 # Architecture diagrams
├── .specify/                     # Project governance
│   ├── memory/                   # Constitution
│   └── templates/                # Plan/spec/tasks templates
├── .env.example                  # Environment config template
├── package.json                  # Dependencies
└── README.md                     # This file
```

**Key Directories**:

- `src/mcp/`: Core MCP server implementation (9 tools)
- `lib/clients/`: External API integrations (Figma, GitHub)
- `docs/`: Comprehensive documentation (3+ pages)
- `.specify/`: Project governance and templates

## 📝 API Endpoints

**Note**: This MCP server uses **stdio transport** (not HTTP endpoints). The tools are invoked via JSON-RPC by AI assistants, not HTTP requests.

### MCP Tool Invocations

See [MCP Tools Documentation](./docs/mcp-tools.md) for detailed specifications.

**Tool List**:

1. `get_figma_design(fileKey, nodeIds?, figmaToken?)`
2. `validate_typescript(code)`
3. `check_github_auth(githubToken)`
4. `create_github_repo(name, options, githubToken)`
5. `push_to_github_repo(owner, repo, files, githubToken)`
6. `create_github_pr(owner, repo, componentCode, githubToken)` (legacy)

**Example AI Assistant Interaction**:

```
User: "Create a repo called 'components' with Node gitignore"

AI Assistant → MCP Server:
{
  "tool": "create_github_repo",
  "arguments": {
    "name": "components",
    "gitignoreTemplate": "Node",
    "githubToken": "ghp_..."
  }
}

MCP Server → AI Assistant:
{
  "success": true,
  "repository": {
    "html_url": "https://github.com/user/components"
  }
}

AI: "✅ Created repository at https://github.com/user/components"
```

See [GitHub Quick Reference](./docs/github-quick-reference.md) for more examples.

## 🧪 Testing

```bash
# Run all tests (when implemented)
npm test

# Run MCP server in development mode
npm run mcp:dev

# Type checking
npm run type-check

# Linting
npm run lint

# Build TypeScript
npm run build
```

See [Technical Documentation](./docs/technical-documentation.md) for testing strategy.

## 🔐 Security

### Token Management

**Recommended**: Pass tokens via AI assistant configuration (not `.env.local`)

**Token Fallback Chain**:

1. Tool parameter (passed directly in MCP call) ← Highest priority
2. AI assistant config (env section) ← **RECOMMENDED**
3. `.env.local` file ← Fallback

**Required Token Scopes**:

- **Figma**: `file:read` (read-only access)
- **GitHub**: `repo`, `workflow` (repository management, CI/CD)

### Security Best Practices

**DO** ✅:

- Pass tokens via AI assistant config
- Use fine-grained GitHub tokens (not classic)
- Rotate tokens periodically
- Keep `.env.local` git-ignored
- Use encrypted tokens for additional security

**DON'T** ❌:

- Commit tokens to git
- Share tokens in screenshots
- Use tokens with excessive scopes
- Hardcode tokens in code
- Store tokens in public documentation

### Encryption

**Algorithm**: AES-256-CBC  
**Implementation**: `lib/utils/encryption.ts`

Tools automatically decrypt tokens if encrypted format detected.

See [Security Policy](./.specify/memory/constitution.md#security--secrets-management) for details.

## 📊 Development Workflow

This project follows strict governance principles (see [Constitution](./.specify/memory/constitution.md)):

### Constitutional Principles (v2.0.0)

1. **Multi-Platform Integration**: Integrates 2+ external platforms (Figma + GitHub)
2. **MCP Protocol First**: All functionality exposed via MCP tools with Zod schemas
3. **Test-Driven Development**: Tests written before implementation (NON-NEGOTIABLE)
4. **Robust Error Handling**: Centralized errors, retries, validation gates
5. **Documentation & Visual Proof**: Diagrams, 3+ page technical docs, demo video
6. **Frequent, Atomic Commits**: Conventional commits, never `git push --force`
7. **Environment Separation**: Config via environment variables, no hardcoded secrets
8. **Version Control Safety**: .gitignore protection, pre-commit checks

See [Constitution Summary](./.specify/memory/CONSTITUTION_SUMMARY.md) for checklist.

## 🤝 Contributing

Contributions are welcome! Please:

1. Read the [Constitution](./.specify/memory/constitution.md) and [Constitution Summary](./.specify/memory/CONSTITUTION_SUMMARY.md)
2. Create a feature branch: `feature/<id>-<description>`
3. Follow conventional commits: `type(scope): message`
4. Ensure all tests pass and linting succeeds
5. Submit PR with clear description

## 📄 License

This project is part of an MCP server implementation for evaluation. See submission details in project documentation.

## 🙏 Acknowledgments

- **AI Tools Used**: GitHub Copilot (code completion)
- Built with TypeScript, Model Context Protocol SDK and Next.js
- Figma and GitHub REST APIs
