# AI Blog Workforce System
## File 05 — SERP Intelligence System Specification

---

# 1. Purpose of the SERP & GEO Intelligence Layer

The SERP & GEO Intelligence System exists to:

- Understand what Google currently rewards for a given keyword cluster
- Understand what AI search engines (Google AI Overviews, Perplexity, ChatGPT search) cite and surface
- Extract structural and topical patterns from top-ranking content
- Extract GEO signals: entity density, citation-ready structures, factual claim patterns
- Identify content gaps and differentiation opportunities
- Inform SEO, Editorial, and Marketing strategy without copying competitors

This system is strictly analytical.

Raw competitor content is never exposed to drafting agents.

---

# 2. Trigger Point in Execution Flow

The SERP Intelligence phase occurs after:

- Keyword cluster approval
- Search intent classification

It must occur before:

- Strategic roundtable
- Outline construction

No SERP scraping occurs before keyword approval.

---

# 3. High-Level Flow

1. Keyword cluster finalized
2. Top 3 ranking URLs retrieved
3. URLs scraped via Firecrawl API or markdown.new/[URL]
4. Raw markdown stored in database
5. Structural Extraction Agent processes content
6. Structured insights stored
7. Insights injected into shared workspace state

---

# 4. Top 3 Retrieval Logic

## Objective

Identify the top 3 organic ranking articles for the exact keyword cluster representing customer intent.

## Requirements

- Exclude ads
- Exclude YouTube
- Exclude forums unless dominant intent
- Prefer editorial articles
- Avoid brand’s own domain

## Caching Rule

If keyword cluster exists in cache and is less than defined freshness window (for example 14 days):

- Reuse existing SERP data
- Skip scraping

If expired:

- Re-scrape
- Overwrite cache

SERP intelligence may be shared globally across clients because rankings reflect general search behavior.

---

# 5. Scraping Layer

## Tooling

- Firecrawl API
OR
- markdown.new/[URL]

## Storage Table

### serp_sources

Fields:

- id
- session_id
- keyword_cluster
- url
- title
- meta_description
- domain
- markdown_content
- word_count
- scraped_at

Raw markdown is stored but not injected into drafting prompts.

---

# 6. Structural Extraction Agent

This is a hybrid analytical layer.

It performs:

### Deterministic Extraction

- Word count
- Heading structure (H1–H4 depth)
- FAQ detection
- Table detection
- List density
- Schema hints

### LLM-Assisted Synthesis

- Common topical themes
- Recurring subtopics
- Entity frequency
- Content depth modeling
- Observed structural patterns
- Content gaps relative to keyword cluster

### GEO Signal Extraction

- Entity density per section (named concepts, tools, frameworks, definitions)
- Citation-ready patterns (concise factual statements, clear definitions, quotable summaries)
- Structured claim formatting (how top content presents verifiable assertions)
- Definition patterns (how terms are introduced and explained)
- Source attribution patterns (how competitors reference data and authority)

---

# 7. Structured Output Schema

Stored in table:

### serp_structural_analysis

Fields:

- id
- session_id
- keyword_cluster
- average_word_count
- heading_patterns
- faq_presence
- schema_types_detected
- readability_estimate
- topical_entities
- recurring_themes
- structural_pattern_summary
- content_gaps_detected
- geo_entity_density_avg
- geo_citation_patterns
- geo_definition_patterns
- created_at

Example output structure:

```
Topical Themes:
- Theme 1
- Theme 2

Structural Pattern:
- Intro definition
- Problem explanation
- Step-by-step process
- Comparison
- FAQ section

Average Word Count: 1850

Common Entities:
- Entity A
- Entity B

Content Gaps:
- Weak coverage of X
- No practical example of Y
```

---

# 8. Data Exposure Rules

Drafting agents must never see:

- Raw competitor markdown
- Full paragraphs from scraped sources

Drafting agents may see only:

- Aggregated structural patterns
- Theme summaries
- Identified gaps
- Average content depth signals

This protects against plagiarism and content leakage.

---

# 9. Integration with SEO Team

SEO Team Manager uses SERP & GEO insights to:

- Define minimum content depth
- Define section requirements
- Identify differentiation angle
- Decide FAQ necessity
- Strengthen entity coverage
- Set GEO entity density targets
- Define citation-ready formatting requirements
- Identify quotable statement opportunities for AI search visibility

SERP and GEO signals influence but do not dictate final structure.

Simon has final approval.

---

# 10. Integration with Editorial Team

Editorial Team uses:

- Structural pattern summary
- Content depth benchmark

They must:

- Avoid copying structure blindly
- Ensure logical flow aligned with ICP

---

# 11. Integration with Marketing Team

Marketing Team uses:

- Recurring themes
- Competitor emphasis areas

To identify:

- Differentiation opportunities
- Underrepresented value propositions

---

# 12. External Linking Governance

If SERP URLs are deemed authoritative and helpful:

1. They are inserted into external_authority_urls table
2. Assigned trust_score
3. Categorized by topic

Only after insertion may agents use them.

No direct linking from scraped content without database insertion.

---

# 13. Performance & Cost Controls

To reduce scraping cost:

- Cache by keyword_cluster
- Store shared SERP results
- Limit to top 3 results only

If keyword cluster changes during strategic phase:

- SERP must re-run before advancing

---

# 14. Risk Mitigation

The system must prevent:

- Content copying
- Structural mimicry
- Overfitting to one competitor
- Ignoring ICP needs
- Ignoring brand differentiation

SERP data is advisory, not prescriptive.

---

# 15. Future Learning Extension

SERP insights may later be compared against:

- Performance metrics
- CTR trends
- Ranking improvements

This enables:

- Pattern reinforcement
- Gap exploitation strategies

Not implemented in Phase 1.

---

# 16. Summary

The SERP & GEO Intelligence System:

- Collects top 3 ranking content
- Extracts structural signals for traditional SERP optimization
- Extracts GEO signals for AI search visibility optimization
- Identifies themes and gaps
- Feeds controlled insights to teams
- Prevents plagiarism
- Uses caching to control cost
- Integrates with URL governance

It strengthens both SEO precision and AI visibility without sacrificing originality.

---

End of File 05

