/**
 * GitHub Client Types
 * TypeScript interfaces for GitHub REST API v3 responses.
 */

/**
 * GitHub repository metadata
 */
export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  owner: {
    login: string;
    id: number;
  };
  default_branch: string;
  permissions?: {
    admin: boolean;
    push: boolean;
    pull: boolean;
  };
}

/**
 * GitHub branch
 */
export interface GitHubBranch {
  name: string;
  ref: string;
  commit: {
    sha: string;
    url: string;
  };
  protected: boolean;
}

/**
 * GitHub pull request
 */
export interface GitHubPullRequest {
  id: number;
  number: number;
  state: 'open' | 'closed';
  title: string;
  body: string;
  html_url: string;
  head: {
    ref: string;
    sha: string;
  };
  base: {
    ref: string;
    sha: string;
  };
  created_at: string;
  updated_at: string;
}

/**
 * GitHub commit
 */
export interface GitHubCommit {
  sha: string;
  commit: {
    message: string;
    author: {
      name: string;
      email: string;
      date: string;
    };
  };
  html_url: string;
}

/**
 * GitHub user
 */
export interface GitHubUser {
  login: string;
  email: string | null;
  id: number;
  name: string | null;
}

/**
 * GitHub file content update response
 */
export interface GitHubFileUpdate {
  content: {
    name: string;
    path: string;
    sha: string;
  };
  commit: {
    sha: string;
    message: string;
  };
}

/**
 * GitHub reference (branch)
 */
export interface GitHubRef {
  ref: string;
  object: {
    sha: string;
    type: string;
  };
}

/**
 * GitHub file content (from repos.getContent)
 */
export interface GitHubFileContent {
  name: string;
  path: string;
  sha: string;
  size: number;
  type: 'file' | 'dir' | 'symlink' | 'submodule';
  content?: string; // Base64 encoded
  encoding?: string;
  download_url: string | null;
  html_url: string;
}

/**
 * GitHub directory content item
 */
export interface GitHubContentItem {
  name: string;
  path: string;
  sha: string;
  size: number;
  type: 'file' | 'dir' | 'symlink' | 'submodule';
  download_url: string | null;
  html_url: string;
}

/**
 * GitHub issue
 */
export interface GitHubIssue {
  id: number;
  number: number;
  title: string;
  body: string | null;
  state: 'open' | 'closed';
  labels: Array<{
    id: number;
    name: string;
    color: string;
  }>;
  assignees: Array<{
    login: string;
    id: number;
  }>;
  html_url: string;
  created_at: string;
  updated_at: string;
}

/**
 * GitHub label
 */
export interface GitHubLabel {
  id: number;
  name: string;
  color: string;
  description: string | null;
}

/**
 * GitHub tree entry (for Git Tree API)
 */
export interface GitHubTreeEntry {
  path: string;
  mode: '100644' | '100755' | '040000' | '160000' | '120000';
  type: 'blob' | 'tree' | 'commit';
  sha?: string;
  content?: string;
}

/**
 * GitHub tree response
 */
export interface GitHubTree {
  sha: string;
  url: string;
  tree: Array<{
    path: string;
    mode: string;
    type: string;
    sha: string;
    size?: number;
    url: string;
  }>;
  truncated: boolean;
}

/**
 * GitHub commit object (from Git API)
 */
export interface GitHubCommitObject {
  sha: string;
  tree: {
    sha: string;
  };
  parents: Array<{
    sha: string;
  }>;
  message: string;
  author: {
    name: string;
    email: string;
    date: string;
  };
  committer: {
    name: string;
    email: string;
    date: string;
  };
}

/**
 * GitHub code search result
 */
export interface GitHubCodeSearchResult {
  total_count: number;
  incomplete_results: boolean;
  items: Array<{
    name: string;
    path: string;
    sha: string;
    html_url: string;
    repository: {
      name: string;
      full_name: string;
    };
    score: number;
  }>;
}

/**
 * GitHub PR review request response
 */
export interface GitHubReviewRequest {
  requested_reviewers: Array<{
    login: string;
    id: number;
  }>;
  requested_teams: Array<{
    slug: string;
    id: number;
  }>;
}

/**
 * GitHub repository creation options
 */
export interface GitHubCreateRepoOptions {
  name: string;
  description?: string;
  private?: boolean;
  auto_init?: boolean;
  gitignore_template?: string;
  license_template?: string;
}

/**
 * GitHub repository with extended metadata
 */
export interface GitHubRepoExtended extends GitHubRepo {
  description: string | null;
  private: boolean;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  watchers_count: number;
  created_at: string;
  updated_at: string;
  pushed_at: string;
  clone_url: string;
  ssh_url: string;
  html_url: string;
}
