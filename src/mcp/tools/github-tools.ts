/**
 * GitHub MCP Tools
 * Provides GitHub operations for AI assistants
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { GitHubClient } from '../../../lib/clients/github/client.js';
import { decryptToken } from '../../../lib/encryption.js';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

/**
 * Register GitHub-related tools
 */
export function registerGitHubTools(server: McpServer) {
  /**
   * Tool: create_github_pr
   * Creates a GitHub PR with generated component code
   */
  server.tool(
    'create_github_pr',
    'Create a pull request with generated React component code',
    {
      owner: z.string().describe('Repository owner (username or org)'),
      repo: z.string().describe('Repository name'),
      componentName: z.string().describe('Component name (e.g., Button, Card)'),
      componentCode: z.string().describe('TypeScript React component code'),
      cssCode: z.string().optional().describe('Optional CSS/Tailwind styles'),
      githubToken: z.string().describe('GitHub personal access token'),
      baseBranch: z.string().optional().default('main').describe('Base branch for PR'),
    },
    async ({ owner, repo, componentName, componentCode, cssCode, githubToken, baseBranch }) => {
      try {
        // Decrypt token if encrypted
        let token = githubToken;
        if (githubToken.includes(':')) {
          token = decryptToken(githubToken);
        }

        // Initialize GitHub client
        const client = new GitHubClient(token);

        // Get repository info to get base SHA
        const repoData = await client.getRepo(owner, repo);
        const baseRef = baseBranch || repoData.default_branch;

        // Create branch
        const branchName = `figma/add-${componentName.toLowerCase()}-component`;
        const branchResult = await client.createBranch(owner, repo, branchName, baseRef);

        // Commit component file
        const componentPath = `src/components/${componentName}.tsx`;
        const commitMessage = `feat: Add ${componentName} component from Figma\n\nGenerated via Figma-to-GitHub MCP`;

        let lastCommit = await client.createOrUpdateFile(
          owner,
          repo,
          componentPath,
          componentCode,
          branchName,
          commitMessage
        );

        // Commit CSS file if provided
        if (cssCode) {
          const cssPath = `src/components/${componentName}.css`;
          lastCommit = await client.createOrUpdateFile(
            owner,
            repo,
            cssPath,
            cssCode,
            branchName,
            `style: Add CSS for ${componentName} component`
          );
        }

        // Create pull request
        const prResult = await client.createPullRequest(
          owner,
          repo,
          `Add ${componentName} Component`,
          branchName,
          baseRef,
          `## 🎨 New Component: ${componentName}\n\nGenerated from Figma design.\n\n### Changes\n- Add \`${componentPath}\`${cssCode ? `\n- Add CSS module` : ''}\n\n### Generated via\nFigma-to-GitHub MCP Server`
        );

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  success: true,
                  pullRequest: {
                    number: prResult.number,
                    url: prResult.html_url,
                    title: prResult.title,
                  },
                  branch: branchName,
                  commit: lastCommit.commit.sha,
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (error: any) {
        return {
          content: [
            {
              type: 'text',
              text: `Error creating GitHub PR: ${error.message}`,
            },
          ],
          isError: true,
        };
      }
    }
  );

  /**
   * Tool: check_auth
   * Validates GitHub and/or Figma authentication
   */
  server.tool(
    'check_auth',
    'Check authentication for GitHub and/or Figma',
    {
      githubToken: z.string().optional().describe('GitHub personal access token (optional if set in env)'),
      figmaToken: z.string().optional().describe('Figma personal access token (optional if set in env)'),
    },
    async ({ githubToken, figmaToken }) => {
      const results: { github?: any; figma?: any } = {};

      // Check GitHub authentication if token provided or in env
      const ghToken = githubToken || process.env.GITHUB_TOKEN;
      if (ghToken) {
        try {
          let token = ghToken;
          if (ghToken.includes(':')) {
            token = decryptToken(ghToken);
          }

          const client = new GitHubClient(token);
          const user = await client.validateToken();

          results.github = {
            status: 'authenticated',
            user: {
              login: user.login,
              name: user.name,
              email: user.email,
            },
          };
        } catch (error: any) {
          results.github = {
            status: 'error',
            message: error.message,
          };
        }
      } else {
        results.github = {
          status: 'not_provided',
          message: 'GitHub token not provided and GITHUB_TOKEN not found in environment',
        };
      }

      // Check Figma authentication if token provided or in env
      const figToken = figmaToken || process.env.FIGMA_TOKEN;
      if (figToken) {
        try {
          let token = figToken;
          if (figToken.includes(':')) {
            token = decryptToken(figToken);
          }

          const response = await fetch('https://api.figma.com/v1/me', {
            headers: { 'X-Figma-Token': token },
          });

          if (!response.ok) {
            throw new Error(`Figma API error: ${response.status} ${response.statusText}`);
          }

          const data = await response.json();
          results.figma = {
            status: 'authenticated',
            user: {
              email: data.email,
              handle: data.handle,
              id: data.id,
            },
          };
        } catch (error: any) {
          results.figma = {
            status: 'error',
            message: error.message,
          };
        }
      } else {
        results.figma = {
          status: 'not_provided',
          message: 'Figma token not provided and FIGMA_TOKEN not found in environment',
        };
      }

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(results, null, 2),
          },
        ],
      };
    }
  );

  /**
   * Tool: check_github_auth
   * Validates GitHub token (legacy - use check_auth instead)
   */
  server.tool(
    'check_github_auth',
    'Validate GitHub personal access token',
    {
      githubToken: z.string().describe('GitHub personal access token'),
    },
    async ({ githubToken }) => {
      try {
        // Decrypt token if encrypted
        let token = githubToken;
        if (githubToken.includes(':')) {
          token = decryptToken(githubToken);
        }

        // Initialize GitHub client
        const client = new GitHubClient(token);

        // Validate token by fetching user info
        const user = await client.validateToken();

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  valid: true,
                  user: {
                    login: user.login,
                    name: user.name,
                    email: user.email,
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (error: any) {
        return {
          content: [
            {
              type: 'text',
              text: `GitHub authentication failed: ${error.message}`,
            },
          ],
          isError: true,
        };
      }
    }
  );

  /**
   * Tool: create_github_repo
   * Creates a new GitHub repository and optionally pushes initial files
   */
  server.tool(
    'create_github_repo',
    'Create a new GitHub repository with optional initial files',
    {
      name: z.string().describe('Repository name'),
      description: z.string().optional().describe('Repository description'),
      isPrivate: z.boolean().optional().default(false).describe('Make repository private'),
      autoInit: z.boolean().optional().default(true).describe('Initialize with README'),
      gitignoreTemplate: z.string().optional().describe('Gitignore template (e.g., "Node", "Python")'),
      licenseTemplate: z.string().optional().describe('License template (e.g., "mit", "apache-2.0")'),
      initialFiles: z
        .array(
          z.object({
            path: z.string().describe('File path (e.g., "src/index.ts")'),
            content: z.string().describe('File content'),
          })
        )
        .optional()
        .describe('Optional array of initial files to create'),
      githubToken: z.string().describe('GitHub personal access token'),
    },
    async ({
      name,
      description,
      isPrivate,
      autoInit,
      gitignoreTemplate,
      licenseTemplate,
      initialFiles,
      githubToken,
    }) => {
      try {
        // Decrypt token if encrypted
        let token = githubToken;
        if (githubToken.includes(':')) {
          token = decryptToken(githubToken);
        }

        // Initialize GitHub client
        const client = new GitHubClient(token);

        // Create repository
        const repo = await client.createRepo({
          name,
          description,
          private: isPrivate,
          auto_init: autoInit,
          gitignore_template: gitignoreTemplate,
          license_template: licenseTemplate,
        });

        // If initial files provided, create them
        let filesCreated: string[] = [];
        if (initialFiles && initialFiles.length > 0) {
          // Wait a moment for repository to be ready
          await new Promise((resolve) => setTimeout(resolve, 2000));

          const owner = repo.owner.login;
          const repoName = repo.name;
          const defaultBranch = repo.default_branch;

          for (const file of initialFiles) {
            try {
              await client.createOrUpdateFile(
                owner,
                repoName,
                file.path,
                file.content,
                defaultBranch,
                `chore: Add ${file.path}`
              );
              filesCreated.push(file.path);
            } catch (fileError: any) {
              console.error(`Failed to create file ${file.path}:`, fileError.message);
            }
          }
        }

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  success: true,
                  repository: {
                    name: repo.name,
                    full_name: repo.full_name,
                    html_url: repo.html_url,
                    clone_url: repo.clone_url,
                    ssh_url: repo.ssh_url,
                    default_branch: repo.default_branch,
                    private: repo.private,
                    description: repo.description,
                  },
                  filesCreated: filesCreated.length > 0 ? filesCreated : undefined,
                  message: `Repository ${repo.full_name} created successfully!${filesCreated.length > 0 ? ` ${filesCreated.length} files created.` : ''
                    }`,
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (error: any) {
        return {
          content: [
            {
              type: 'text',
              text: `Error creating GitHub repository: ${error.message}`,
            },
          ],
          isError: true,
        };
      }
    }
  );

  /**
   * Tool: push_to_github_repo
   * Push multiple files to an existing repository (creates branch and PR)
   */
  server.tool(
    'push_to_github_repo',
    'Push multiple files to a GitHub repository via pull request',
    {
      owner: z.string().describe('Repository owner (username or org)'),
      repo: z.string().describe('Repository name'),
      branchName: z.string().describe('New branch name for changes'),
      files: z
        .array(
          z.object({
            path: z.string().describe('File path (e.g., "src/components/Button.tsx")'),
            content: z.string().describe('File content'),
          })
        )
        .describe('Array of files to create or update'),
      prTitle: z.string().describe('Pull request title'),
      prBody: z.string().describe('Pull request description'),
      baseBranch: z.string().optional().default('main').describe('Base branch for PR'),
      githubToken: z.string().describe('GitHub personal access token'),
    },
    async ({ owner, repo, branchName, files, prTitle, prBody, baseBranch, githubToken }) => {
      try {
        // Decrypt token if encrypted
        let token = githubToken;
        if (githubToken.includes(':')) {
          token = decryptToken(githubToken);
        }

        // Initialize GitHub client
        const client = new GitHubClient(token);

        // Get repository info
        const repoData = await client.getRepo(owner, repo);
        const baseRef = baseBranch || repoData.default_branch;

        // Get base branch SHA
        const baseRefData = await client.getRef(owner, repo, `heads/${baseRef}`);
        const baseSha = baseRefData.object.sha;

        // Create new branch
        const branchResult = await client.createBranch(owner, repo, branchName, baseSha);

        // Create all files using Git Tree API for atomic commit
        const tree = await client.createTree(owner, repo, {
          base_tree: baseSha,
          tree: files.map((file) => ({
            path: file.path,
            mode: '100644' as const,
            type: 'blob' as const,
            content: file.content,
          })),
        });

        // Create commit
        const commit = await client.createCommitObject(owner, repo, {
          message: `${prTitle}\n\n${prBody}`,
          tree: tree.sha,
          parents: [baseSha],
        });

        // Update branch to point to new commit
        await client.updateRef(owner, repo, `heads/${branchName}`, commit.sha);

        // Create pull request
        const pr = await client.createPullRequest(owner, repo, prTitle, branchName, baseRef, prBody);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  success: true,
                  pullRequest: {
                    number: pr.number,
                    url: pr.html_url,
                    title: pr.title,
                  },
                  branch: branchName,
                  commit: commit.sha,
                  filesCreated: files.length,
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (error: any) {
        return {
          content: [
            {
              type: 'text',
              text: `Error pushing to GitHub repository: ${error.message}`,
            },
          ],
          isError: true,
        };
      }
    }
  );

  /**
   * Tool: create_conventional_commits
   * Automatically segregate staged files into multiple conventional commits
   */
  server.tool(
    'create_conventional_commits',
    'Automatically create multiple conventional commits from staged files using Conventional Commits specification',
    {
      repositoryPath: z.string().describe('Absolute path to git repository'),
      dryRun: z.boolean().optional().default(false).describe('Preview commits without creating them'),
      defaultType: z
        .enum(['feat', 'fix', 'docs', 'style', 'refactor', 'test', 'chore', 'perf', 'ci', 'build'])
        .optional()
        .default('chore')
        .describe('Default commit type for uncategorized source files'),
      groupByScope: z.boolean().optional().default(true).describe('Group commits by detected scope'),
      customDescriptions: z
        .record(z.string())
        .optional()
        .describe('Custom commit descriptions per type (e.g., {"feat": "add new features"})'),
    },
    async ({ repositoryPath, dryRun, defaultType, groupByScope, customDescriptions }) => {
      try {
        // Helper: Get staged files from git
        async function getStagedFiles(): Promise<Array<{ status: string; path: string }>> {
          try {
            const { stdout } = await execAsync('git diff --cached --name-status', {
              cwd: repositoryPath,
            });

            if (!stdout.trim()) {
              return [];
            }

            return stdout
              .trim()
              .split('\n')
              .map((line) => {
                const [status, ...pathParts] = line.split('\t');
                return { status, path: pathParts.join('\t') };
              });
          } catch (error: any) {
            throw new Error(`Failed to get staged files: ${error.message}`);
          }
        }

        // Helper: Categorize file by path
        function categorizeFile(filePath: string, status: string): { type: string; scope?: string } {
          // Documentation files
          if (filePath.match(/^docs\//i) || filePath.match(/\.md$/i)) {
            return { type: 'docs', scope: undefined };
          }

          // Test files
          if (
            filePath.match(/\.(test|spec)\.(ts|tsx|js|jsx)$/i) ||
            filePath.match(/^tests?\//i) ||
            filePath.match(/__tests__\//i)
          ) {
            return { type: 'test', scope: undefined };
          }

          // CI/CD files
          if (filePath.match(/^\.github\/workflows\//i) || filePath.match(/\.(yml|yaml)$/i)) {
            const isCIFile =
              filePath.includes('workflow') ||
              filePath.includes('ci') ||
              filePath.includes('github') ||
              filePath.includes('gitlab');
            if (isCIFile) {
              return { type: 'ci', scope: undefined };
            }
          }

          // Build/Config files
          if (
            filePath.match(
              /^(package\.json|package-lock\.json|yarn\.lock|pnpm-lock\.yaml|tsconfig.*\.json|webpack\.config|vite\.config|next\.config|tailwind\.config|postcss\.config|eslint\.config)/i
            )
          ) {
            return { type: 'build', scope: undefined };
          }

          // Style files
          if (filePath.match(/\.(css|scss|sass|less|styl)$/i) || filePath.includes('tailwind')) {
            return { type: 'style', scope: undefined };
          }

          // Performance files
          if (filePath.includes('performance') || filePath.includes('perf') || filePath.includes('benchmark')) {
            return { type: 'perf', scope: undefined };
          }

          // Source code - detect scope from path
          let scope: string | undefined;
          const scopeMatch = filePath.match(/^(src|lib|app)\/([^\/]+)\//);
          if (scopeMatch) {
            scope = scopeMatch[2];
          }

          // Determine type based on file status and path
          if (status === 'A') {
            // New files are likely features
            return { type: defaultType === 'chore' ? 'feat' : defaultType, scope };
          } else if (status === 'D') {
            // Deleted files are likely refactoring or chores
            return { type: 'refactor', scope };
          } else {
            // Modified files - use default type
            return { type: defaultType, scope };
          }
        }

        // Helper: Group files by type and scope
        function groupFiles(
          files: Array<{ path: string; type: string; scope?: string; status: string }>
        ): Array<{ type: string; scope?: string; files: string[]; statuses: string[] }> {
          const groups = new Map<string, { type: string; scope?: string; files: string[]; statuses: string[] }>();

          for (const file of files) {
            const key = groupByScope ? `${file.type}:${file.scope || ''}` : file.type;

            if (!groups.has(key)) {
              groups.set(key, {
                type: file.type,
                scope: file.scope,
                files: [],
                statuses: [],
              });
            }

            const group = groups.get(key)!;
            group.files.push(file.path);
            group.statuses.push(file.status);
          }

          return Array.from(groups.values());
        }

        // Helper: Generate commit message
        function generateCommitMessage(group: {
          type: string;
          scope?: string;
          files: string[];
          statuses: string[];
        }): string {
          const scopeStr = group.scope ? `(${group.scope})` : '';
          const fileCount = group.files.length;

          // Use custom description if provided
          if (customDescriptions && customDescriptions[group.type]) {
            return `${group.type}${scopeStr}: ${customDescriptions[group.type]}`;
          }

          // Generate description based on file changes
          let description: string;

          if (fileCount === 1) {
            // Single file - use filename
            const fileName = group.files[0].split('/').pop()?.replace(/\.(ts|tsx|js|jsx|md|css)$/, '') || 'file';
            const action = group.statuses[0] === 'A' ? 'add' : group.statuses[0] === 'D' ? 'remove' : 'update';
            description = `${action} ${fileName}`;
          } else {
            // Multiple files - use count and type
            const addedCount = group.statuses.filter((s) => s === 'A').length;
            const modifiedCount = group.statuses.filter((s) => s === 'M').length;
            const deletedCount = group.statuses.filter((s) => s === 'D').length;

            const parts: string[] = [];
            if (addedCount > 0) parts.push(`add ${addedCount} file${addedCount > 1 ? 's' : ''}`);
            if (modifiedCount > 0) parts.push(`update ${modifiedCount} file${modifiedCount > 1 ? 's' : ''}`);
            if (deletedCount > 0) parts.push(`remove ${deletedCount} file${deletedCount > 1 ? 's' : ''}`);

            description = parts.join(', ');
          }

          return `${group.type}${scopeStr}: ${description}`;
        }

        // Helper: Create git commit
        async function createGitCommit(message: string, files: string[]): Promise<string> {
          try {
            // Escape the commit message for shell
            const escapedMessage = message.replace(/"/g, '\\"');

            // Create commit with specific files
            const fileList = files.map((f) => `"${f}"`).join(' ');
            await execAsync(`git commit -m "${escapedMessage}" -- ${fileList}`, {
              cwd: repositoryPath,
            });

            // Get the commit SHA
            const { stdout } = await execAsync('git rev-parse HEAD', {
              cwd: repositoryPath,
            });

            return stdout.trim();
          } catch (error: any) {
            throw new Error(`Failed to create commit: ${error.message}`);
          }
        }

        // Main logic
        const stagedFiles = await getStagedFiles();

        if (stagedFiles.length === 0) {
          return {
            content: [
              {
                type: 'text',
                text: 'No staged files found. Use `git add` to stage files first.',
              },
            ],
            isError: true,
          };
        }

        // Categorize files
        const categorized = stagedFiles.map((file) => ({
          path: file.path,
          status: file.status,
          ...categorizeFile(file.path, file.status),
        }));

        // Group files
        const groups = groupFiles(categorized);

        // Create commits
        const commits = [];
        for (const group of groups) {
          const message = generateCommitMessage(group);

          if (!dryRun) {
            try {
              const sha = await createGitCommit(message, group.files);
              commits.push({
                type: group.type,
                scope: group.scope,
                message,
                files: group.files,
                sha,
              });
            } catch (error: any) {
              commits.push({
                type: group.type,
                scope: group.scope,
                message,
                files: group.files,
                error: error.message,
              });
            }
          } else {
            commits.push({
              type: group.type,
              scope: group.scope,
              message,
              files: group.files,
            });
          }
        }

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  success: true,
                  dryRun,
                  commits,
                  summary: {
                    totalFiles: stagedFiles.length,
                    totalCommits: commits.length,
                    commitTypes: [...new Set(commits.map((c) => c.type))],
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (error: any) {
        return {
          content: [
            {
              type: 'text',
              text: `Error creating conventional commits: ${error.message}`,
            },
          ],
          isError: true,
        };
      }
    }
  );
}
