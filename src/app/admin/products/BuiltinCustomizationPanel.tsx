"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  summarizeCustomizationConfig,
  type ProductCustomizationConfig,
} from "@/config/personalization";
import { CustomizationBuilder } from "./CustomizationBuilder";

export type BuiltinProductSummary = {
  slug: string;
  title: string;
  image: string;
};

export function BuiltinCustomizationPanel({
  products,
  initialRules,
}: {
  products: BuiltinProductSummary[];
  initialRules: Record<string, ProductCustomizationConfig>;
}) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const [rules, setRules] = useState<Record<string, ProductCustomizationConfig>>(initialRules);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [draft, setDraft] = useState<ProductCustomizationConfig | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const filtered = products.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return p.title.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q);
  });

  async function saveRule(slug: string, config: ProductCustomizationConfig) {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/personalization", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, customizationConfig: config }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage({
          kind: "err",
          text: payload.detail ?? "Could not save personalization rule.",
        });
        return;
      }
      if (payload.rules) {
        setRules(payload.rules);
      }
      setEditingSlug(null);
      setDraft(null);
      setMessage({ kind: "ok", text: `Saved customer inputs for "${slug}".` });
      router.refresh();
    } catch {
      setMessage({ kind: "err", text: "Network error while saving rule." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-8 rounded-[20px] border border-line bg-white p-5 shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[22px] text-plum">
            Built-in Storefront Products — Customer Input Rules
          </h2>
          <p className="mt-0.5 text-[13.5px] text-plum-muted">
            Choose whether existing built-in gifts (like Name Bracelet, Photo Album, or Spotify
            Plaque) ask customers for Photos, Name/Text, Music, or Notes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="rounded-full border border-line bg-surface px-4 py-2 text-[13px] font-semibold text-plum transition-colors hover:border-brand hover:text-brand"
        >
          {expanded ? "Hide built-in rules" : `Configure built-in products (${products.length})`}
        </button>
      </div>

      {message ? (
        <p
          className={`mt-3 rounded-[10px] px-3 py-2 text-[13px] font-semibold ${
            message.kind === "ok"
              ? "bg-emerald-50 text-emerald-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {message.text}
        </p>
      ) : null}

      {expanded ? (
        <div className="mt-4 flex flex-col gap-3">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter built-in products (e.g. bracelet, album, spotify)…"
            className="w-full max-w-md rounded-[12px] border border-line bg-surface px-3.5 py-2 text-[13.5px] text-plum outline-none focus:border-brand"
          />

          <div className="divide-y divide-line/60 rounded-[16px] border border-line bg-surface/40">
            {filtered.map((item) => {
              const cfg = rules[item.slug];
              const badges = cfg ? summarizeCustomizationConfig(cfg) : [];
              const isEditing = editingSlug === item.slug && draft !== null;

              return (
                <div key={item.slug} className="p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-[8px] border border-line bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.image}
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-plum">{item.title}</p>
                        <p className="truncate font-mono text-[11.5px] text-plum-muted">
                          /product/{item.slug}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {badges.length > 0 ? (
                        badges.map((b) => (
                          <span
                            key={b}
                            className="rounded-full bg-section px-2.5 py-0.5 text-[11.5px] font-semibold text-plum"
                          >
                            {b}
                          </span>
                        ))
                      ) : (
                        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11.5px] font-semibold text-gray-600">
                          No customer inputs
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (isEditing) {
                            setEditingSlug(null);
                            setDraft(null);
                          } else if (cfg) {
                            setEditingSlug(item.slug);
                            setDraft(cfg);
                            setMessage(null);
                          }
                        }}
                        className="ml-2 rounded-full border border-line bg-white px-3.5 py-1 text-[12px] font-semibold text-plum transition-colors hover:border-brand hover:text-brand"
                      >
                        {isEditing ? "Close" : "Configure inputs"}
                      </button>
                    </div>
                  </div>

                  {isEditing && draft ? (
                    <div className="mt-3 rounded-[14px] border border-brand/25 bg-surface p-3.5">
                      <CustomizationBuilder value={draft} onChange={setDraft} />
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void saveRule(item.slug, draft)}
                          className="rounded-full bg-brand px-4 py-1.5 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                        >
                          {busy ? "Saving…" : "Save input rules"}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setEditingSlug(null);
                            setDraft(null);
                          }}
                          className="rounded-full border border-line bg-white px-4 py-1.5 text-[13px] font-semibold text-plum"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}
