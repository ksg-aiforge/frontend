/** Only http(s) URLs may become links: fixture and marketplace data is untrusted. */
export const isHttpUrl = (url: string): boolean => /^https?:\/\//i.test(url.trim());
