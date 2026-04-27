import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { createInMemoryRepository } from '../../src/database/repository.js';
import type { PublishedBlogRecord, BlogImageRecord } from '../../src/database/repository.js';

// --- Migration tests ---

describe('004_content_tables migration', () => {
  const sql = readFileSync(join(__dirname, '../../migrations/004_content_tables.sql'), 'utf-8');

  it('creates published_blogs_index table', () => {
    expect(sql).toContain('CREATE TABLE');
    expect(sql).toContain('published_blogs_index');
  });

  it('creates blog_images table', () => {
    expect(sql).toContain('blog_images');
  });

  it('includes status check constraint on published_blogs_index', () => {
    expect(sql).toContain('active');
    expect(sql).toContain('retired');
  });

  it('includes unique constraint on blog_images (session_id, image_type)', () => {
    expect(sql).toMatch(/UNIQUE.*session_id.*image_type/s);
  });
});

// --- Repository tests ---

function makePublishedBlog(overrides?: Partial<PublishedBlogRecord>): Omit<PublishedBlogRecord, 'id' | 'createdAt'> {
  return {
    clientId: 'client-1',
    url: 'https://example.com/blog/ai-tools',
    primaryKeyword: 'ai tools',
    intent: 'informational',
    summary: 'A guide to AI tools',
    performanceScore: 85,
    internalLinksUsed: ['/blog/strategy'],
    status: 'active',
    ...overrides,
  };
}

function makeBlogImage(overrides?: Partial<BlogImageRecord>): Omit<BlogImageRecord, 'id' | 'createdAt'> {
  return {
    sessionId: 'session-1',
    imageType: 'banner',
    visualType: 'concept',
    placementHeading: undefined,
    promptUsed: 'A minimalist concept illustration',
    negativePrompt: 'no humans, no faces',
    altText: 'Concept illustration',
    caption: 'A visual concept',
    title: 'Concept Banner',
    imageUrl: 'https://cdn.example.com/banner.png',
    width: 1200,
    height: 630,
    compliancePassed: true,
    ...overrides,
  };
}

describe('Published Blogs Repository', () => {
  it('saves and retrieves a published blog', async () => {
    const repo = createInMemoryRepository();

    const saved = await repo.savePublishedBlog(makePublishedBlog());

    expect(saved.id).toBeDefined();
    expect(saved.primaryKeyword).toBe('ai tools');

    const found = await repo.getPublishedBlog(saved.id);
    expect(found).not.toBeNull();
    expect(found!.url).toBe('https://example.com/blog/ai-tools');
  });

  it('lists published blogs by client', async () => {
    const repo = createInMemoryRepository();

    await repo.savePublishedBlog(makePublishedBlog({ clientId: 'client-1' }));
    await repo.savePublishedBlog(makePublishedBlog({ clientId: 'client-1', url: '/blog/other', primaryKeyword: 'other' }));
    await repo.savePublishedBlog(makePublishedBlog({ clientId: 'client-2', url: '/blog/c2' }));

    const blogs = await repo.listPublishedBlogs('client-1');
    expect(blogs).toHaveLength(2);
  });

  it('filters published blogs by status', async () => {
    const repo = createInMemoryRepository();

    await repo.savePublishedBlog(makePublishedBlog({ status: 'active' }));
    await repo.savePublishedBlog(makePublishedBlog({ url: '/retired', status: 'retired', primaryKeyword: 'old' }));

    const active = await repo.listPublishedBlogs('client-1', 'active');
    expect(active).toHaveLength(1);
    expect(active[0].status).toBe('active');
  });
});

describe('Blog Images Repository', () => {
  it('saves and retrieves a blog image', async () => {
    const repo = createInMemoryRepository();

    const saved = await repo.saveBlogImage(makeBlogImage());

    expect(saved.id).toBeDefined();
    expect(saved.imageType).toBe('banner');

    const images = await repo.getBlogImages('session-1');
    expect(images).toHaveLength(1);
  });

  it('retrieves images by session', async () => {
    const repo = createInMemoryRepository();

    await repo.saveBlogImage(makeBlogImage({ sessionId: 'session-1', imageType: 'banner' }));
    await repo.saveBlogImage(makeBlogImage({ sessionId: 'session-1', imageType: 'in_article' }));
    await repo.saveBlogImage(makeBlogImage({ sessionId: 'session-2', imageType: 'banner' }));

    const images = await repo.getBlogImages('session-1');
    expect(images).toHaveLength(2);
  });

  it('enforces unique session_id + image_type', async () => {
    const repo = createInMemoryRepository();

    await repo.saveBlogImage(makeBlogImage({ sessionId: 'session-1', imageType: 'banner' }));

    await expect(
      repo.saveBlogImage(makeBlogImage({ sessionId: 'session-1', imageType: 'banner' })),
    ).rejects.toThrow();
  });
});
