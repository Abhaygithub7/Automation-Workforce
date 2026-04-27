export interface ImageConcept {
  imageType: 'banner' | 'in-article';
  visualElements: string[];
  description: string;
  placementHeading?: string;
}

export interface ImagePrompt {
  mainPrompt: string;
  negativePrompt: string;
  layoutGuidance: string;
  styleGuidance: string;
  dimensions: { width: number; height: number };
}

export interface GeneratedImage {
  imageUrl: string;
  imageType: 'banner' | 'in-article';
  promptUsed: ImagePrompt;
  altText: string;
  caption: string;
  title: string;
  placementHeading?: string;
}

export interface ComplianceResult {
  passed: boolean;
  violations: string[];
}
