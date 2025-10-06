/**
 * Component Entity Types
 * Defines TypeScript interfaces for generated React components.
 */

/**
 * Asset type - supported image formats
 */
export type AssetType = 'png' | 'svg' | 'jpg';

/**
 * Component asset - represents an image or icon used in the component
 */
export interface ComponentAsset {
  /** Asset filename (e.g., 'icon-close.png') */
  filename: string;

  /** Asset URL from Figma export API */
  url: string;

  /** Downloaded asset data (base64 encoded, optional) */
  data?: string;

  /** Asset type/format */
  type: AssetType;
}

/**
 * Component entity - represents a generated React component with metadata
 */
export interface Component {
  /** Component name (PascalCase, derived from Figma frame name) */
  name: string;

  /** TypeScript/JSX component code */
  code: string;

  /** CSS code (only if stylePreference = 'css') */
  css?: string;

  /** Associated image assets (icons, images) */
  assets: ComponentAsset[];

  /** Props interface definition (TypeScript) */
  propsInterface: string;

  /** JSDoc documentation comment */
  documentation: string;

  /** Generated Storybook story (optional) */
  storybook?: string;
}

/**
 * Component generation parameters - input for LLM prompt
 */
export interface ComponentGenerationParams {
  /** Figma frame name */
  frameName: string;

  /** Frame dimensions (width x height in pixels) */
  dimensions: {
    width: number;
    height: number;
  };

  /** Frame background color (hex) */
  backgroundColor?: string;

  /** Child nodes metadata (text, shapes, etc.) */
  children: Array<{
    type: string;
    name: string;
    properties: Record<string, any>;
  }>;

  /** Style preference */
  stylePreference: 'tailwind' | 'css';

  /** Exported image URLs from Figma */
  imageUrls: string[];
}

/**
 * Component validation result - output from TypeScript compiler check
 */
export interface ComponentValidationResult {
  /** Whether the component code is valid TypeScript */
  valid: boolean;

  /** Compilation errors (if any) */
  errors?: string[];

  /** Warnings (non-blocking issues) */
  warnings?: string[];
}
