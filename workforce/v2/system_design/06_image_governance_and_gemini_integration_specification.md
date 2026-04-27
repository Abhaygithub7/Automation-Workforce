# AI Blog Workforce System
## File 06 — Image Governance & Gemini Integration Specification

---

# 1. Purpose of the Image System

The Image System exists to:

- Improve reader comprehension
- Visually clarify complex ideas
- Reinforce strategic positioning when appropriate
- Enhance accessibility
- Maintain professional brand presentation

Images are explanatory assets, not decorative elements.

Every blog must contain exactly:

1. One banner image
2. One in-article explanatory image

No additional images are allowed in Phase 1.

---

# 2. Core Design Philosophy

Images must:

- Explain one clear concept
- Contain a maximum of 1–2 visual elements
- Use professional, modern styling
- Include ample whitespace
- Avoid visual clutter
- Fit cleanly within frame boundaries

Images must not:

- Contain humans, faces, silhouettes, or characters
- Include generic icons such as phone, chat bubble, envelope, smartphone, laptop icon style visuals
- Include emojis
- Include notification badges
- Include random or irrelevant numbers
- Use timeline-style layouts
- Use complex multi-chart data visualizations
- Use decorative or abstract symbolism unrelated to content

Violations trigger hard validation failure.

---

# 3. Banner Image Strategy Rules

Banner image may represent:

- A primary pain point
- A contrast between approaches
- The core keyword concept

Text overlays:

- Rarely used
- Allowed only if directly explanatory
- Must not dominate composition
- Must not block visual elements
- Must preserve spacing and balance

If text overlay used:

- Must use US number formatting
- Must be minimal
- Must support understanding

---

# 4. In-Article Image Strategy Rules

The in-article image is dynamically selected based on highest explanatory leverage.

Selection logic considers:

- Cognitive load of section
- Process explanation need
- Framework clarification
- Comparison clarity
- Misconception correction

Only one section is selected.

Image must increase comprehension of that section.

---

# 5. Image Team Structure

## 5.1 Image Team Manager

Responsibilities:

- Approve image strategy
- Ensure compliance with all constraints
- Coordinate with SEO and Editorial teams
- Approve final prompts before generation

---

## 5.2 Visual Opportunity Analyzer

Responsibilities:

- Identify banner direction
- Identify in-article placement
- Justify explanatory value

Output format:

```
Banner Direction:
Type:
Section Supported:
Rationale:

In-Article Placement:
Section Heading:
Visualization Type:
Rationale:
```

---

## 5.3 Visual Concept Designer

Responsibilities:

- Define exactly 1–2 visual elements
- Ensure clarity and simplicity
- Eliminate unnecessary elements

Output format:

```
Image Type:
Primary Concept:
Element 1:
Element 2:
What Reader Understands After Viewing:
Why This Improves Comprehension:
```

---

## 5.4 Gemini Prompt Engineer

Responsibilities:

- Translate concept into Gemini 2.5 Flash Image prompt
- Enforce all hard constraints
- Explicitly describe spacing and composition
- Include negative constraints

Prompt must explicitly include:

- Ample negative space
- Balanced composition
- Uncluttered layout
- Clear visual separation
- Minimal design

Negative constraints must explicitly forbid:

- Humans
- Faces
- Icons
- Emojis
- Timeline visuals
- Clutter

---

## 5.5 Accessibility & Metadata Engineer

Responsibilities:

- Write alt text
- Write caption
- Write image title
- Ensure WCAG-aligned accessibility clarity

Alt text rules:

- Describe meaning, not design
- Avoid phrases like "image of"
- Be concise but informative
- Reflect explanatory value

---

# 6. Gemini Integration Flow

## Step 1 — Concept Lock

Image concept approved during Phase 7 of execution.

## Step 2 — Prompt Construction

Gemini Prompt Engineer generates:

```
Prompt:
Negative Constraints:
Layout Guidance:
Style Guidance:
Dimensions:
```

## Step 3 — API Invocation

Gemini 2.5 Flash Image API called with:

- prompt
- negative prompt
- size
- style parameters

## Step 4 — Storage

Generated image stored in:

blog_images table

Fields include:

- image_type
- visual_type
- prompt_used
- alt_text
- caption
- title
- placement_heading
- compliance_passed

Image file URL stored, not binary data.

---

# 7. Markdown Insertion Rules

Banner image:

- Inserted at top of article
- Must include alt text

In-article image:

- Inserted after specified H2 section
- Must include alt text

Markdown must include structured reference markers for JSON conversion.

---

# 8. Validation Enforcement

Visual Compliance Auditor checks:

- Exactly 2 images exist
- Each image has ≤ 2 elements
- No humans referenced in prompt
- No banned elements
- Spacing guidance included
- Text overlay rare and minimal
- Accessibility metadata present

Accessibility Auditor checks:

- Alt text meaningful
- Alt text not empty
- No decorative-only alt text

Hard fail if violations detected.

---

# 9. Logging Requirements

Each image generation logs:

- Prompt text
- Negative prompt
- Execution time
- Image dimensions
- Compliance result

Stored in agent_logs and blog_images tables.

---

# 10. Future Performance Tracking (Phase 2)

Potential tracking metrics:

- Scroll depth changes
- Engagement differences
- CTR influence
- Conversion impact

Image performance metrics stored separately for learning model.

Not implemented in Phase 1.

---

# 11. Summary

The Image Governance System ensures:

- Strict design compliance
- Clear explanatory visuals
- Accessibility integration
- Deterministic validation
- Clean Gemini API integration
- No decorative or generic imagery

Images are functional communication tools within the content system.

---

En