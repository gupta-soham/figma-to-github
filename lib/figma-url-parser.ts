/**
 * Figma URL Parser Utility
 * 
 * Parses Figma component selection URLs to extract file ID and node IDs.
 * Supports both URL format and manual node ID input for backward compatibility.
 * 
 * Example URL:
 * https://www.figma.com/design/5f6S8RnHn09TvOHcJbNubT/Assignment--Copy-?node-id=1032-95&t=AeRqHfCZnDVwBIAL-4
 * 
 * Extracts:
 * - File ID: 5f6S8RnHn09TvOHcJbNubT
 * - Node ID: 1032-95 → converts to → 1032:95
 */

/**
 * Complete parsed Figma URL data
 */
export interface ParsedFigmaUrl {
  /** Figma file ID extracted from URL */
  fileId: string;

  /** Full Figma file URL (reconstructed without query params) */
  fileUrl: string;

  /** Array of node IDs in colon format */
  nodeIds: string[];
}

/**
 * Parses a complete Figma component selection URL
 * Extracts both file ID and node IDs from a single URL
 * 
 * @param url - Figma component selection URL
 * @returns Parsed file ID, file URL, and node IDs
 * 
 * @example
 * parseCompleteFigmaUrl("https://www.figma.com/design/ABC123/Test?node-id=1032-95")
 * // Returns: { fileId: "ABC123", fileUrl: "https://www.figma.com/design/ABC123/Test", nodeIds: ["1032:95"] }
 */
export function parseCompleteFigmaUrl(url: string): ParsedFigmaUrl {
  try {
    const urlObj = new URL(url);

    // Validate it's a Figma URL
    if (urlObj.hostname !== 'www.figma.com' && urlObj.hostname !== 'figma.com') {
      throw new Error('Must be a valid Figma URL (figma.com domain)');
    }

    // Extract file ID from path: /design/{fileId}/... or /file/{fileId}/...
    const pathPattern = /^\/(design|file)\/([a-zA-Z0-9]+)/;
    const pathMatch = urlObj.pathname.match(pathPattern);

    if (!pathMatch || !pathMatch[2]) {
      throw new Error('Invalid Figma URL format. Expected /design/{fileId} or /file/{fileId}');
    }

    const fileId = pathMatch[2];
    const fileUrl = `${urlObj.protocol}//${urlObj.hostname}${urlObj.pathname}`;

    // Extract node IDs from query parameter
    const nodeIdParam = urlObj.searchParams.get('node-id');
    if (!nodeIdParam) {
      throw new Error('No node-id parameter found in Figma URL. Right-click a frame → Copy link');
    }

    const nodeIds = nodeIdParam
      .split(',')
      .map(id => id.trim())
      .filter(id => id.length > 0)
      .map(id => convertDashToColon(id));

    return {
      fileId,
      fileUrl,
      nodeIds,
    };
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Invalid Figma URL format');
  }
}

/**
 * Extracts file ID from a Figma URL
 * 
 * @param url - Figma URL (file or design)
 * @returns File ID
 * 
 * @example
 * extractFileIdFromUrl("https://www.figma.com/design/ABC123/Test")
 * // Returns: "ABC123"
 */
export function extractFileIdFromUrl(url: string): string {
  const parsed = parseCompleteFigmaUrl(url);
  return parsed.fileId;
}

/**
 * Parses Figma input (URL or manual node IDs) and returns normalized node IDs
 * 
 * @param input - Either a Figma component selection URL or comma-separated node IDs
 * @returns Array of node IDs in colon format (e.g., ["1032:95", "123:456"])
 * 
 * @example
 * // URL input
 * parseFigmaInput("https://www.figma.com/design/ABC?node-id=1032-95")
 * // Returns: ["1032:95"]
 * 
 * @example
 * // Manual node IDs
 * parseFigmaInput("123:456, 789:012")
 * // Returns: ["123:456", "789:012"]
 */
export function parseFigmaInput(input: string): string[] {
  const trimmedInput = input.trim();

  // Check if input is a URL
  if (trimmedInput.startsWith('http://') || trimmedInput.startsWith('https://')) {
    return parseNodeIdsFromUrl(trimmedInput);
  }

  // Otherwise, treat as comma-separated node IDs
  return trimmedInput
    .split(',')
    .map(id => id.trim())
    .filter(id => id.length > 0)
    .map(id => normalizeNodeId(id));
}

/**
 * Extracts node IDs from a Figma URL
 * 
 * @param url - Figma component selection URL
 * @returns Array of node IDs in colon format
 */
function parseNodeIdsFromUrl(url: string): string[] {
  try {
    const urlObj = new URL(url);
    const nodeIdParam = urlObj.searchParams.get('node-id');

    if (!nodeIdParam) {
      throw new Error('No node-id parameter found in Figma URL');
    }

    // Handle potential multiple node IDs (comma-separated in the parameter)
    return nodeIdParam
      .split(',')
      .map(id => id.trim())
      .filter(id => id.length > 0)
      .map(id => convertDashToColon(id));
  } catch (error) {
    if (error instanceof Error && error.message.includes('node-id')) {
      throw error;
    }
    throw new Error('Invalid Figma URL format');
  }
}

/**
 * Converts dash-format node ID to colon format
 * Figma URLs use dash format (1032-95) but API expects colon format (1032:95)
 * 
 * @param nodeId - Node ID in dash or colon format
 * @returns Node ID in colon format
 */
function convertDashToColon(nodeId: string): string {
  // Replace the first dash with a colon
  // Pattern: 1032-95 → 1032:95
  return nodeId.replace('-', ':');
}

/**
 * Normalizes a node ID to ensure it's in the correct format
 * 
 * @param nodeId - Node ID to normalize
 * @returns Normalized node ID in colon format
 */
function normalizeNodeId(nodeId: string): string {
  // If already in colon format, return as-is
  if (nodeId.includes(':')) {
    return nodeId;
  }

  // If in dash format, convert to colon
  if (nodeId.includes('-')) {
    return convertDashToColon(nodeId);
  }

  // Otherwise return as-is (might be invalid, let validation handle it)
  return nodeId;
}

/**
 * Validates if a string is a valid Figma component selection URL
 * 
 * @param input - String to validate
 * @returns True if valid Figma URL with node-id parameter
 */
export function isFigmaSelectionUrl(input: string): boolean {
  try {
    const url = new URL(input);
    return (
      (url.hostname === 'www.figma.com' || url.hostname === 'figma.com') &&
      (url.pathname.startsWith('/design/') || url.pathname.startsWith('/file/')) &&
      url.searchParams.has('node-id')
    );
  } catch {
    return false;
  }
}

/**
 * Validates if node IDs are in the correct format
 * 
 * @param nodeIds - Array of node IDs to validate
 * @returns True if all node IDs are valid
 */
export function validateNodeIds(nodeIds: string[]): boolean {
  if (nodeIds.length === 0) {
    return false;
  }

  // Node IDs should match format: digits:digits or digits-digits
  const nodeIdPattern = /^\d+[:]\d+$/;

  return nodeIds.every(id => nodeIdPattern.test(id));
}
