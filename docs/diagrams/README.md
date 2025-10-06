# MCP Architecture Diagrams

This directory contains unified architecture documentation for the MCP Design-to-Code Server.

## Main Documentation

### 📚 **[mcp-architecture.md](./mcp-architecture.md)** - Complete Architecture Guide

**Comprehensive unified documentation covering:**

- **Architecture Overview**: Complete system layers and data flow
- **Component Architecture**: Detailed 5-layer architecture with Mermaid diagrams
- **Sequence Flow**: Request/response flow with 6 workflow phases
- **Implementation Patterns**: 7 key patterns (MCP protocol, tool handlers, clients, atomic ops, etc.)
- **Deployment Guide**: Development and production setup for all AI assistants
- **Performance Metrics**: Latency, throughput, and optimization strategies

**What's Included:**
- ✅ All diagrams (Component + Sequence) in Mermaid format
- ✅ Complete implementation patterns with code examples
- ✅ Tool registry (9 tools: Figma 3, GitHub 5, Validation 1)
- ✅ AI assistant configuration (Claude, Cursor, Copilot, Zed)
- ✅ Security patterns (token encryption, validation)
- ✅ Performance benchmarks (84% improvement in batch operations)

## Quick Links

- **Full Documentation**: [mcp-architecture.md](./mcp-architecture.md)
- **Tool Reference**: [../mcp-tools.md](../mcp-tools.md)
- **Quick Reference**: [../github-reference.md](../github-reference.md)

## Rendering Diagrams

### Option 1: Mermaid CLI (Recommended)

```bash
# Install globally
npm install -g @mermaid-js/mermaid-cli

# Render all diagrams (PNG)
mmdc -i sequence-mcp-tool-flow.mmd -o sequence-mcp-tool-flow.svg -b transparent
mmdc -i component-mcp-architecture.mmd -o component-mcp-architecture.png -b transparent

# Render all diagrams (SVG - vector format)
mmdc -i sequence-mcp-tool-flow.mmd -o sequence-mcp-tool-flow.svg -b transparent
mmdc -i component-mcp-architecture.mmd -o component-mcp-architecture.svg -b transparent
```

### Option 2: Online Mermaid Editor

1. Visit https://mermaid.live/
2. Copy content from `.mmd` files
3. Export as PNG/SVG

### Option 3: VS Code Extension

1. Install "Markdown Preview Mermaid Support" extension
2. Open `.mmd` files
3. Use preview to export

### Option 4: GitHub/GitLab

Both platforms render Mermaid diagrams automatically in markdown files.

## What Changed?

**v2.1.0** (October 6, 2025): Unified architecture documentation
- ✅ Combined 5 separate diagram files into one comprehensive document
- ✅ Added conventional commits workflow
- ✅ Added Figma asset download workflow
- ✅ Enhanced with performance metrics and benchmarks
- ✅ Streamlined documentation structure

All content now available in **[mcp-architecture.md](./mcp-architecture.md)**

## Version History

- **v2.1.0** (October 6, 2025): Unified architecture documentation
  - Combined all diagram files into single comprehensive doc
  - Added 9 tools (up from 6)
  - Enhanced with new workflows and patterns

- **v2.0.0** (October 4, 2025): Major enhancement
  - Added 17 new GitHubClient methods
  - Added component and sequence diagrams
  - Comprehensive Mermaid diagrams

- **v1.0.0** (Initial Release): Base architecture
  - Initial diagram structure
  - Basic tool documentation
