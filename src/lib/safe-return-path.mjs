/**
 * Accepts only same-origin, root-relative return paths.
 * Rejects external URLs, protocol-relative URLs, and malformed input.
 */
export function getSafeReturnPath(returnTo, fallbackHref) {
    if (typeof returnTo !== "string" || !returnTo.startsWith("/") || returnTo.startsWith("//")) {
        return fallbackHref;
    }

    try {
        const url = new URL(returnTo, "https://aistack.local");

        if (url.origin !== "https://aistack.local") {
            return fallbackHref;
        }

        return `${url.pathname}${url.search}${url.hash}`;
    } catch {
        return fallbackHref;
    }
}
