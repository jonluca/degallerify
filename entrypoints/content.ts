const IMGUR_CLIENT_ID = "c606aeeec9ca098";
const IMGUR_HOSTS = new Set(["imgur.com", "www.imgur.com", "m.imgur.com"]);

type ImgurResponse = {
  data?: {
    animated?: boolean;
    gifv?: string;
    images?: Array<{ link?: string }>;
    images_count?: number;
    is_album?: boolean;
    link?: string;
  };
};

function getApiPath(url: URL): string | undefined {
  if (!IMGUR_HOSTS.has(url.hostname)) return;

  const match = url.pathname.match(/^\/(?:a|gallery)?\/?([a-zA-Z0-9]{5,8})(?:[/.#?]|$)/);
  const hash = match?.[1];
  if (!hash) return;

  if (url.pathname.startsWith("/a/")) return `album/${hash}`;
  if (url.pathname.startsWith("/gallery/")) return `gallery/${hash}`;
  return `image/${hash}`;
}

async function resolveDirectUrl(url: URL): Promise<string | undefined> {
  const apiPath = getApiPath(url);
  if (!apiPath) return;

  const response = await fetch(`https://api.imgur.com/3/${apiPath}`, {
    headers: { Authorization: `Client-ID ${IMGUR_CLIENT_ID}` }
  });
  if (!response.ok) return;

  const payload = (await response.json()) as ImgurResponse;
  const data = payload.data;
  if (!data) return;

  if (data.is_album && data.images_count === 1) return data.images?.[0]?.link;
  if (data.animated && data.gifv) return data.gifv;
  return data.link;
}

async function rewriteLink(link: HTMLAnchorElement): Promise<void> {
  if (link.dataset.degallerifyProcessed === "true" || !link.href) return;
  link.dataset.degallerifyProcessed = "true";

  try {
    const directUrl = await resolveDirectUrl(new URL(link.href));
    if (directUrl) link.href = directUrl;
  } catch (error) {
    delete link.dataset.degallerifyProcessed;
    console.debug("Degallerify could not resolve", link.href, error);
  }
}

function scan(root: ParentNode): void {
  for (const link of root.querySelectorAll<HTMLAnchorElement>("a[href]")) {
    void rewriteLink(link);
  }
}

export default defineContentScript({
  matches: ["http://*/*", "https://*/*"],
  main() {
    scan(document);

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node instanceof Element) scan(node);
        }
      }
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }
});
