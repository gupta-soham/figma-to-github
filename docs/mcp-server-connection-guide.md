# MCP Server Connection Guide

Complete guide for connecting AI assistants to the Figma-to-GitHub MCP server.

## 📡 Transport Protocol: STDIO (Not SSE)

**IMPORTANT**: This MCP server uses **stdio transport** for local development, NOT Server-Sent Events (SSE) or HTTP.

### What is STDIO Transport?

- **stdio** = Standard Input/Output
- AI assistant launches MCP server as a **subprocess**
- Communication via **JSON-RPC** over stdin/stdout
- **No web server needed** for local development
- Perfect for desktop AI assistants (Claude Desktop, Cursor, Zed)

### STDIO vs HTTP/SSE

| Feature         | STDIO (Our Setup) | HTTP/SSE          |
| --------------- | ----------------- | ----------------- |
| **Use Case**    | Local development | Remote servers    |
| **Connection**  | Subprocess        | Network HTTP      |
| **Performance** | Very fast (IPC)   | Network latency   |
| **Security**    | Process-level     | Requires auth     |
| **Best For**    | Desktop AI tools  | Cloud deployments |

**Bottom Line**: For local AI assistants, stdio is the **correct and recommended** transport method.

---

## 🔑 Token Management

### Recommended Approach: AI Assistant Config

**Why?**

- ✅ Tokens stay in AI assistant (not committed to git)
- ✅ Separate credentials per project
- ✅ Easy to update without code changes
- ✅ Most secure option

**Token Fallback Chain**:

```
1. AI assistant config (env section) ← RECOMMENDED
2. .env.local file                  ← Alternative
3. MOCK_MODE=true                   ← No tokens needed
```

### Required Tokens

For real API calls (MOCK_MODE=false):

| Token          | Purpose            | Get It From                                        |
| -------------- | ------------------ | -------------------------------------------------- |
| `FIGMA_TOKEN`  | Read Figma designs | https://www.figma.com/developers/api#access-tokens |
| `GITHUB_TOKEN` | Create repos/PRs   | https://github.com/settings/tokens                 |

**GitHub Token Scopes**:

- `repo` (full repository access)
- `workflow` (trigger GitHub Actions)

**Figma Token Scopes**:

- `file:read` (read design files)

---

## 🖥️ Claude Desktop Setup

### 1. Locate Config File

**Windows**:

```
%APPDATA%\Claude\claude_desktop_config.json
```

**macOS**:

```
~/Library/Application Support/Claude/claude_desktop_config.json
```

**Linux**:

```
~/.config/claude/claude_desktop_config.json
```

### 2. Add MCP Server Config

Edit `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "figma-to-github": {
      "command": "npm",
      "args": ["run", "mcp"],
      "cwd": "/absolute/path/to/figma-to-github",
      "env": {
        "FIGMA_TOKEN": "figd_your_figma_token_here",
        "GITHUB_TOKEN": "ghp_your_github_token_here"
      }
    }
  }
}
```

**Important**:

- Replace `/absolute/path/to/figma-to-github` with actual path
- Windows: Use forward slashes or escaped backslashes
  - `C:/Users/soham/Videos/figma-to-github` ✅
  - `C:\\Users\\soham\\Videos\\figma-to-github` ✅
  - `C:\Users\soham\Videos\figma-to-github` ❌
- Replace token placeholders with real tokens

### 3. Testing Mode (No Tokens)

For testing without real APIs:

```json
{
  "mcpServers": {
    "figma-to-github": {
      "command": "npm",
      "args": ["run", "mcp"],
      "cwd": "/absolute/path/to/figma-to-github",
      "env": {
        "MOCK_MODE": "true"
      }
    }
  }
}
```

### 4. Restart Claude Desktop

- Close Claude Desktop completely
- Reopen Claude Desktop
- Server will auto-start on first tool use

### 5. Verify Connection

In Claude Desktop:

```
You: List available MCP tools

Claude: I have access to these tools:
- get_figma_design
- validate_typescript
- check_github_auth
- create_github_pr
- create_github_repo
- push_to_github_repo
```

### 6. Test a Tool

```
You: Check my GitHub authentication status

Claude: [Uses check_github_auth tool]
✅ Authenticated as: username
```

---

## 🎯 Cursor Setup

### 1. Open Cursor Settings

- Settings → Extensions → MCP
- Or: `Ctrl+,` (Windows/Linux), `Cmd+,` (macOS)

### 2. Add MCP Server

Click "Add MCP Server" and configure:

**Name**: `figma-to-github`

**Command**: `npm`

**Args**: `["run", "mcp"]`

**Working Directory**: `/absolute/path/to/figma-to-github`

**Environment Variables**:

```json
{
  "FIGMA_TOKEN": "figd_your_token",
  "GITHUB_TOKEN": "ghp_your_token"
}
```

### 3. Alternative: Manual Config

Edit Cursor's settings.json:

```json
{
  "mcp.servers": {
    "figma-to-github": {
      "command": "npm",
      "args": ["run", "mcp"],
      "cwd": "/absolute/path/to/figma-to-github",
      "env": {
        "FIGMA_TOKEN": "figd_your_token",
        "GITHUB_TOKEN": "ghp_your_token"
      }
    }
  }
}
```

### 4. Restart Cursor

- Close all Cursor windows
- Reopen Cursor
- MCP server will auto-start

---

## ⚡ Zed Editor Setup

### 1. Locate Config File

```
~/.config/zed/settings.json
```

### 2. Add Context Server

```json
{
  "context_servers": {
    "figma-to-github": {
      "command": "npm",
      "args": ["run", "mcp"],
      "cwd": "/absolute/path/to/figma-to-github",
      "env": {
        "FIGMA_TOKEN": "figd_your_token",
        "GITHUB_TOKEN": "ghp_your_token"
      }
    }
  }
}
```

### 3. Restart Zed

```bash
# Kill all Zed processes
pkill -9 zed

# Restart Zed
zed
```

---

## 🐙 GitHub Copilot Setup (Future)

**Status**: MCP support coming soon to GitHub Copilot

Expected configuration format:

```json
{
  "github.copilot.mcp.servers": {
    "figma-to-github": {
      "command": "npm",
      "args": ["run", "mcp"],
      "cwd": "/absolute/path/to/figma-to-github",
      "env": {
        "FIGMA_TOKEN": "figd_your_token",
        "GITHUB_TOKEN": "ghp_your_token"
      }
    }
  }
}
```

---

## 🔧 Troubleshooting

### Server Not Starting

**Symptom**: AI assistant can't find MCP tools

**Solutions**:

1. Check `cwd` path is absolute and correct
2. Verify npm is in PATH: `npm --version`
3. Check server dependencies: `npm install`
4. Test server manually: `npm run mcp`
5. Check logs in AI assistant (Claude: Help → View Logs)

### Token Authentication Failed

**Symptom**: Tools return "Unauthorized" or "Invalid token"

**Solutions**:

1. Verify token format:
   - Figma: starts with `figd_`
   - GitHub: starts with `ghp_` or `github_pat_`
2. Check token scopes:
   - GitHub: `repo`, `workflow`
   - Figma: `file:read`
3. Test tokens manually:

   ```bash
   # GitHub
   curl -H "Authorization: Bearer YOUR_TOKEN" https://api.github.com/user

   # Figma
   curl -H "X-Figma-Token: YOUR_TOKEN" https://api.figma.com/v1/me
   ```

### Tools Return Mock Data

**Symptom**: All responses are fake/mock data

**Solution**: Set `MOCK_MODE=false` in env config:

```json
{
  "env": {
    "MOCK_MODE": "false",
    "FIGMA_TOKEN": "figd_...",
    "GITHUB_TOKEN": "ghp_..."
  }
}
```

### Server Crashes on Startup

**Symptom**: MCP server exits immediately

**Solutions**:

1. Check TypeScript compilation: `npm run build`
2. Test server directly: `npm run mcp:dev`
3. Check Node version: `node --version` (requires 18+)
4. Review server logs: `npm run mcp 2>&1 | tee server.log`

### Windows Path Issues

**Symptom**: "Cannot find module" or path errors

**Solutions**:

1. Use forward slashes: `C:/Users/username/project`
2. Or escape backslashes: `C:\\Users\\username\\project`
3. Avoid mixing slash types: ❌ `C:\Users/username\project`

---

## 📊 Available Tools

Once connected, you'll have access to 7 MCP tools:

### Figma Tools (2)

| Tool               | Purpose                                    |
| ------------------ | ------------------------------------------ |
| `get_figma_design` | Fetch Figma file metadata and design nodes |

### GitHub Tools (4)

| Tool                  | Purpose                               |
| --------------------- | ------------------------------------- |
| `check_github_auth`   | Verify GitHub authentication          |
| `create_github_pr`    | Create pull request with code changes |
| `create_github_repo`  | Create new GitHub repository          |
| `push_to_github_repo` | Push multiple files atomically        |

### Validation Tools (1)

| Tool                  | Purpose                         |
| --------------------- | ------------------------------- |
| `validate_typescript` | Validate TypeScript code syntax |

---

## 🚀 Quick Start Example

### With Claude Desktop

1. **Configure tokens** (claude_desktop_config.json):

   ```json
   {
     "mcpServers": {
       "figma-to-github": {
         "command": "npm",
         "args": ["run", "mcp"],
         "cwd": "C:/Users/soham/Videos/figma-to-github",
         "env": {
           "GITHUB_TOKEN": "ghp_your_token_here"
         }
       }
     }
   }
   ```

2. **Restart Claude Desktop**

3. **Test authentication**:

   ```
   You: Check my GitHub authentication

   Claude: ✅ Authenticated as: YourUsername
   ```

4. **Create a repository**:

   ```
   You: Create a new GitHub repo called "test-project" with a README

   Claude: [Uses create_github_repo tool]
   ✅ Created: https://github.com/gupta-soham/test-project
   ```

5. **Push code**:

   ```
   You: Push a hello.js file to that repo

   Claude: [Uses push_to_github_repo tool]
   ✅ Pushed to test-project (main branch)
   ```

---

## 🔒 Security Best Practices

### DO ✅

- Pass tokens via AI assistant config
- Use fine-grained GitHub tokens (not classic)
- Rotate tokens periodically
- Enable MOCK_MODE for public demos
- Keep .env.local git-ignored

### DON'T ❌

- Commit tokens to git
- Share tokens in screenshots
- Use tokens with excessive scopes
- Hardcode tokens in code
- Store tokens in public documentation

---

## 📚 Additional Resources

- **API Reference**: [docs/github-client-api-reference.md](./github-client-api-reference.md)
- **MCP Tools**: [docs/mcp-tools.md](./mcp-tools.md)
- **Quick Reference**: [docs/github-quick-reference.md](./github-quick-reference.md)
- **Test Prompts**: [docs/ai-assistant-test-prompts.md](./ai-assistant-test-prompts.md)
- **Enhancement Plan**: [docs/github-tools-enhancement-plan.md](./github-tools-enhancement-plan.md)

---

## ❓ FAQ

### Q: Can I use this with remote AI assistants?

A: Not yet. Current setup uses stdio transport (local only). For remote access, you'd need to:

1. Deploy server to cloud (Vercel, AWS)
2. Switch to HTTP/SSE transport
3. Add authentication middleware
4. See [docs/github-tools-enhancement-plan.md](./github-tools-enhancement-plan.md) Phase 3

### Q: Does this work with VSCode extensions?

A: Not directly. This is an MCP server for AI assistants (Claude, Cursor). For VSCode extensions, you'd need different integration.

### Q: Can I use both .env.local AND AI assistant config?

A: Yes! AI assistant config takes priority. Fallback chain:

```
AI assistant env → .env.local → MOCK_MODE
```

### Q: How do I update tokens?

1. Edit AI assistant config file
2. Restart AI assistant
3. Tokens reload automatically

### Q: Can I use different tokens per project?

A: Yes! Each MCP server config can have different tokens in the `env` section.

---

## 📞 Support

- **Issues**: Open GitHub issue with logs
- **Discussions**: GitHub Discussions for questions
- **Documentation**: This file and docs/ folder

---

**Last Updated**: October 4, 2025  
**Version**: 2.0.0  
**Protocol**: MCP (Model Context Protocol) via stdio transport
