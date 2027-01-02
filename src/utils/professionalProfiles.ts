// HTTPS professional profile references only. No URL is fetched or verified here.
export function normalizeProfessionalProfile(
  network: string,
  url: string
): { network: 'GitHub' | 'LinkedIn'; url: string } | undefined {
  try {
    const endpoint = new URL(url);
    if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password || endpoint.port) {
      return undefined;
    }
    const github = endpoint.hostname === 'github.com' && /^\/[\w-]+\/?$/.test(endpoint.pathname);
    const linkedIn =
      ['linkedin.com', 'www.linkedin.com'].includes(endpoint.hostname) &&
      /^\/in\/[\w-]+\/?$/.test(endpoint.pathname);
    if (network === 'GitHub' && github) {
      return { network, url: endpoint.origin + endpoint.pathname };
    }
    if (network === 'LinkedIn' && linkedIn) {
      return { network, url: endpoint.origin + endpoint.pathname };
    }
  } catch {
    // Invalid references are omitted rather than fetched or displayed as links.
  }
  return undefined;
}
