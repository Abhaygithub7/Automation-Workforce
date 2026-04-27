import type { ImageConcept, ImagePrompt } from './types.js';

const BANNED_ELEMENTS = [
  'no humans', 'no faces', 'no silhouettes', 'no characters',
  'no icons', 'no emojis', 'no notification badges',
  'no timeline layouts', 'no text overlays', 'no clutter',
  'no smartphones', 'no laptops', 'no phone icons',
  'no envelope icons', 'no chat bubble icons',
];

const BANNER_DIMENSIONS = { width: 1200, height: 630 };
const IN_ARTICLE_DIMENSIONS = { width: 800, height: 600 };

export function buildImagePrompt(concept: ImageConcept): ImagePrompt {
  const elementsDescription = concept.visualElements.join(' and ');

  const mainPrompt = [
    `Professional visualization of ${concept.description}`,
    `featuring ${elementsDescription}.`,
    'Ample whitespace, balanced composition, minimal design, professional modern aesthetic.',
  ].join(' ');

  const negativePrompt = BANNED_ELEMENTS.join(', ');

  const layoutGuidance = 'Ample negative space, clear visual separation between elements, uncluttered layout, elements centered with generous padding.';

  const styleGuidance = 'Professional, modern, clean, minimal aesthetic. Muted color palette with one accent color.';

  const dimensions = concept.imageType === 'banner' ? BANNER_DIMENSIONS : IN_ARTICLE_DIMENSIONS;

  return {
    mainPrompt,
    negativePrompt,
    layoutGuidance,
    styleGuidance,
    dimensions,
  };
}
