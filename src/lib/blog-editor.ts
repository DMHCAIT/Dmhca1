export type BlogTextField = {
  id: number;
  kind: "text";
  section: string;
  label: string;
  value: string;
  node: Text;
  leading: string;
  trailing: string;
  added?: boolean;
};

export type BlogImageField = {
  id: number;
  kind: "image";
  section: string;
  url: string;
  originalUrl: string;
  alt: string;
  node: HTMLImageElement;
};

export type BlogLinkField = {
  id: number;
  kind: "link";
  section: string;
  label: string;
  url: string;
  originalUrl: string;
  node: HTMLAnchorElement;
  added?: boolean;
};

export type BlogContentField = BlogTextField | BlogImageField | BlogLinkField;

export function parseBlogEditorContent(
  content: string,
  guide = false,
): {
  template: HTMLTemplateElement;
  fields: BlogContentField[];
} {
  const template = document.createElement("template");
  template.innerHTML = content;
  if (guide) {
    const nav = template.content.querySelector('nav[aria-label="Table of contents"]');
    if (!nav?.classList.contains("custom-guide-toc")) nav?.remove();
  }
  const fields: BlogContentField[] = [];
  const walker = document.createTreeWalker(
    template.content,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
  );
  let section = "Page introduction";
  let guideSection = 0;
  let node: Node | null;
  while ((node = walker.nextNode())) {
    if (node instanceof HTMLElement) {
      if (guide && node.closest("nav.custom-guide-toc")) continue;
      if (
        (guide
          ? node.tagName === "H2" && node.parentElement?.classList.contains("guide-section")
          : /^H[1-3]$/.test(node.tagName)) &&
        node.textContent?.trim()
      ) {
        section = guide
          ? `Section ${++guideSection}`
          : node.textContent.trim().replace(/\s+/g, " ").slice(0, 100);
      }
      if (node instanceof HTMLImageElement) {
        const url = node.getAttribute("src") ?? "";
        fields.push({
          id: fields.length,
          kind: "image",
          section,
          url,
          originalUrl: url,
          alt: node.getAttribute("alt") ?? "",
          node,
        });
      } else if (node instanceof HTMLAnchorElement && node.hasAttribute("href")) {
        const url = node.getAttribute("href") ?? "";
        fields.push({
          id: fields.length,
          kind: "link",
          section,
          label: node.textContent?.trim().replace(/\s+/g, " ").slice(0, 80) || "Link",
          url,
          originalUrl: url,
          node,
        });
      }
    } else if (node instanceof Text && node.data.trim()) {
      const parent = node.parentElement;
      if (guide && parent?.closest("nav.custom-guide-toc")) continue;
      const container = parent?.closest("h1,h2,h3,h4,h5,h6,p,li,td,th,summary,button");
      const tag = container?.tagName ?? parent?.tagName ?? "";
      const label = /^H[1-6]$/.test(tag)
        ? "Heading"
        : tag === "P"
          ? "Paragraph"
          : tag === "LI"
            ? "List item"
            : tag === "TH"
              ? "Table heading"
              : tag === "TD"
                ? "Table cell"
                : "Text";
      const leading = node.data.match(/^\s*/)?.[0] ?? "";
      const trailing = node.data.match(/\s*$/)?.[0] ?? "";
      fields.push({
        id: fields.length,
        kind: "text",
        section,
        label,
        value: node.data.trim(),
        node,
        leading,
        trailing,
      });
    }
  }
  return { template, fields };
}

export function buildGuideTableOfContents(template: HTMLTemplateElement): void {
  const copy = template.content.querySelector(".blog-copy");
  if (!copy) throw new Error("The guide content is missing its article container.");
  const customNav = copy.querySelector('nav.custom-guide-toc[aria-label="Table of contents"]');
  if (customNav) {
    for (const link of customNav.querySelectorAll<HTMLAnchorElement>("a[href^='#']")) {
      const id = link.getAttribute("href")?.slice(1);
      const heading = Array.from(copy.querySelectorAll<HTMLElement>("h2[id], h3[id]")).find(
        (item) => item.id === id,
      );
      if (!heading) throw new Error(`Table of contents heading not found: ${id}`);
      link.textContent = heading.textContent;
    }
    return;
  }
  copy.querySelector('nav[aria-label="Table of contents"]')?.remove();
  const headings = Array.from(
    copy.querySelectorAll<HTMLElement>(
      ":is(.guide-intro, .guide-section) > h2[id], .guide-section > h3[id]",
    ),
  );
  if (!headings.length) return;
  const nav = document.createElement("nav");
  nav.setAttribute("aria-label", "Table of contents");
  nav.className = "not-prose mb-8 rounded-xl border border-border bg-white p-5 sm:p-7";
  const title = document.createElement("h2");
  title.textContent = "Table of Contents";
  const list = document.createElement("ul");
  list.className = "grid gap-2 sm:grid-cols-2";
  for (const heading of headings) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = `#${heading.id}`;
    link.textContent = heading.textContent;
    item.appendChild(link);
    list.appendChild(item);
  }
  nav.append(title, list);
  const intro = copy.querySelector(".guide-intro");
  if (intro) intro.after(nav);
  else copy.prepend(nav);
}

export function applyBlogEditorFields(
  template: HTMLTemplateElement,
  fields: BlogContentField[],
): string {
  for (const field of fields) {
    if (field.kind === "text") {
      field.node.data = field.leading + field.value + field.trailing;
    } else if (field.kind === "link") {
      field.node.setAttribute("href", field.url);
    } else {
      field.node.setAttribute("src", field.url);
      field.node.setAttribute("alt", field.alt);
      if (field.url !== field.originalUrl) {
        field.node
          .closest("picture")
          ?.querySelectorAll("source")
          .forEach((source) => {
            source.setAttribute("srcset", field.url);
          });
      }
    }
  }
  return template.innerHTML;
}

export function markExternalBlogLinksNofollow(template: HTMLTemplateElement): void {
  for (const link of template.content.querySelectorAll<HTMLAnchorElement>("a[href]")) {
    const href = link.getAttribute("href") ?? "";
    if (!/^https?:/i.test(href) || !isValidBlogLink(href)) continue;
    const hostname = new URL(href).hostname.toLowerCase();
    if (hostname === "dmhca.in" || hostname.endsWith(".dmhca.in")) continue;
    link.relList.add("nofollow");
  }
}

export function isValidBlogLink(value: string): boolean {
  if (
    Array.from(value).some(
      (character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127,
    )
  )
    return false;
  if (/^(?:\/(?![/\\])|#)/.test(value) && !value.includes("\\")) return true;
  try {
    return ["http:", "https:", "mailto:", "tel:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}
