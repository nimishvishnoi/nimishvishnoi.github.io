import { describe, it, expect, beforeEach } from 'vitest';
import { updateSEOMetadata, seoDefaults } from '../utils/seo';

describe('SEO Utilities', () => {
  beforeEach(() => {
    // Clean up document head
    document.head.innerHTML = '<title>Initial Title</title>';
  });

  it('should have default SEO metadata', () => {
    expect(seoDefaults.title).toContain('Nimish Vishnoi');
    expect(seoDefaults.keywords.length).toBeGreaterThan(0);
  });

  it('should use the same accurate title and description across search and share tags', () => {
    updateSEOMetadata(seoDefaults);
    expect(document.title).toBe('Nimish Vishnoi | Staff Engineer & Full-Stack Product Engineer');
    expect(seoDefaults.description).toContain('8+ years');
    expect(seoDefaults.description).toContain('C#/.NET, React, AWS');
    expect(document.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe(
      seoDefaults.title
    );
    expect(
      document.querySelector('meta[name="twitter:description"]')?.getAttribute('content')
    ).toBe(seoDefaults.description);
  });

  it('should update document title', () => {
    const metadata = { ...seoDefaults, title: 'Test Page' };
    updateSEOMetadata(metadata);
    expect(document.title).toBe('Test Page');
  });

  it('should create meta description tag', () => {
    const metadata = { ...seoDefaults, description: 'Test description' };
    updateSEOMetadata(metadata);
    const descTag = document.querySelector('meta[name="description"]');
    expect(descTag?.getAttribute('content')).toBe('Test description');
  });

  it('should create Open Graph tags', () => {
    const metadata = {
      ...seoDefaults,
      ogImage: 'https://example.com/image.jpg',
      ogUrl: 'https://example.com',
    };
    updateSEOMetadata(metadata);
    const ogImage = document.querySelector('meta[property="og:image"]');
    expect(ogImage?.getAttribute('content')).toBe('https://example.com/image.jpg');
  });

  it('should create canonical URL', () => {
    const metadata = { ...seoDefaults, canonicalUrl: 'https://example.com/page' };
    updateSEOMetadata(metadata);
    const canonical = document.querySelector('link[rel="canonical"]');
    expect(canonical?.getAttribute('href')).toBe('https://example.com/page');
  });

  it('should create structured data', () => {
    const metadata = { ...seoDefaults, publishedDate: '2024-01-01' };
    updateSEOMetadata(metadata);
    const script = document.querySelector('script[type="application/ld+json"]');
    expect(script).toBeTruthy();
    const data = JSON.parse(script?.textContent || '{}');
    expect(data['@context']).toBe('https://schema.org');
    expect(data['@type']).toBe('ProfilePage');
    expect(data.mainEntity).toEqual({ '@type': 'Person', name: seoDefaults.author });
    expect(data.datePublished).toBe('2024-01-01');
  });

  it('preserves existing public profile data and dates instead of replacing the Person', () => {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      url: 'https://example.com/profile',
      mainEntity: {
        '@type': 'Person',
        name: seoDefaults.author,
        sameAs: ['https://example.com/user'],
        jobTitle: 'Engineer',
      },
    });
    document.head.appendChild(script);
    updateSEOMetadata({ ...seoDefaults, modifiedDate: '2026-12-30' });
    const data = JSON.parse(script.textContent || '{}');
    expect(data['@type']).toBe('ProfilePage');
    expect(data.url).toBe('https://example.com/profile');
    expect(data.mainEntity.sameAs).toEqual(['https://example.com/user']);
    expect(data.mainEntity.jobTitle).toBe('Engineer');
    expect(data.dateModified).toBe('2026-12-30');
    expect(document.querySelectorAll('script[type="application/ld+json"]').length).toBe(1);
  });
});
