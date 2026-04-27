import type { ImageConcept, GeneratedImage, ComplianceResult } from './types.js';
import type { GeminiImageClient } from './gemini-client.js';
import { buildImagePrompt } from './prompt-builder.js';
import { validateImagePrompt, validateImageSet } from './compliance.js';

export interface ImageMetadata {
  altText: string;
  caption: string;
  title: string;
}

export interface GenerateImagesInput {
  concepts: ImageConcept[];
  metadata: ImageMetadata[];
  geminiClient: GeminiImageClient;
}

export interface GenerateImagesResult {
  images: GeneratedImage[];
  compliance: ComplianceResult;
}

export async function generateImages(input: GenerateImagesInput): Promise<GenerateImagesResult> {
  const { concepts, metadata, geminiClient } = input;

  // 1. Validate we have exactly 2 concepts (1 banner, 1 in-article)
  if (concepts.length !== 2) {
    return {
      images: [],
      compliance: { passed: false, violations: [`Expected exactly 2 concepts, got ${concepts.length}`] },
    };
  }

  const bannerCount = concepts.filter((c) => c.imageType === 'banner').length;
  const inArticleCount = concepts.filter((c) => c.imageType === 'in-article').length;
  if (bannerCount !== 1 || inArticleCount !== 1) {
    return {
      images: [],
      compliance: { passed: false, violations: ['Concepts must include exactly 1 banner and 1 in-article'] },
    };
  }

  // 2. Build prompts
  const prompts = concepts.map((c) => buildImagePrompt(c));

  // 3. Validate prompts — fail early
  const promptViolations: string[] = [];
  for (const prompt of prompts) {
    const result = validateImagePrompt(prompt);
    if (!result.passed) {
      promptViolations.push(...result.violations);
    }
  }
  if (promptViolations.length > 0) {
    return {
      images: [],
      compliance: { passed: false, violations: promptViolations },
    };
  }

  // 4. Generate images
  const generated = await Promise.all(
    prompts.map((p) => geminiClient.generate(p)),
  );

  // 5. Assemble results
  const images: GeneratedImage[] = concepts.map((concept, i) => ({
    imageUrl: generated[i].imageUrl,
    imageType: concept.imageType,
    promptUsed: prompts[i],
    altText: metadata[i].altText,
    caption: metadata[i].caption,
    title: metadata[i].title,
    placementHeading: concept.placementHeading,
  }));

  // 6. Validate final set
  const compliance = validateImageSet(images);

  return { images, compliance };
}
