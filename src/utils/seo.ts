export interface SEOMetadata {
  title: string;
  description: string;
  keywords: string[];
  ogImage?: string;
  ogUrl?: string;
  twitterCard?: string;
  canonicalUrl?: string;
  author?: string;
  publishedDate?: string;
  modifiedDate?: string;
}

export const seoDefaults: SEOMetadata = {
  title: 'Nimish Vishnoi | Staff Engineer & Full-Stack Product Engineer',
  description:
    'Staff Engineer at Nagarro with 8+ years across C#/.NET, React, AWS, technical leadership and reliable delivery. Explore selected projects, experience and skills.',
  keywords: [
    'Nimish Vishnoi',
    'Staff Engineer',
    'Full-Stack Engineering',
    'C#',
    '.NET',
    'React',
    'TypeScript',
    'AWS',
    'SQL Server',
    'PostgreSQL',
    'CI/CD',
    'SRE',
    'Nagarro',
  ],
  author: 'Nimish Vishnoi',
};

/**
 * Update document head with SEO metadata
 */
export function updateSEOMetadata(metadata: SEOMetadata) {
  // Update title
  document.title = metadata.title;

  // Update or create meta tags
  updateMetaTag('description', metadata.description);
  updateMetaTag('keywords', metadata.keywords.join(', '));

  if (metadata.author) {
    updateMetaTag('author', metadata.author);
  }

  // Open Graph tags
  if (metadata.ogImage) {
    updateMetaTag('og:image', metadata.ogImage, 'property');
  }
  if (metadata.ogUrl) {
    updateMetaTag('og:url', metadata.ogUrl, 'property');
  }
  updateMetaTag('og:title', metadata.title, 'property');
  updateMetaTag('og:description', metadata.description, 'property');

  // Twitter Card tags
  if (metadata.twitterCard) {
    updateMetaTag('twitter:card', metadata.twitterCard);
  }
  updateMetaTag('twitter:title', metadata.title);
  updateMetaTag('twitter:description', metadata.description);

  // Canonical URL
  if (metadata.canonicalUrl) {
    updateCanonicalURL(metadata.canonicalUrl);
  }

  // Structured data for schema.org
  if (metadata.publishedDate || metadata.modifiedDate) {
    const structuredData = {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: 'Nimish Vishnoi',
      jobTitle: 'Staff Engineer',
      url: window.location.origin,
      ...(metadata.publishedDate && { datePublished: metadata.publishedDate }),
      ...(metadata.modifiedDate && { dateModified: metadata.modifiedDate }),
    };
    updateStructuredData(structuredData);
  }
}

/**
 * Helper to update or create meta tag
 */
function updateMetaTag(name: string, content: string, attribute: string = 'name') {
  let tag = document.querySelector(`meta[${attribute}="${name}"]`) as HTMLMetaElement;
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attribute, name);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

/**
 * Update canonical URL
 */
function updateCanonicalURL(url: string) {
  let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = url;
}

/**
 * Update or create structured data script tag
 */
function updateStructuredData(data: Record<string, unknown>) {
  let script = document.querySelector('script[type="application/ld+json"]') as HTMLScriptElement;
  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}
