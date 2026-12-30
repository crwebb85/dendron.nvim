import * as vscode from "vscode";

export type OpenGraphMetadata = {
  ogTitle?: string;
  twitterTitle?: string;
  dcTitle?: string;
};

export type OpenGraphMetadataResult =
  | { error: false; result: OpenGraphMetadata }
  | { error: true };

export class DisposableStore {
  private _toDispose = new Set<vscode.Disposable>();

  public add(dis: vscode.Disposable) {
    this._toDispose.add(dis);
  }

  public dispose() {
    for (const disposable of this._toDispose) {
      disposable.dispose();
    }
  }
}
export const clipboard = vscode.env.clipboard;

export const showMessage = {
  info: vscode.window.showInformationMessage,
  warning: vscode.window.showWarningMessage,
};

// This layer of indirection is only here enable stubbing a top level function that's the default export of a module // https://github.com/sinonjs/sinon/issues/562#issuecomment-399090111
// Otherwise, we can't mock it for testing.
const decodeHtmlEntities = (value: string) =>
  value
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");

const getMetaAttributes = (tag: string) => {
  const attributes = new Map<string, string>();
  const attributePattern =
    /([:\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let match: RegExpExecArray | null;
  while ((match = attributePattern.exec(tag)) !== null) {
    attributes.set(
      match[1].toLowerCase(),
      decodeHtmlEntities(match[2] ?? match[3] ?? match[4] ?? ""),
    );
  }
  return attributes;
};

export const parseOpenGraphMetadata = (html: string): OpenGraphMetadata => {
  const metadata: OpenGraphMetadata = {};
  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of metaTags) {
    const attributes = getMetaAttributes(tag);
    const property = attributes.get("property") ?? attributes.get("name");
    const content = attributes.get("content");
    if (!property || !content) continue;

    switch (property.toLowerCase()) {
      case "og:title":
        metadata.ogTitle ??= content;
        break;
      case "twitter:title":
        metadata.twitterTitle ??= content;
        break;
      case "dc.title":
      case "dcterms.title":
        metadata.dcTitle ??= content;
        break;
    }
  }
  return metadata;
};

export const getOpenGraphMetadata = async ({
  url,
}: {
  url: string;
}): Promise<OpenGraphMetadataResult> => {
  const parsedUrl = new URL(url);
  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    throw new Error(`Unsupported URL protocol: ${parsedUrl.protocol}`);
  }

  const response = await fetch(parsedUrl, {
    headers: {
      Accept: "text/html,application/xhtml+xml",
    },
  });
  if (!response.ok) return { error: true };

  return {
    error: false,
    result: parseOpenGraphMetadata(await response.text()),
  };
};
