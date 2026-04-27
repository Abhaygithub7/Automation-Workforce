import type { ImagePrompt, GeneratedImage, ComplianceResult } from './types.js';

const BANNED_WORDS = [
  'humans', 'human', 'faces', 'face', 'people', 'person',
  'silhouettes', 'silhouette', 'characters', 'character',
  'icons', 'icon', 'emojis', 'emoji',
  'smartphone', 'laptop', 'phone', 'envelope', 'chat bubble',
];

export function validateImagePrompt(prompt: ImagePrompt): ComplianceResult {
  const violations: string[] = [];
  const mainLower = prompt.mainPrompt.toLowerCase();

  for (const word of BANNED_WORDS) {
    if (mainLower.includes(word)) {
      violations.push(`Main prompt contains banned word: "${word}"`);
    }
  }

  if (!prompt.negativePrompt || prompt.negativePrompt.trim().length === 0) {
    violations.push('Negative prompt is empty');
  }

  return {
    passed: violations.length === 0,
    violations,
  };
}

export function validateImageSet(images: GeneratedImage[]): ComplianceResult {
  const violations: string[] = [];

  if (images.length !== 2) {
    violations.push(`Expected exactly 2 images, got ${images.length}`);
  }

  const bannerCount = images.filter((img) => img.imageType === 'banner').length;
  const inArticleCount = images.filter((img) => img.imageType === 'in-article').length;

  if (bannerCount !== 1) {
    violations.push(`Expected exactly 1 banner image, got ${bannerCount}`);
  }
  if (inArticleCount !== 1) {
    violations.push(`Expected exactly 1 in-article image, got ${inArticleCount}`);
  }

  for (const img of images) {
    if (!img.altText || img.altText.trim().length === 0) {
      violations.push(`${img.imageType} image is missing alt text`);
    } else if (img.altText.length > 125) {
      violations.push(`${img.imageType} image alt text exceeds 125 characters (${img.altText.length})`);
    }

    if (!img.caption || img.caption.trim().length === 0) {
      violations.push(`${img.imageType} image is missing caption`);
    }

    const promptResult = validateImagePrompt(img.promptUsed);
    if (!promptResult.passed) {
      violations.push(...promptResult.violations.map((v) => `${img.imageType}: ${v}`));
    }
  }

  return {
    passed: violations.length === 0,
    violations,
  };
}
