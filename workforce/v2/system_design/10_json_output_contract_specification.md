# AI Blog Workforce System
## File 10 — JSON Output Contract Specification

---

# 1. Purpose of the JSON Output Contract

The JSON Output Contract defines the exact structure used to:

- Transfer finalized blog content to Webflow CMS
- Ensure deterministic publication formatting
- Preserve structured metadata
- Maintain image integrity
- Preserve SEO configuration

Markdown remains the canonical content format internally.

JSON is generated only after full validation PASS.

---

# 2. Conversion Trigger

JSON conversion occurs during:

Phase 12 — JSON Export & Session Closure

Preconditions:

- Validation status = PASS
- Exactly 2 compliant images
- All required metadata present

If validation fails → JSON is not generated.

---

# 3. Canonical Markdown Source

The system maintains a final_markdown field in blog_sessions.

JSON must be derived from this canonical Markdown.

No manual content rewriting during conversion.

---

# 4. Top-Level JSON Structure

```
{
  "title": "string",
  "slug": "string",
  "meta_title": "string",
  "meta_description": "string",
  "banner_image": { ... },
  "content_markdown": "string",
  "inline_image": { ... },
  "faq": [ ... ],
  "schema": { ... },
  "internal_links": [ ... ],
  "external_links": [ ... ]
}
```

All fields must be present.
Optional sections use empty arrays or null values, not omitted keys.

---

# 5. Title & Slug Rules

## title

- Derived from H1
- Cleaned of Markdown markers
- Must match validated H1

## slug

- Lowercase
- Hyphen-separated
- Derived from primary keyword
- No special characters
- Deterministic generation

---

# 6. Meta Fields

## meta_title

- Derived from SEO blueprint
- Must match validated version
- No truncation beyond allowed character range

## meta_description

- Derived from SEO blueprint
- Must match validated version

No regeneration allowed during JSON export.

---

# 7. Banner Image Block

Structure:

```
"banner_image": {
  "url": "string",
  "alt": "string",
  "caption": "string",
  "title": "string",
  "visual_type": "pain | contrast | process | framework | comparison | concept"
}
```

Rules:

- Must reference image_url from blog_images table
- Must include alt text
- Must include caption
- Must include title

---

# 8. Inline Image Block

Structure:

```
"inline_image": {
  "url": "string",
  "alt": "string",
  "caption": "string",
  "title": "string",
  "visual_type": "pain | contrast | process | framework | comparison | concept",
  "placement_after_heading": "string"
}
```

Rules:

- placement_after_heading must match existing H2 in content
- Must not duplicate banner placement

---

# 9. content_markdown

Contains:

- Full blog content
- Heading hierarchy
- Image placement markers removed
- Proper Markdown formatting

Must not include:

- Internal processing comments
- Agent notes
- Debug markers

---

# 10. FAQ Array

Structure:

```
"faq": [
  {
    "question": "string",
    "answer": "string"
  }
]
```

Rules:

- Included only if required by SEO blueprint
- Questions must match validated FAQ section
- Answers must match Markdown content

If no FAQ required:

"faq": []

---

# 11. Schema Object

Structure:

```
"schema": {
  "@context": "https://schema.org",
  "@type": "Article",
  ...additional schema fields
}
```

Rules:

- Must match schema defined in SEO blueprint
- FAQ schema included if FAQ present
- No schema hallucination

---

# 12. Internal Links Array

Structure:

```
"internal_links": [
  {
    "url": "string",
    "anchor_text": "string"
  }
]
```

Rules:

- URLs must exist in client_urls table
- Anchor text must match content
- No duplicate entries

---

# 13. External Links Array

Structure:

```
"external_links": [
  {
    "url": "string",
    "anchor_text": "string"
  }
]
```

Rules:

- URLs must exist in external_authority_urls table
- Must be relevant and validated
- No fabricated links

---

# 14. Deterministic Generation Rules

JSON generation must:

- Use validated state only
- Pull image metadata from blog_images
- Pull link data from approved URL tables
- Not modify wording
- Not regenerate content

If mismatch detected during conversion:

- Abort export
- Log error
- Mark session as failed

---

# 15. Validation Cross-Check

Before finalizing JSON:

System verifies:

- Title matches H1
- Word count unchanged
- Images referenced correctly
- All links valid
- FAQ consistency

---

# 16. Error Handling

If JSON serialization fails:

- Log serialization error
- Do not mark session complete
- Flag for manual review

If schema invalid:

- Fail export
- Return to SEO team

---

# 17. Logging & Persistence

After successful export:

- Store final_json in blog_sessions
- Update status = completed
- Record timestamp

---

# 18. Future Extension Considerations

Possible additions:

- Multi-language field support
- Structured blocks for CMS components
- A/B test metadata fields
- Image responsive size variants

Not implemented in Phase 1.

---

# 19. Summary

The JSON Output Contract ensures:

- Deterministic CMS compatibility
- Structured SEO metadata
- Image integrity
- URL governance compliance
- No hallucinated data
- No post-validation mutation

JSON export is a controlled, final step in the orchestration pipeline.

---

End of File 10

