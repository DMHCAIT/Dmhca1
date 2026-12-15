import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpenText,
  ChevronDown,
  Edit2,
  FileImage,
  FileText,
  ImagePlus,
  Link2,
  Plus,
  Save,
  Search,
} from "lucide-react";
import { getBlog, getBlogs } from "@/lib/blogs.function";
import { blogSlugPattern, isValidBlogImageUrl, type Blog, type BlogSummary } from "@/lib/blogs";
import {
  applyBlogEditorFields,
  buildGuideTableOfContents,
  isValidBlogLink,
  markExternalBlogLinksNofollow,
  parseBlogEditorContent,
  type BlogContentField,
} from "@/lib/blog-editor";
import { supabaseClient } from "@/lib/supabase";
import { uploadFile } from "@/lib/storage";
import guideTemplate from "@/content/blog-guide-template.html?raw";

export const Route = createFileRoute("/admin/blogs")({
  head: () => ({ meta: [{ title: "Blogs — Admin" }] }),
  component: AdminBlogs,
});

const emptyBlog: Blog = {
  slug: "",
  title: "",
  seo_title: "",
  description: "",
  meta_description: null,
  image_url: "",
  image_alt: "",
  article_image_url: null,
  content: guideTemplate,
  layout: "guide",
};

async function loadAdminBlogs(): Promise<BlogSummary[]> {
  const [published, records] = await Promise.all([
    getBlogs(),
    supabaseClient
      .from("blog_posts")
      .select("slug,title,seo_title,description,image_url,image_alt,publish_at")
      .order("updated_at", { ascending: false }),
  ]);
  if (published.unavailable || records.error) {
    throw records.error ?? new Error("Blog database is unavailable.");
  }
  const blogs = new Map(published.blogs.map((blog) => [blog.slug, blog]));
  for (const blog of records.data) blogs.set(blog.slug, blog);
  return Array.from(blogs.values());
}

function AdminBlogs() {
  const [blogs, setBlogs] = useState<BlogSummary[]>([]);
  const [editor, setEditor] = useState<Blog | null>(null);
  const [contentFields, setContentFields] = useState<BlogContentField[]>([]);
  const [isNew, setIsNew] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<"cover" | "article" | number | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [uploadErrorTarget, setUploadErrorTarget] = useState<"cover" | "article" | number | null>(
    null,
  );
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const contentTemplateRef = useRef<HTMLTemplateElement | null>(null);
  const nextFieldIdRef = useRef(0);

  async function refresh() {
    setBlogs(await loadAdminBlogs());
    setReady(true);
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    loadAdminBlogs()
      .then((result) => {
        if (active) {
          setBlogs(result);
          setReady(true);
        }
      })
      .catch((err: unknown) => {
        console.error("Could not load blogs:", err);
        if (active) setError("Could not load blogs. Check the database setup and try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadAttempt]);

  function openEditor(blog: Blog, newBlog: boolean) {
    const { template, fields } = parseBlogEditorContent(blog.content, blog.layout === "guide");
    contentTemplateRef.current = template;
    nextFieldIdRef.current = fields.length;
    setContentFields(
      newBlog && blog.layout === "guide"
        ? fields.map((field) => (field.kind === "text" ? { ...field, value: "" } : field))
        : fields,
    );
    setIsNew(newBlog);
    setUploadError("");
    setUploadErrorTarget(null);
    setEditor(blog);
  }

  async function editBlog(slug: string) {
    setError("");
    setMessage("");
    try {
      const { data, error: databaseError } = await supabaseClient
        .from("blog_posts")
        .select(
          "slug,title,seo_title,description,meta_description,image_url,image_alt,article_image_url,content,layout,publish_at",
        )
        .eq("slug", slug)
        .maybeSingle();
      if (databaseError) throw databaseError;
      const blog = data ?? (await getBlog({ data: { slug } }));
      if (!blog) throw new Error("Blog not found.");
      if (blog.unavailable) throw new Error("Blog database is unavailable.");
      openEditor(blog, false);
    } catch (err) {
      console.error("Could not open blog:", err);
      setError("Could not open this blog. Please try again.");
    }
  }

  async function uploadImage(
    event: ChangeEvent<HTMLInputElement>,
    target: "cover" | "article" | number,
  ) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setUploadError("");
    setUploadErrorTarget(null);
    try {
      if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
      setUploading(target);
      const { url } = await uploadFile(file, { bucket: "course-images", folder: "blog-images" });
      if (target === "cover") {
        setEditor((current) => (current ? { ...current, image_url: url } : current));
      } else if (target === "article") {
        setEditor((current) => (current ? { ...current, article_image_url: url } : current));
      } else {
        setContentFields((current) =>
          current.map((field) =>
            field.id === target && field.kind === "image" ? { ...field, url } : field,
          ),
        );
      }
    } catch (err) {
      console.error("Could not upload blog image:", err);
      setUploadErrorTarget(target);
      setUploadError(
        err instanceof Error ? err.message : "Could not upload the image. Please try again.",
      );
    } finally {
      setUploading(null);
      input.value = "";
    }
  }

  function addParagraph() {
    const template = contentTemplateRef.current;
    if (!template) return;
    const paragraph = document.createElement("p");
    const node = document.createTextNode("");
    paragraph.appendChild(node);
    template.content.appendChild(paragraph);
    const id = nextFieldIdRef.current++;
    setContentFields((current) => [
      ...current,
      {
        id,
        kind: "text",
        section: "Additional content",
        label: "Paragraph",
        value: "",
        node,
        leading: "",
        trailing: "",
        added: true,
      },
    ]);
  }

  function addArticleImage() {
    const template = contentTemplateRef.current;
    if (!template) return;
    const node = document.createElement("img");
    template.content.appendChild(node);
    const id = nextFieldIdRef.current++;
    setContentFields((current) => [
      ...current,
      {
        id,
        kind: "image",
        section: "Additional content",
        url: "",
        originalUrl: "",
        alt: "",
        node,
      },
    ]);
  }

  function removeContentField(field: BlogContentField) {
    if (
      field.kind === "text" &&
      (field.added ||
        (editor?.layout === "guide" &&
          field.node.parentElement?.matches(
            ".guide-intro > p:not(:first-child), .guide-section > p, .guide-section > h3, .guide-section > ul > li",
          )))
    ) {
      field.node.parentElement?.remove();
    } else if (field.kind === "image") {
      const picture = field.node.parentElement;
      if (picture?.tagName === "PICTURE") picture.remove();
      else field.node.remove();
    } else {
      return;
    }
    setContentFields((current) => current.filter((item) => item.id !== field.id));
  }

  function addGuideSection() {
    const copy = contentTemplateRef.current?.content.querySelector(".blog-copy");
    if (!copy) return;
    let number = 1;
    while (contentFields.some((field) => field.section === `Section ${number}`)) number++;
    let id = number;
    while (copy.querySelector(`#section-${id}`)) id++;
    const section = document.createElement("section");
    section.className = "guide-section";
    const heading = document.createElement("h2");
    heading.id = `section-${id}`;
    const headingText = document.createTextNode("");
    const paragraph = document.createElement("p");
    const paragraphText = document.createTextNode("");
    heading.appendChild(headingText);
    paragraph.appendChild(paragraphText);
    section.append(heading, paragraph);
    copy.appendChild(section);
    const group = `Section ${number}`;
    setContentFields((current) => [
      ...current,
      {
        id: nextFieldIdRef.current++,
        kind: "text",
        section: group,
        label: "Heading",
        value: "",
        node: headingText,
        leading: "",
        trailing: "",
      },
      {
        id: nextFieldIdRef.current++,
        kind: "text",
        section: group,
        label: "Paragraph",
        value: "",
        node: paragraphText,
        leading: "",
        trailing: "",
      },
    ]);
  }

  function addGuideBlock(
    section: { title: string; fields: BlogContentField[] },
    kind: "paragraph" | "subheading" | "list" | "table" | "image" | "link",
  ) {
    const container = section.fields[0]?.node.parentElement?.closest(
      ".guide-intro, .guide-section",
    );
    if (!container) return;
    const added: BlogContentField[] = [];
    const addText = (element: HTMLElement, label: string, removable = false) => {
      const node = document.createTextNode("");
      element.appendChild(node);
      added.push({
        id: nextFieldIdRef.current++,
        kind: "text",
        section: section.title,
        label,
        value: "",
        node,
        leading: "",
        trailing: "",
        added: removable,
      });
    };
    if (kind === "image") {
      const node = document.createElement("img");
      container.appendChild(node);
      added.push({
        id: nextFieldIdRef.current++,
        kind: "image",
        section: section.title,
        url: "",
        originalUrl: "",
        alt: "",
        node,
      });
    } else if (kind === "link") {
      const paragraph = document.createElement("p");
      const link = document.createElement("a");
      paragraph.appendChild(link);
      container.appendChild(paragraph);
      added.push({
        id: nextFieldIdRef.current++,
        kind: "link",
        section: section.title,
        label: "New link",
        url: "",
        originalUrl: "",
        node: link,
        added: true,
      });
      addText(link, "Link text");
    } else if (kind === "list") {
      let list = container.querySelector("ul");
      if (!list) {
        list = document.createElement("ul");
        container.appendChild(list);
      }
      const item = document.createElement("li");
      addText(item, "List item", true);
      list.appendChild(item);
    } else if (kind === "table") {
      let table = container.querySelector("table");
      if (!table) {
        const wrapper = document.createElement("div");
        wrapper.className = "overflow-x-auto";
        table = document.createElement("table");
        const head = document.createElement("thead");
        const row = document.createElement("tr");
        for (let i = 0; i < 2; i++) {
          const cell = document.createElement("th");
          cell.scope = "col";
          addText(cell, "Table heading");
          row.appendChild(cell);
        }
        head.appendChild(row);
        table.append(head, document.createElement("tbody"));
        wrapper.appendChild(table);
        container.appendChild(wrapper);
      }
      const row = document.createElement("tr");
      const columns = table.querySelectorAll("thead th").length || 2;
      for (let i = 0; i < columns; i++) {
        const cell = document.createElement("td");
        addText(cell, "Table cell");
        row.appendChild(cell);
      }
      table.querySelector("tbody")?.appendChild(row);
    } else {
      const element = document.createElement(kind === "subheading" ? "h3" : "p");
      addText(element, kind === "subheading" ? "Subheading" : "Paragraph", true);
      container.appendChild(element);
    }
    setContentFields((current) => {
      let index = current.length - 1;
      while (index >= 0 && current[index].section !== section.title) index--;
      return [...current.slice(0, index + 1), ...added, ...current.slice(index + 1)];
    });
  }

  function removeGuideSection(section: { fields: BlogContentField[] }) {
    const node = section.fields[0]?.node.parentElement?.closest("section.guide-section");
    if (!node) return;
    const ids = new Set(section.fields.map((field) => field.id));
    node.remove();
    setContentFields((current) => current.filter((field) => !ids.has(field.id)));
  }

  function removeGuideElement(node: Element) {
    setContentFields((current) => current.filter((field) => !node.contains(field.node)));
    node.remove();
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || !contentTemplateRef.current || uploading !== null || saving) return;
    const slug = editor.slug.trim();
    if (!blogSlugPattern.test(slug) || slug.length > 120) {
      setError("Use lowercase letters, numbers and single hyphens for the URL.");
      return;
    }
    if (isNew && blogs.some((blog) => blog.slug === slug)) {
      setError("A blog already uses this URL. Choose another one.");
      return;
    }
    if (!contentFields.some((field) => field.kind === "text" && field.value.trim())) {
      setError("Enter some article content.");
      return;
    }
    if (editor.layout === "guide") {
      const introduction = contentFields.some(
        (field) =>
          field.kind === "text" && field.section === "Page introduction" && field.value.trim(),
      );
      const headings = contentFields.filter(
        (field) =>
          field.kind === "text" && field.node.parentElement?.matches(".guide-section > h2"),
      );
      const emptyText = contentFields.some((field) => field.kind === "text" && !field.value.trim());
      const emptySection = headings.some((heading) => {
        const section = heading.node.parentElement?.parentElement;
        return !contentFields.some(
          (field) =>
            field.kind === "text" &&
            field.id !== heading.id &&
            section?.contains(field.node) &&
            field.value.trim(),
        );
      });
      if (!introduction || !headings.length || emptyText || emptySection) {
        setError(
          "Fill in the introduction, section headings and content. Remove any extra empty fields before saving.",
        );
        return;
      }
    }
    if (
      contentFields.some(
        (field) =>
          field.kind === "image" &&
          (!field.url || (field.url !== field.originalUrl && !isValidBlogImageUrl(field.url))),
      )
    ) {
      setError("Use an HTTPS URL or local path for each article image.");
      return;
    }
    if (
      contentFields.some(
        (field) =>
          field.kind === "link" &&
          (field.added || field.url !== field.originalUrl) &&
          !isValidBlogLink(field.url),
      )
    ) {
      setError("Use a valid web, email, phone, local or anchor URL for each article link.");
      return;
    }
    applyBlogEditorFields(contentTemplateRef.current, contentFields);
    if (editor.layout === "guide") {
      try {
        buildGuideTableOfContents(contentTemplateRef.current);
      } catch (error) {
        setError(
          error instanceof Error ? error.message : "Could not update the table of contents.",
        );
        return;
      }
      markExternalBlogLinksNofollow(contentTemplateRef.current);
    }
    const content = contentTemplateRef.current.innerHTML.trim();
    if (content.length > 500000) {
      setError("Article content is too large.");
      return;
    }
    const image = editor.image_url.trim();
    if (!isValidBlogImageUrl(image)) {
      setError("Use an HTTPS image URL or a path beginning with /.");
      return;
    }
    const articleImage = editor.article_image_url?.trim() ?? null;
    if (!isValidBlogImageUrl(articleImage ?? "")) {
      setError("Use an HTTPS article image URL or a path beginning with /.");
      return;
    }
    if (editor.layout === "legacy" && articleImage === "" && !image) {
      setError("Add a listing image before using it as the article image.");
      return;
    }
    const record = {
      slug,
      title: editor.title.trim(),
      seo_title: editor.seo_title.trim() || editor.title.trim(),
      description: editor.description.trim(),
      meta_description: editor.meta_description?.trim() ? editor.meta_description : null,
      image_url: image,
      image_alt: editor.image_alt?.trim() || null,
      article_image_url: articleImage,
      content,
      layout: editor.layout,
      ...(editor.publish_at ? { publish_at: editor.publish_at } : {}),
      updated_at: new Date().toISOString(),
    };
    if (!record.title) {
      setError("Enter a title.");
      return;
    }
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const result = isNew
        ? await supabaseClient.from("blog_posts").insert(record)
        : await supabaseClient.from("blog_posts").upsert(record, { onConflict: "slug" });
      if (result.error) throw result.error;
      setEditor(null);
      setMessage(
        editor.publish_at && new Date(editor.publish_at).getTime() > Date.now()
          ? "Blog saved. It will publish at its scheduled time."
          : "Blog saved and published.",
      );
      try {
        await refresh();
      } catch (refreshError) {
        console.error("Could not refresh blogs after saving:", refreshError);
        setError("The blog was saved, but the list could not be refreshed. Reload the page.");
      }
    } catch (err) {
      console.error("Could not save blog:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Could not save the blog. Check your admin access and try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 shadow-sm outline-none transition focus:border-[#800020] focus:ring-4 focus:ring-[#800020]/10 disabled:bg-slate-50 disabled:text-slate-500";
  const labelClass = "block text-sm font-semibold text-slate-700";
  const cardClass = "overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm";
  const fileClass =
    "mt-2 block w-full text-sm text-slate-500 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-[#fdf2f5] file:px-3 file:py-2 file:text-sm file:font-semibold file:text-[#800020] hover:file:bg-[#eadde3] disabled:opacity-50";
  const legacyImage =
    editor?.layout === "legacy" ? contentFields.find((field) => field.kind === "image") : undefined;
  const articleImageUrl =
    editor?.article_image_url ?? (legacyImage?.kind === "image" ? legacyImage.url : "");
  const sections: { title: string; fields: BlogContentField[] }[] = [];
  for (const field of contentFields) {
    if (field.id === legacyImage?.id) continue;
    const last = sections[sections.length - 1];
    if (last?.title === field.section) last.fields.push(field);
    else sections.push({ title: field.section, fields: [field] });
  }
  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[#800020]">
            Content management
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-navy-deep sm:text-3xl">
            {editor ? (isNew ? "Create a blog" : "Edit blog") : "Blogs"}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {editor
              ? "Update your article details and content before publishing."
              : "Manage the articles and resources shared on your website."}
          </p>
        </div>
        {!editor && (
          <button
            type="button"
            disabled={!ready}
            onClick={() => {
              setError("");
              setMessage("");
              openEditor({ ...emptyBlog }, true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-navy-deep px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#243658] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={18} /> Add blog
          </button>
        )}
      </div>
      {error && (
        <p
          role="alert"
          className="mb-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {!loading && !ready && (
        <button
          type="button"
          onClick={() => setLoadAttempt((attempt) => attempt + 1)}
          className="mb-5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-navy-deep shadow-sm"
        >
          Retry loading blogs
        </button>
      )}
      {message && (
        <p
          role="status"
          className="mb-5 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {message}
        </p>
      )}
      {editor ? (
        <form onSubmit={save} className="space-y-5">
          {editor.publish_at && new Date(editor.publish_at).getTime() > Date.now() && (
            <p
              role="status"
              className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800"
            >
              Scheduled for{" "}
              {new Date(editor.publish_at).toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata",
                dateStyle: "long",
                timeStyle: "short",
              })}{" "}
              IST. Saving changes will not publish it early.
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={saving || uploading !== null}
              onClick={() => setEditor(null)}
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-navy-deep disabled:opacity-50"
            >
              <ArrowLeft size={16} /> Back to blogs
            </button>
            <div className="flex flex-wrap items-center gap-4">
              {!isNew && (
                <a
                  href={`/blog/${editor.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#92324c] hover:underline"
                >
                  View published article <ArrowUpRight size={16} />
                </a>
              )}
              <button
                type="submit"
                disabled={saving || uploading !== null}
                className="inline-flex items-center gap-2 rounded-xl bg-navy-deep px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#243658] disabled:opacity-50"
              >
                <Save size={16} /> {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </div>
          <section className={cardClass}>
            <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fdf2f5] text-[#92324c]">
                <FileText size={19} />
              </span>
              <div>
                <h2 className="text-base font-bold text-navy-deep">Blog details</h2>
                <p className="mt-1 text-sm text-slate-500">
                  The title and address readers see in the blog listing.
                </p>
              </div>
            </div>
            <div className="grid gap-5 p-5 sm:p-6 md:grid-cols-2">
              <label className={labelClass}>
                Listing title
                <input
                  className={inputClass}
                  required
                  maxLength={200}
                  value={editor.title}
                  onChange={(e) => setEditor({ ...editor, title: e.target.value })}
                />
              </label>
              <label className={labelClass}>
                URL slug
                <input
                  className={inputClass}
                  required
                  maxLength={120}
                  value={editor.slug}
                  disabled={!isNew}
                  onChange={(e) => setEditor({ ...editor, slug: e.target.value })}
                />
              </label>
            </div>
            <label className={`${labelClass} px-5 pb-5 sm:px-6 sm:pb-6`}>
              Blog summary
              <textarea
                className={inputClass}
                rows={3}
                maxLength={500}
                value={editor.description}
                onChange={(e) => setEditor({ ...editor, description: e.target.value })}
              />
            </label>
          </section>
          <section className={cardClass}>
            <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <Search size={19} />
              </span>
              <div>
                <h2 className="text-base font-bold text-navy-deep">Search appearance</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Help readers discover this article in search results.
                </p>
              </div>
            </div>
            <div className="space-y-5 p-5 sm:p-6">
              <label className={labelClass}>
                Meta title
                <input
                  className={inputClass}
                  maxLength={250}
                  value={editor.seo_title}
                  onChange={(e) => setEditor({ ...editor, seo_title: e.target.value })}
                  placeholder="Defaults to listing title"
                />
              </label>
              <label className={labelClass}>
                Meta description
                <textarea
                  className={inputClass}
                  rows={3}
                  maxLength={500}
                  value={editor.meta_description ?? ""}
                  onChange={(e) => setEditor({ ...editor, meta_description: e.target.value })}
                  placeholder="Defaults to blog summary"
                />
              </label>
            </div>
          </section>
          <section className={cardClass}>
            <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                <FileImage size={19} />
              </span>
              <div>
                <h2 className="text-base font-bold text-navy-deep">Blog images</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Choose images for the listing and the article page.
                </p>
              </div>
            </div>
            <div className="grid gap-5 p-5 sm:p-6 xl:grid-cols-2">
              <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div>
                  <h3 className="font-semibold text-navy-deep">Listing image</h3>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Shown on the blogs page on desktop and mobile.
                  </p>
                </div>
                <div className="flex aspect-[2/1] items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                  {editor.image_url && isValidBlogImageUrl(editor.image_url) ? (
                    <img
                      src={editor.image_url}
                      alt="Listing image preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="text-center text-slate-400">
                      <FileImage className="mx-auto mb-2" size={24} />
                      <span className="text-xs">No listing image selected</span>
                    </div>
                  )}
                </div>
                <label className={labelClass}>
                  Listing image URL
                  <input
                    className={inputClass}
                    maxLength={2048}
                    value={editor.image_url}
                    onChange={(e) => setEditor({ ...editor, image_url: e.target.value })}
                  />
                </label>
                <label className={labelClass}>
                  Upload listing image
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploading !== null || saving}
                    onChange={(event) => void uploadImage(event, "cover")}
                    className={fileClass}
                  />
                </label>
                {uploading === "cover" && (
                  <p role="status" className="text-sm text-slate-500">
                    Uploading listing image...
                  </p>
                )}
              </div>
              <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div>
                  <h3 className="font-semibold text-navy-deep">Article page image</h3>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Optional. Leave the URL blank to use the listing image.
                  </p>
                </div>
                <div className="flex aspect-[2/1] items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                  {(articleImageUrl || editor.image_url) &&
                  isValidBlogImageUrl(articleImageUrl || editor.image_url) ? (
                    <img
                      src={articleImageUrl || editor.image_url}
                      alt="Article page image preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="text-center text-slate-400">
                      <FileImage className="mx-auto mb-2" size={24} />
                      <span className="text-xs">No article image selected</span>
                    </div>
                  )}
                </div>
                <label className={labelClass}>
                  Article page image URL (optional)
                  <input
                    className={inputClass}
                    maxLength={2048}
                    value={articleImageUrl}
                    placeholder="Leave empty to use the listing image"
                    onChange={(event) =>
                      setEditor({ ...editor, article_image_url: event.target.value })
                    }
                  />
                </label>
                <p className="text-xs leading-5 text-slate-500">
                  Upload a separately sized image for the article page, or leave this blank to use
                  the listing image on desktop and mobile. Existing article images stay unchanged
                  unless you replace or clear them.
                </p>
                <label className={labelClass}>
                  Upload article page image
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploading !== null || saving}
                    onChange={(event) => void uploadImage(event, "article")}
                    className={fileClass}
                  />
                </label>
                {uploading === "article" && (
                  <p role="status" className="text-sm text-slate-500">
                    Uploading article page image...
                  </p>
                )}
                {legacyImage?.kind === "image" && (
                  <label className={labelClass}>
                    Article page image description
                    <input
                      className={inputClass}
                      value={legacyImage.alt}
                      onChange={(event) =>
                        setContentFields((current) =>
                          current.map((field) =>
                            field.id === legacyImage.id && field.kind === "image"
                              ? { ...field, alt: event.target.value }
                              : field,
                          ),
                        )
                      }
                    />
                  </label>
                )}
              </div>
            </div>
            <label className={`${labelClass} px-5 pb-5 sm:px-6 sm:pb-6`}>
              Listing and article image description
              <input
                className={inputClass}
                value={editor.image_alt ?? ""}
                onChange={(event) => setEditor({ ...editor, image_alt: event.target.value })}
                placeholder="Defaults to the blog title"
              />
            </label>
            {uploadError && typeof uploadErrorTarget !== "number" && (
              <p
                role="alert"
                className="mx-5 mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 sm:mx-6"
              >
                {uploadError}
              </p>
            )}
          </section>
          <section className={cardClass}>
            <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <BookOpenText size={19} />
              </span>
              <div>
                <h2 className="text-base font-bold text-navy-deep">Article content</h2>
                <p className="mt-1 text-sm text-slate-500">Expand a section to edit its content.</p>
              </div>
            </div>
            <div className="space-y-3 p-5 sm:p-6">
              <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-600">
                Edit text, links and images in each section. The website keeps its existing layout
                and formatting. Text with links or bold formatting may appear in separate fields.
                {editor.layout === "legacy" &&
                  " The page heading and image are separate from the listing details."}
                {editor.layout === "guide" &&
                  " Add sections, paragraphs, subheadings, list items, tables and images below. The table of contents updates automatically when you save."}
              </p>
              {typeof uploading === "number" && (
                <p role="status" className="text-sm text-slate-500">
                  Uploading article image...
                </p>
              )}
              {uploadError && typeof uploadErrorTarget === "number" && (
                <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                  {uploadError}
                </p>
              )}
              {sections.map((section, index) => (
                <details
                  key={`${section.title}-${index}`}
                  open={index === 0 || section.title === "Additional content"}
                  className="group rounded-xl border border-slate-200 bg-white"
                >
                  <summary className="flex cursor-pointer list-none items-center gap-3 p-4 font-semibold text-navy-deep marker:content-none">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-500">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1 text-sm">{section.title}</span>
                    <ChevronDown
                      size={18}
                      className="shrink-0 text-slate-400 transition-transform group-open:rotate-180"
                    />
                  </summary>
                  <div className="space-y-4 border-t border-slate-100 bg-slate-50/50 p-4 sm:p-5">
                    {section.fields.map((field) => (
                      <div key={field.id}>
                        {field.kind === "text" ? (
                          <div>
                            <label className={labelClass}>
                              {field.label} {field.id + 1}
                              <textarea
                                className={inputClass}
                                rows={field.value.length > 100 ? 4 : 2}
                                value={field.value}
                                onChange={(event) =>
                                  setContentFields((current) =>
                                    current.map((item) =>
                                      item.id === field.id && item.kind === "text"
                                        ? { ...item, value: event.target.value }
                                        : item,
                                    ),
                                  )
                                }
                              />
                            </label>
                            {(field.added ||
                              (editor.layout === "guide" &&
                                field.node.parentElement?.matches(
                                  ".guide-intro > p:not(:first-child), .guide-section > p, .guide-section > h3, .guide-section > ul > li",
                                ))) && (
                              <button
                                type="button"
                                disabled={saving || uploading !== null}
                                onClick={() => removeContentField(field)}
                                className="mt-2 text-sm font-medium text-red-700 underline"
                              >
                                Remove {field.label.toLowerCase()}
                              </button>
                            )}
                            {editor.layout === "guide" &&
                              field.node.parentElement?.closest("tr") &&
                              section.fields.find(
                                (item) =>
                                  item.kind === "text" &&
                                  item.node.parentElement?.closest("tr") ===
                                    field.node.parentElement?.closest("tr"),
                              )?.id === field.id && (
                                <button
                                  type="button"
                                  disabled={saving || uploading !== null}
                                  onClick={() => {
                                    const row = field.node.parentElement?.closest("tr");
                                    if (!row) return;
                                    const table = row.closest("table");
                                    removeGuideElement(
                                      row.closest("thead") && table
                                        ? table.parentElement?.classList.contains("overflow-x-auto")
                                          ? table.parentElement
                                          : table
                                        : row,
                                    );
                                  }}
                                  className="mt-2 text-sm font-medium text-red-700 underline"
                                >
                                  {field.node.parentElement?.closest("thead")
                                    ? "Remove table"
                                    : "Remove table row"}
                                </button>
                              )}
                          </div>
                        ) : field.kind === "link" ? (
                          <div>
                            <label className={labelClass}>
                              <span className="inline-flex items-center gap-1.5">
                                <Link2 size={14} /> Link URL: {field.label}
                              </span>
                              <input
                                className={inputClass}
                                value={field.url}
                                onChange={(event) =>
                                  setContentFields((current) =>
                                    current.map((item) =>
                                      item.id === field.id && item.kind === "link"
                                        ? { ...item, url: event.target.value }
                                        : item,
                                    ),
                                  )
                                }
                              />
                            </label>
                            {editor.layout === "guide" && (
                              <button
                                type="button"
                                disabled={saving || uploading !== null}
                                onClick={() => {
                                  const parent = field.node.parentElement;
                                  removeGuideElement(
                                    parent?.matches(".guide-section > p") &&
                                      parent.childNodes.length === 1
                                      ? parent
                                      : field.node,
                                  );
                                }}
                                className="mt-2 text-sm font-medium text-red-700 underline"
                              >
                                Remove link
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
                            <label className={labelClass}>
                              Article image URL
                              <input
                                className={inputClass}
                                value={field.url}
                                onChange={(event) =>
                                  setContentFields((current) =>
                                    current.map((item) =>
                                      item.id === field.id && item.kind === "image"
                                        ? { ...item, url: event.target.value }
                                        : item,
                                    ),
                                  )
                                }
                              />
                            </label>
                            <label className={labelClass}>
                              Image description
                              <input
                                className={inputClass}
                                value={field.alt}
                                onChange={(event) =>
                                  setContentFields((current) =>
                                    current.map((item) =>
                                      item.id === field.id && item.kind === "image"
                                        ? { ...item, alt: event.target.value }
                                        : item,
                                    ),
                                  )
                                }
                              />
                            </label>
                            <label className={labelClass}>
                              Upload article image
                              <input
                                type="file"
                                accept="image/*"
                                disabled={uploading !== null || saving}
                                onChange={(event) => void uploadImage(event, field.id)}
                                className={fileClass}
                              />
                            </label>
                            {field.url && isValidBlogImageUrl(field.url) && (
                              <img
                                src={field.url}
                                alt="Article image preview"
                                className="max-h-40 max-w-full rounded-xl object-contain"
                              />
                            )}
                            {editor.layout !== "legacy" && (
                              <button
                                type="button"
                                disabled={saving || uploading !== null}
                                onClick={() => removeContentField(field)}
                                className="text-sm font-medium text-red-700 underline"
                              >
                                Remove article image
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                    {editor.layout === "guide" && (
                      <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-4">
                        {(section.title === "Page introduction"
                          ? ([["paragraph", "Add paragraph"]] as const)
                          : ([
                              ["paragraph", "Add paragraph"],
                              ["subheading", "Add subheading / FAQ"],
                              ["list", "Add list item"],
                              ["table", "Add table row"],
                              ["image", "Add image"],
                              ["link", "Add link"],
                            ] as const)
                        ).map(([kind, label]) => (
                          <button
                            key={kind}
                            type="button"
                            disabled={saving || uploading !== null}
                            onClick={() => addGuideBlock(section, kind)}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-navy-deep hover:bg-slate-50 disabled:opacity-50"
                          >
                            {label}
                          </button>
                        ))}
                        {section.title !== "Page introduction" && (
                          <button
                            type="button"
                            disabled={saving || uploading !== null}
                            onClick={() => removeGuideSection(section)}
                            className="rounded-lg px-3 py-2 text-sm font-medium text-red-700 underline disabled:opacity-50"
                          >
                            Remove section
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </details>
              ))}
              {editor.layout === "guide" && (
                <button
                  type="button"
                  disabled={saving || uploading !== null}
                  onClick={addGuideSection}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-navy-deep shadow-sm hover:bg-slate-50 disabled:opacity-50"
                >
                  <Plus size={16} /> Add section
                </button>
              )}
              {editor.layout === "standard" && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={addParagraph}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-navy-deep shadow-sm hover:bg-slate-50"
                  >
                    <Plus size={16} /> Add paragraph
                  </button>
                  <button
                    type="button"
                    onClick={addArticleImage}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-navy-deep shadow-sm hover:bg-slate-50"
                  >
                    <ImagePlus size={16} /> Add article image
                  </button>
                </div>
              )}
            </div>
          </section>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <p className="text-xs text-slate-500">
              {editor.publish_at && new Date(editor.publish_at).getTime() > Date.now()
                ? "Changes will appear when the scheduled article is published."
                : "Changes are published when you save."}
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={saving || uploading !== null}
                onClick={() => setEditor(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploading !== null}
                className="inline-flex items-center gap-2 rounded-xl bg-navy-deep px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#243658] disabled:opacity-50"
              >
                <Save size={16} /> {saving ? "Saving..." : "Save and publish"}
              </button>
            </div>
          </div>
        </form>
      ) : loading ? (
        <div className={`${cardClass} p-8 text-sm text-slate-500`} role="status">
          Loading blogs...
        </div>
      ) : (
        <div className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-5 sm:px-6">
            <div>
              <h2 className="text-base font-bold text-navy-deep">All articles</h2>
              <p className="mt-1 text-sm text-slate-500">
                Edit your existing articles or add a new one.
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              {blogs.length} {blogs.length === 1 ? "article" : "articles"}
            </span>
          </div>
          {!blogs.length && (
            <div className="px-6 py-12 text-center text-sm text-slate-500">
              {ready
                ? "No blogs yet. Add your first article to get started."
                : "Blogs are unavailable. Try loading them again."}
            </div>
          )}
          {blogs.map((blog) => (
            <div
              key={blog.slug}
              className="flex flex-wrap items-center gap-4 border-b border-slate-100 px-5 py-4 last:border-b-0 sm:flex-nowrap sm:px-6"
            >
              <div className="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                {blog.image_url && isValidBlogImageUrl(blog.image_url) ? (
                  <img
                    src={blog.image_url}
                    alt=""
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <FileImage size={20} className="text-slate-400" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-navy-deep">{blog.title}</h3>
                <p className="mt-1 break-all text-xs text-slate-500">/blog/{blog.slug}</p>
                {blog.publish_at && new Date(blog.publish_at).getTime() > Date.now() && (
                  <p className="mt-1 text-xs font-semibold text-blue-700">
                    Scheduled:{" "}
                    {new Date(blog.publish_at).toLocaleString("en-IN", {
                      timeZone: "Asia/Kolkata",
                      dateStyle: "long",
                      timeStyle: "short",
                    })}{" "}
                    IST
                  </p>
                )}
              </div>
              <div className="ml-auto flex items-center gap-2">
                <a
                  href={`/blog/${blog.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  View <ArrowUpRight size={15} />
                </a>
                <button
                  type="button"
                  onClick={() => void editBlog(blog.slug)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-navy-deep shadow-sm hover:bg-slate-50"
                >
                  <Edit2 size={16} /> Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
