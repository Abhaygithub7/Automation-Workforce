# Image Generation Design

**Date**: 2026-02-17
**Layer**: 6 — Image Generation (Core Module)

## Context

The system requires exactly 2 images per blog (1 banner + 1 in-article). Images are explanatory assets, not decorative. Strict visual constraints: no humans/faces/icons/emojis, max 1-2 visual elements per image, ample whitespace. Uses Gemini 2.5 Flash for generation.

## Decisions

- **Scope**: Core image module only — types, prompt builder, compliance validator, Gemini client interface + fake. Pipeline integration and DB table deferred.
- **Approach**: Layered services — separate modules for each concern, independently testable.
- **Gemini client**: Fake provider first, real integration later.

## Types (`src/image/types.ts`)

**ImageConcept** — what the image should show:
- `imageType`: `'banner' | 'in-article'`
- `visualElements`: string[] (1-2 max)
- `description`: string
- `placementHeading?`: string (H2 for in-article)

**ImagePrompt** — structured Gemini prompt:
- `mainPrompt`, `negativePrompt`, `layoutGuidance`, `styleGuidance`
- `dimensions`: `{ width: number; height: number }`

**GeneratedImage** — result from Gemini:
- `imageUrl`, `imageType`, `promptUsed`, `altText`, `caption`, `title`, `placementHeading?`

**ComplianceResult** — validation output:
- `passed`: boolean, `violations`: string[]

## Prompt Builder (`src/image/prompt-builder.ts`)

Pure function `buildImagePrompt(concept: ImageConcept): ImagePrompt`.

- Constructs mainPrompt from concept description + visual elements + mandatory positives (whitespace, balanced composition, minimal design, professional modern aesthetic)
- Always includes full banned list in negativePrompt (humans, faces, silhouettes, icons, emojis, badges, timelines, text overlays, clutter)
- Layout guidance: negative space, visual separation, centered with padding
- Dimensions: banner 1200x630, in-article 800x600

## Compliance Validator (`src/image/compliance.ts`)

**`validateImagePrompt(prompt: ImagePrompt): ComplianceResult`** — pre-generation check:
- Main prompt must not contain banned words
- Negative prompt must be present and non-empty

**`validateImageSet(images: GeneratedImage[]): ComplianceResult`** — post-generation check:
- Exactly 2 images (1 banner + 1 in-article)
- Alt text present and ≤ 125 chars
- Caption present
- Each prompt passes validateImagePrompt

## Gemini Client (`src/image/gemini-client.ts`)

- `GeminiImageClient` interface: `generate(prompt: ImagePrompt): Promise<{ imageUrl: string }>`
- `createFakeGeminiClient()` — deterministic fake with placeholder URLs
- `createGeminiClient(apiKey)` — stub for later

## Orchestrator (`src/image/generate-images.ts`)

`generateImages(input): Promise<GenerateImagesResult>`

Flow: validate 2 concepts (1 banner + 1 in-article) → build prompts → validate prompts → generate via Gemini → assemble results → validate set → return.

## Sprint Plan

### Sprint 28 — Image Types + Prompt Builder (~8 tests)
### Sprint 29 — Compliance Validator (~10 tests)
### Sprint 30 — Gemini Client + Orchestrator (~8 tests)
