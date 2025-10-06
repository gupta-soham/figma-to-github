/**
 * Figma Client Types
 * TypeScript interfaces for Figma REST API v1 responses.
 */

/**
 * Figma file metadata response
 */
export interface FigmaFile {
  name: string;
  lastModified: string;
  thumbnailUrl: string;
  version: string;
  document: FigmaNode;
}

/**
 * Figma node (frame, component, etc.)
 */
export interface FigmaNode {
  id: string;
  name: string;
  type: 'DOCUMENT' | 'CANVAS' | 'FRAME' | 'COMPONENT' | 'RECTANGLE' | 'TEXT' | 'GROUP' | 'VECTOR';
  children?: FigmaNode[];
  fills?: FigmaFill[];
  strokes?: FigmaStroke[];
  absoluteBoundingBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  backgroundColor?: FigmaColor;
}

/**
 * Figma color
 */
export interface FigmaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

/**
 * Figma fill
 */
export interface FigmaFill {
  type: 'SOLID' | 'GRADIENT_LINEAR' | 'GRADIENT_RADIAL' | 'IMAGE';
  color?: FigmaColor;
  opacity?: number;
}

/**
 * Figma stroke
 */
export interface FigmaStroke {
  type: 'SOLID';
  color: FigmaColor;
  weight?: number;
}

/**
 * Figma image export response
 */
export interface FigmaImageExport {
  [nodeId: string]: string | null;
}

/**
 * Figma image export options
 */
export interface FigmaImageExportOptions {
  format?: 'png' | 'svg' | 'jpg';
  scale?: 1 | 2 | 4;
}

/**
 * Figma user info (for token validation)
 */
export interface FigmaUser {
  id: string;
  email: string;
  handle: string;
}

/**
 * Figma API error response
 */
export interface FigmaApiError {
  status: number;
  err: string;
}
