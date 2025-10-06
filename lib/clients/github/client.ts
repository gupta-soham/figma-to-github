/**
 * GitHub REST API v3 Client
 * Handles authentication, retry logic, and API requests to GitHub.
 * Uses Octokit SDK for simplified API interactions.
 */

import { Octokit } from '@octokit/rest';
import {
  GitHubRepo,
  GitHubRepoExtended,
  GitHubBranch,
  GitHubPullRequest,
  GitHubUser,
  GitHubFileUpdate,
  GitHubRef,
  GitHubFileContent,
  GitHubContentItem,
  GitHubIssue,
  GitHubLabel,
  GitHubTreeEntry,
  GitHubTree,
  GitHubCommitObject,
  GitHubCommit,
  GitHubCodeSearchResult,
  GitHubReviewRequest,
  GitHubCreateRepoOptions,
} from './types';

/**
 * Custom error classes
 */
export class AuthenticationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthenticationError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class NetworkError extends Error {
  constructor(message: string, public statusCode?: number) {
    super(message);
    this.name = 'NetworkError';
  }
}

/**
 * GitHub Client - Interacts with GitHub REST API v3
 */
export class GitHubClient {
  private readonly octokit: Octokit;
  private readonly maxRetries = 3;
  private readonly retryDelays = [1000, 2000, 4000]; // Exponential backoff

  constructor(token: string) {
    if (!token || token.trim() === '') {
      throw new Error('GitHub token is required');
    }

    this.octokit = new Octokit({
      auth: token,
    });
  }

  /**
   * Validate token by fetching authenticated user info
   */
  async validateToken(): Promise<GitHubUser> {
    try {
      const { data } = await this.octokit.rest.users.getAuthenticated();
      return {
        login: data.login,
        email: data.email,
        id: data.id,
        name: data.name,
      };
    } catch (error: any) {
      if (error.status === 401) {
        throw new AuthenticationError('Invalid GitHub token. Please check your credentials.');
      }
      throw new NetworkError(`GitHub API error: ${error.message}`, error.status);
    }
  }

  /**
   * Get repository metadata
   */
  async getRepo(owner: string, repo: string): Promise<GitHubRepo> {
    return this.retryOnError(async () => {
      try {
        const { data } = await this.octokit.rest.repos.get({ owner, repo });
        return {
          id: data.id,
          name: data.name,
          full_name: data.full_name,
          owner: {
            login: data.owner.login,
            id: data.owner.id,
          },
          default_branch: data.default_branch,
          permissions: data.permissions,
        };
      } catch (error: any) {
        this.handleGitHubError(error);
        throw error; // TypeScript flow
      }
    });
  }

  /**
   * Create new branch from base SHA
   * If branch exists, append timestamp to create unique name
   */
  async createBranch(
    owner: string,
    repo: string,
    branchName: string,
    baseSha: string
  ): Promise<GitHubRef> {
    const ref = `refs/heads/${branchName}`;

    try {
      const { data } = await this.octokit.rest.git.createRef({
        owner,
        repo,
        ref,
        sha: baseSha,
      });

      return {
        ref: data.ref,
        object: {
          sha: data.object.sha,
          type: data.object.type,
        },
      };
    } catch (error: any) {
      // If branch already exists (422), try with timestamp suffix
      if (error.status === 422) {
        const timestamp = Date.now();
        const newBranchName = `${branchName}-${timestamp}`;
        const newRef = `refs/heads/${newBranchName}`;

        const { data } = await this.octokit.rest.git.createRef({
          owner,
          repo,
          ref: newRef,
          sha: baseSha,
        });

        return {
          ref: data.ref,
          object: {
            sha: data.object.sha,
            type: data.object.type,
          },
        };
      }

      this.handleGitHubError(error);
      throw error; // TypeScript flow
    }
  }

  /**
   * Create or update file in repository
   */
  async createOrUpdateFile(
    owner: string,
    repo: string,
    path: string,
    content: string,
    branch: string,
    message: string
  ): Promise<GitHubFileUpdate> {
    try {
      // Try to get existing file to check if it needs updating
      let fileSha: string | undefined;

      try {
        const { data: existingFile } = await this.octokit.rest.repos.getContent({
          owner,
          repo,
          path,
          ref: branch,
        });

        if ('sha' in existingFile) {
          fileSha = existingFile.sha;
        }
      } catch (error: any) {
        // File doesn't exist, that's fine - we'll create it
        if (error.status !== 404) {
          throw error;
        }
      }

      // Create or update file
      const { data } = await this.octokit.rest.repos.createOrUpdateFileContents({
        owner,
        repo,
        path,
        message,
        content: Buffer.from(content).toString('base64'),
        branch,
        ...(fileSha && { sha: fileSha }),
      });

      return {
        content: {
          name: data.content?.name || path,
          path: data.content?.path || path,
          sha: data.content?.sha || '',
        },
        commit: {
          sha: data.commit.sha || '',
          message: data.commit.message || message,
        },
      };
    } catch (error: any) {
      this.handleGitHubError(error);
      throw error; // TypeScript flow
    }
  }

  /**
   * Create pull request
   */
  async createPullRequest(
    owner: string,
    repo: string,
    title: string,
    head: string,
    base: string,
    body: string,
    options?: { draft?: boolean }
  ): Promise<GitHubPullRequest> {
    try {
      const { data } = await this.octokit.rest.pulls.create({
        owner,
        repo,
        title,
        head,
        base,
        body,
        draft: options?.draft || false,
      });

      return {
        id: data.id,
        number: data.number,
        state: data.state as 'open' | 'closed',
        title: data.title,
        body: data.body || '',
        html_url: data.html_url,
        head: {
          ref: data.head.ref,
          sha: data.head.sha,
        },
        base: {
          ref: data.base.ref,
          sha: data.base.sha,
        },
        created_at: data.created_at,
        updated_at: data.updated_at,
      };
    } catch (error: any) {
      this.handleGitHubError(error);
      throw error; // TypeScript flow
    }
  }

  /**
   * Get repository metadata with extended information
   */
  async getRepoExtended(owner: string, repo: string): Promise<GitHubRepoExtended> {
    return this.retryOnError(async () => {
      try {
        const { data } = await this.octokit.rest.repos.get({ owner, repo });
        return {
          id: data.id,
          name: data.name,
          full_name: data.full_name,
          owner: {
            login: data.owner.login,
            id: data.owner.id,
          },
          default_branch: data.default_branch,
          permissions: data.permissions,
          description: data.description,
          private: data.private,
          language: data.language,
          stargazers_count: data.stargazers_count,
          forks_count: data.forks_count,
          open_issues_count: data.open_issues_count,
          watchers_count: data.watchers_count,
          created_at: data.created_at,
          updated_at: data.updated_at,
          pushed_at: data.pushed_at,
          clone_url: data.clone_url,
          ssh_url: data.ssh_url,
          html_url: data.html_url,
        };
      } catch (error: any) {
        this.handleGitHubError(error);
        throw error;
      }
    });
  }

  /**
   * Create a new repository
   */
  async createRepo(options: GitHubCreateRepoOptions): Promise<GitHubRepoExtended> {
    try {
      const { data } = await this.octokit.rest.repos.createForAuthenticatedUser({
        name: options.name,
        description: options.description,
        private: options.private ?? false,
        auto_init: options.auto_init ?? true,
        gitignore_template: options.gitignore_template,
        license_template: options.license_template,
      });

      return {
        id: data.id,
        name: data.name,
        full_name: data.full_name,
        owner: {
          login: data.owner!.login,
          id: data.owner!.id,
        },
        default_branch: data.default_branch,
        permissions: data.permissions,
        description: data.description,
        private: data.private,
        language: data.language,
        stargazers_count: data.stargazers_count,
        forks_count: data.forks_count,
        open_issues_count: data.open_issues_count,
        watchers_count: data.watchers_count,
        created_at: data.created_at,
        updated_at: data.updated_at,
        pushed_at: data.pushed_at,
        clone_url: data.clone_url,
        ssh_url: data.ssh_url,
        html_url: data.html_url,
      };
    } catch (error: any) {
      this.handleGitHubError(error);
      throw error;
    }
  }

  /**
   * Get contents of a directory or file
   */
  async getContents(
    owner: string,
    repo: string,
    path: string = '',
    ref?: string
  ): Promise<GitHubContentItem[]> {
    try {
      const { data } = await this.octokit.rest.repos.getContent({
        owner,
        repo,
        path,
        ...(ref && { ref }),
      });

      // Handle single file vs directory
      if (Array.isArray(data)) {
        return data.map((item) => ({
          name: item.name,
          path: item.path,
          sha: item.sha,
          size: item.size,
          type: item.type as 'file' | 'dir' | 'symlink' | 'submodule',
          download_url: item.download_url,
          html_url: item.html_url || '',
        }));
      } else {
        // Single file
        return [
          {
            name: data.name,
            path: data.path,
            sha: data.sha,
            size: data.size,
            type: data.type as 'file' | 'dir' | 'symlink' | 'submodule',
            download_url: data.download_url,
            html_url: data.html_url || '',
          },
        ];
      }
    } catch (error: any) {
      this.handleGitHubError(error);
      throw error;
    }
  }

  /**
   * Get file content
   */
  async getFileContent(
    owner: string,
    repo: string,
    path: string,
    ref?: string
  ): Promise<GitHubFileContent> {
    try {
      const { data } = await this.octokit.rest.repos.getContent({
        owner,
        repo,
        path,
        ...(ref && { ref }),
      });

      if (Array.isArray(data)) {
        throw new Error(`Path ${path} is a directory, not a file`);
      }

      if (data.type !== 'file') {
        throw new Error(`Path ${path} is not a file`);
      }

      return {
        name: data.name,
        path: data.path,
        sha: data.sha,
        size: data.size,
        type: 'file',
        content: data.content,
        encoding: data.encoding,
        download_url: data.download_url,
        html_url: data.html_url || '',
      };
    } catch (error: any) {
      this.handleGitHubError(error);
      throw error;
    }
  }

  /**
   * List branches in repository
   */
  async listBranches(
    owner: string,
    repo: string,
    options?: { protected?: boolean }
  ): Promise<GitHubBranch[]> {
    try {
      const { data } = await this.octokit.rest.repos.listBranches({
        owner,
        repo,
        ...(options?.protected !== undefined && { protected: options.protected }),
      });

      return data.map((branch) => ({
        name: branch.name,
        ref: `refs/heads/${branch.name}`,
        commit: {
          sha: branch.commit.sha,
          url: branch.commit.url,
        },
        protected: branch.protected,
      }));
    } catch (error: any) {
      this.handleGitHubError(error);
      throw error;
    }
  }

  /**
   * List pull requests
   */
  async listPullRequests(
    owner: string,
    repo: string,
    options?: { state?: 'open' | 'closed' | 'all'; base?: string }
  ): Promise<GitHubPullRequest[]> {
    try {
      const { data } = await this.octokit.rest.pulls.list({
        owner,
        repo,
        state: options?.state || 'open',
        ...(options?.base && { base: options.base }),
      });

      return data.map((pr) => ({
        id: pr.id,
        number: pr.number,
        state: pr.state as 'open' | 'closed',
        title: pr.title,
        body: pr.body || '',
        html_url: pr.html_url,
        head: {
          ref: pr.head.ref,
          sha: pr.head.sha,
        },
        base: {
          ref: pr.base.ref,
          sha: pr.base.sha,
        },
        created_at: pr.created_at,
        updated_at: pr.updated_at,
      }));
    } catch (error: any) {
      this.handleGitHubError(error);
      throw error;
    }
  }

  /**
   * Update pull request
   */
  async updatePullRequest(
    owner: string,
    repo: string,
    prNumber: number,
    options: { title?: string; body?: string; state?: 'open' | 'closed' }
  ): Promise<GitHubPullRequest> {
    try {
      const { data } = await this.octokit.rest.pulls.update({
        owner,
        repo,
        pull_number: prNumber,
        ...options,
      });

      return {
        id: data.id,
        number: data.number,
        state: data.state as 'open' | 'closed',
        title: data.title,
        body: data.body || '',
        html_url: data.html_url,
        head: {
          ref: data.head.ref,
          sha: data.head.sha,
        },
        base: {
          ref: data.base.ref,
          sha: data.base.sha,
        },
        created_at: data.created_at,
        updated_at: data.updated_at,
      };
    } catch (error: any) {
      this.handleGitHubError(error);
      throw error;
    }
  }

  /**
   * Create an issue
   */
  async createIssue(
    owner: string,
    repo: string,
    options: {
      title: string;
      body?: string;
      labels?: string[];
      assignees?: string[];
    }
  ): Promise<GitHubIssue> {
    try {
      const { data } = await this.octokit.rest.issues.create({
        owner,
        repo,
        title: options.title,
        body: options.body,
        labels: options.labels,
        assignees: options.assignees,
      });

      return {
        id: data.id,
        number: data.number,
        title: data.title,
        body: data.body || null,
        state: data.state as 'open' | 'closed',
        labels: data.labels.map((label) =>
          typeof label === 'string'
            ? { id: 0, name: label, color: '' }
            : { id: label.id || 0, name: label.name || '', color: label.color || '' }
        ),
        assignees: data.assignees?.map((assignee) => ({
          login: assignee.login,
          id: assignee.id,
        })) || [],
        html_url: data.html_url,
        created_at: data.created_at,
        updated_at: data.updated_at,
      };
    } catch (error: any) {
      this.handleGitHubError(error);
      throw error;
    }
  }

  /**
   * Request reviewers for a pull request
   */
  async requestReviewers(
    owner: string,
    repo: string,
    prNumber: number,
    options: { reviewers?: string[]; team_reviewers?: string[] }
  ): Promise<GitHubReviewRequest> {
    try {
      const { data } = await this.octokit.rest.pulls.requestReviewers({
        owner,
        repo,
        pull_number: prNumber,
        reviewers: options.reviewers,
        team_reviewers: options.team_reviewers,
      });

      return {
        requested_reviewers: data.requested_reviewers?.map((r) => ({
          login: r.login,
          id: r.id,
        })) || [],
        requested_teams: data.requested_teams?.map((t) => ({
          slug: t.slug,
          id: t.id,
        })) || [],
      };
    } catch (error: any) {
      this.handleGitHubError(error);
      throw error;
    }
  }

  /**
   * Add labels to an issue or pull request
   */
  async addLabels(
    owner: string,
    repo: string,
    issueNumber: number,
    labels: string[]
  ): Promise<GitHubLabel[]> {
    try {
      const { data } = await this.octokit.rest.issues.addLabels({
        owner,
        repo,
        issue_number: issueNumber,
        labels,
      });

      return data.map((label) => ({
        id: label.id,
        name: label.name,
        color: label.color,
        description: label.description,
      }));
    } catch (error: any) {
      this.handleGitHubError(error);
      throw error;
    }
  }

  /**
   * Search code in repository
   */
  async searchCode(options: { q: string; per_page?: number }): Promise<GitHubCodeSearchResult> {
    try {
      const { data } = await this.octokit.rest.search.code({
        q: options.q,
        per_page: options.per_page || 10,
      });

      return {
        total_count: data.total_count,
        incomplete_results: data.incomplete_results,
        items: data.items.map((item) => ({
          name: item.name,
          path: item.path,
          sha: item.sha,
          html_url: item.html_url,
          repository: {
            name: item.repository.name,
            full_name: item.repository.full_name,
          },
          score: item.score,
        })),
      };
    } catch (error: any) {
      this.handleGitHubError(error);
      throw error;
    }
  }

  /**
   * List commits for repository or file
   */
  async listCommits(
    owner: string,
    repo: string,
    options?: { sha?: string; path?: string; per_page?: number }
  ): Promise<GitHubCommit[]> {
    try {
      const { data } = await this.octokit.rest.repos.listCommits({
        owner,
        repo,
        sha: options?.sha,
        path: options?.path,
        per_page: options?.per_page || 10,
      });

      return data.map((commit) => ({
        sha: commit.sha,
        commit: {
          message: commit.commit.message,
          author: {
            name: commit.commit.author?.name || 'Unknown',
            email: commit.commit.author?.email || '',
            date: commit.commit.author?.date || '',
          },
        },
        html_url: commit.html_url,
      }));
    } catch (error: any) {
      this.handleGitHubError(error);
      throw error;
    }
  }

  /**
   * Create a Git tree (for batch file operations)
   */
  async createTree(
    owner: string,
    repo: string,
    options: { base_tree?: string; tree: GitHubTreeEntry[] }
  ): Promise<GitHubTree> {
    try {
      const { data } = await this.octokit.rest.git.createTree({
        owner,
        repo,
        base_tree: options.base_tree,
        tree: options.tree,
      });

      return {
        sha: data.sha,
        url: data.url,
        tree: data.tree.map((item) => ({
          path: item.path || '',
          mode: item.mode || '',
          type: item.type || '',
          sha: item.sha || '',
          size: item.size,
          url: item.url || '',
        })),
        truncated: data.truncated,
      };
    } catch (error: any) {
      this.handleGitHubError(error);
      throw error;
    }
  }

  /**
   * Create a Git commit object
   */
  async createCommitObject(
    owner: string,
    repo: string,
    options: { message: string; tree: string; parents: string[] }
  ): Promise<GitHubCommitObject> {
    try {
      const { data } = await this.octokit.rest.git.createCommit({
        owner,
        repo,
        message: options.message,
        tree: options.tree,
        parents: options.parents,
      });

      return {
        sha: data.sha,
        tree: {
          sha: data.tree.sha,
        },
        parents: data.parents.map((p) => ({ sha: p.sha })),
        message: data.message,
        author: {
          name: data.author.name,
          email: data.author.email,
          date: data.author.date,
        },
        committer: {
          name: data.committer.name,
          email: data.committer.email,
          date: data.committer.date,
        },
      };
    } catch (error: any) {
      this.handleGitHubError(error);
      throw error;
    }
  }

  /**
   * Update a Git reference (branch pointer)
   */
  async updateRef(owner: string, repo: string, ref: string, sha: string): Promise<GitHubRef> {
    try {
      const { data } = await this.octokit.rest.git.updateRef({
        owner,
        repo,
        ref,
        sha,
        force: false,
      });

      return {
        ref: data.ref,
        object: {
          sha: data.object.sha,
          type: data.object.type,
        },
      };
    } catch (error: any) {
      this.handleGitHubError(error);
      throw error;
    }
  }

  /**
   * Merge a pull request
   */
  async mergePullRequest(
    owner: string,
    repo: string,
    prNumber: number,
    options?: {
      merge_method?: 'merge' | 'squash' | 'rebase';
      commit_title?: string;
      commit_message?: string;
    }
  ): Promise<{ merged: boolean; sha: string; message: string }> {
    try {
      const { data } = await this.octokit.rest.pulls.merge({
        owner,
        repo,
        pull_number: prNumber,
        merge_method: options?.merge_method || 'squash',
        commit_title: options?.commit_title,
        commit_message: options?.commit_message,
      });

      return {
        merged: data.merged,
        sha: data.sha,
        message: data.message,
      };
    } catch (error: any) {
      this.handleGitHubError(error);
      throw error;
    }
  }

  /**
   * Trigger a GitHub Actions workflow
   */
  async triggerWorkflow(
    owner: string,
    repo: string,
    workflowId: string | number,
    options: { ref: string; inputs?: Record<string, string> }
  ): Promise<void> {
    try {
      await this.octokit.rest.actions.createWorkflowDispatch({
        owner,
        repo,
        workflow_id: workflowId,
        ref: options.ref,
        inputs: options.inputs,
      });
    } catch (error: any) {
      this.handleGitHubError(error);
      throw error;
    }
  }

  /**
   * Get a specific Git reference (branch, tag, etc.)
   */
  async getRef(owner: string, repo: string, ref: string): Promise<GitHubRef> {
    try {
      const { data } = await this.octokit.rest.git.getRef({
        owner,
        repo,
        ref,
      });

      return {
        ref: data.ref,
        object: {
          sha: data.object.sha,
          type: data.object.type,
        },
      };
    } catch (error: any) {
      this.handleGitHubError(error);
      throw error;
    }
  }

  /**
   * Retry logic wrapper
   */
  private async retryOnError<T>(fn: () => Promise<T>, attempt: number = 0): Promise<T> {
    try {
      const result = await fn();

      // Check rate limit headers after successful request
      await this.checkRateLimit();

      return result;
    } catch (error: any) {
      // Don't retry on client errors (4xx)
      if (error.status && error.status >= 400 && error.status < 500) {
        throw error;
      }

      // Retry on server errors (5xx) with exponential backoff
      if (attempt < this.maxRetries - 1 && error.status >= 500) {
        const delay = this.retryDelays[attempt];
        await this.sleep(delay);
        return this.retryOnError(fn, attempt + 1);
      }

      throw error;
    }
  }

  /**
   * Check rate limit and sleep if necessary
   */
  private async checkRateLimit(): Promise<void> {
    try {
      const { data } = await this.octokit.rest.rateLimit.get();
      const remaining = data.rate.remaining;
      const resetTime = data.rate.reset;

      if (remaining === 0) {
        const now = Math.floor(Date.now() / 1000);
        const sleepTime = (resetTime - now) * 1000;

        if (sleepTime > 0) {
          console.warn(`Rate limit exceeded. Sleeping for ${sleepTime}ms until reset.`);
          await this.sleep(sleepTime);
        }
      }
    } catch (error) {
      // Ignore rate limit check errors
    }
  }

  /**
   * Handle GitHub API errors with appropriate error types
   */
  private handleGitHubError(error: any): never {
    const status = error.status;
    const message = error.message || 'Unknown error';

    if (status === 401 || status === 403) {
      throw new AuthenticationError(
        `GitHub authentication failed: ${message}. Check your token permissions.`
      );
    }

    if (status === 404) {
      throw new NotFoundError(`GitHub resource not found: ${message}`);
    }

    throw new NetworkError(`GitHub API error: ${message}`, status);
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
