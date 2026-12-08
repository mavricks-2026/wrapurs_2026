"use client";

import { useState } from "react";
import { AdminSelect } from "@/components/admin/AdminSelect";
import type { SiteSettings, TrendingAnimationStyle } from "@/services/settings.service";

const inputCls =
  "rounded-xl border border-line bg-surface px-3 py-2 text-[13.5px] text-plum outline-none focus:border-brand";

export function StorefrontControlsManager({ initialSettings }: { initialSettings: SiteSettings }) {
  const [branding, setBranding] = useState(initialSettings.branding);
  const [footer, setFooter] = useState(initialSettings.footer);
  const [homeLayout, setHomeLayout] = useState(initialSettings.homeLayout);
  const [seo, setSeo] = useState(initialSettings.seo);
  const [marketing, setMarketing] = useState(initialSettings.marketing);
  const [maintenance, setMaintenance] = useState(initialSettings.maintenance);
  const [policies, setPolicies] = useState(initialSettings.policies);
  const [faq, setFaq] = useState(initialSettings.faq);
  const [notifications, setNotifications] = useState(initialSettings.notifications);
  const [relationshipSection, setRelationshipSection] = useState(
    initialSettings.relationshipSection,
  );
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  function moveSection(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= homeLayout.sections.length) return;
    const next = [...homeLayout.sections];
    [next[index], next[target]] = [next[target], next[index]];
    setHomeLayout({ ...homeLayout, sections: next });
  }

  function toggleSection(index: number) {
    const next = homeLayout.sections.map((s, i) =>
      i === index ? { ...s, enabled: !s.enabled } : s,
    );
    setHomeLayout({ ...homeLayout, sections: next });
  }

  async function uploadAsset(file: File, onUrl: (url: string) => void) {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.url) onUrl(data.url);
  }

  async function saveAll(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branding,
          footer,
          homeLayout,
          seo,
          marketing,
          maintenance,
          policies,
          faq,
          notifications,
          relationshipSection,
        }),
      });
      if (res.ok) {
        setStatusMsg("All storefront controls saved successfully.");
      } else {
        setStatusMsg("Could not save storefront controls.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={saveAll} className="mt-10 flex flex-col gap-6">
      <div className="border-t border-line pt-8">
        <h2 className="font-display text-[26px] text-plum">
          Storefront Controls, SEO, Policies &amp; Maintenance
        </h2>
        <p className="mt-1 text-[14px] text-plum-muted">
          Manage branding assets, homepage section order, footer socials, SEO, promo popup, FAQ,
          legal policies, notifications, and maintenance mode.
        </p>
      </div>

      {/* Branding */}
      <section className="rounded-3xl border border-line bg-white p-5 shadow-card">
        <h3 className="font-display text-[20px] text-plum">Branding &amp; Logos</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Store Name
            <input
              type="text"
              value={branding.storeName}
              onChange={(e) => setBranding({ ...branding, storeName: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Tagline
            <input
              type="text"
              value={branding.tagline}
              onChange={(e) => setBranding({ ...branding, tagline: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Header Logo URL (or upload)
            <div className="flex gap-2">
              <input
                type="text"
                value={branding.logoUrl}
                onChange={(e) => setBranding({ ...branding, logoUrl: e.target.value })}
                placeholder="/uploads/..."
                className={`flex-1 ${inputCls}`}
              />
              <label className="cursor-pointer rounded-xl border border-line bg-section px-3 py-2 text-[12px] font-semibold text-plum hover:border-brand">
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void uploadAsset(f, (url) => setBranding((b) => ({ ...b, logoUrl: url })));
                  }}
                />
              </label>
            </div>
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Favicon URL (or upload)
            <div className="flex gap-2">
              <input
                type="text"
                value={branding.faviconUrl}
                onChange={(e) => setBranding({ ...branding, faviconUrl: e.target.value })}
                placeholder="/uploads/..."
                className={`flex-1 ${inputCls}`}
              />
              <label className="cursor-pointer rounded-xl border border-line bg-section px-3 py-2 text-[12px] font-semibold text-plum hover:border-brand">
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f)
                      void uploadAsset(f, (url) =>
                        setBranding((b) => ({ ...b, faviconUrl: url })),
                      );
                  }}
                />
              </label>
            </div>
          </label>
        </div>
      </section>

      {/* Homepage Layout Ordering */}
      <section className="rounded-3xl border border-line bg-white p-5 shadow-card">
        <h3 className="font-display text-[20px] text-plum">Homepage Section Order &amp; Visibility</h3>
        <div className="mt-3 flex flex-col gap-2">
          {homeLayout.sections.map((sec, idx) => (
            <div
              key={sec.key}
              className="flex items-center justify-between rounded-2xl border border-line bg-surface px-4 py-2.5"
            >
              <label className="flex items-center gap-2.5 text-[13.5px] font-semibold text-plum">
                <input
                  type="checkbox"
                  checked={sec.enabled}
                  onChange={() => toggleSection(idx)}
                  className="h-4 w-4 accent-brand"
                />
                <span>{sec.label}</span>
              </label>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => moveSection(idx, -1)}
                  disabled={idx === 0}
                  className="rounded-lg border border-line bg-white px-2.5 py-1 text-[12px] font-bold text-plum disabled:opacity-40"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => moveSection(idx, 1)}
                  disabled={idx === homeLayout.sections.length - 1}
                  className="rounded-lg border border-line bg-white px-2.5 py-1 text-[12px] font-bold text-plum disabled:opacity-40"
                >
                  ↓
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-1.5 border-t border-line/60 pt-4 sm:max-w-sm">
          <span className="text-[12.5px] font-bold text-plum">
            Trending Products Animation Style
          </span>
          <AdminSelect
            value={homeLayout.trendingAnimation ?? "marquee"}
            onChange={(val) =>
              setHomeLayout({
                ...homeLayout,
                trendingAnimation: val as TrendingAnimationStyle,
              })
            }
            options={[
              { value: "marquee", label: "Auto-Scrolling Marquee (Continuous)" },
              { value: "carousel", label: "Auto-Slide Carousel (Arrows & Dots)" },
              { value: "spotlight", label: "Spotlight Slider (Center Focus)" },
              { value: "grid", label: "Static Grid (Classic)" },
            ]}
          />
        </div>
      </section>

      {/* For Relationship Gift Section */}
      <section
        id="relationship"
        className="rounded-3xl border border-line bg-white p-5 shadow-card"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-[20px] text-plum">
              For Relationship Gift Section ({relationshipSection.items.length} cards)
            </h3>
            <p className="text-[12.5px] text-plum-muted">
              Shown directly below Shop by Category. Tag products with e.g. <code>mother</code>,{" "}
              <code>father</code>, <code>husband</code>, <code>couple</code> to match automatically.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-plum">
              <input
                type="checkbox"
                checked={relationshipSection.enabled}
                onChange={(e) =>
                  setRelationshipSection({ ...relationshipSection, enabled: e.target.checked })
                }
                className="h-4 w-4 accent-brand"
              />
              Show Section
            </label>
            <button
              type="button"
              onClick={() =>
                setRelationshipSection({
                  ...relationshipSection,
                  items: [
                    ...relationshipSection.items,
                    {
                      id: `rel-${Date.now()}`,
                      label: "New Relation",
                      imageUrl: "",
                      href: "/shop",
                    },
                  ].slice(0, 20),
                })
              }
              className="rounded-full bg-brand px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-brand-dark"
            >
              + Add Card
            </button>
          </div>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Section Heading
            <input
              type="text"
              value={relationshipSection.title}
              onChange={(e) =>
                setRelationshipSection({ ...relationshipSection, title: e.target.value })
              }
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Highlighted Word
            <input
              type="text"
              value={relationshipSection.highlight}
              onChange={(e) =>
                setRelationshipSection({ ...relationshipSection, highlight: e.target.value })
              }
              className={inputCls}
            />
          </label>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {relationshipSection.items.map((item, idx) => (
            <div
              key={item.id}
              className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-3"
            >
              <div className="flex items-center gap-2.5">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-line bg-white">
                  {item.imageUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={item.imageUrl}
                      alt={item.label}
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </div>
                <input
                  type="text"
                  value={item.label}
                  onChange={(e) => {
                    const next = relationshipSection.items.map((r, i) =>
                      i === idx ? { ...r, label: e.target.value } : r,
                    );
                    setRelationshipSection({ ...relationshipSection, items: next });
                  }}
                  placeholder="Label (e.g. Mother)"
                  className={`min-w-0 flex-1 ${inputCls}`}
                />
                <label className="cursor-pointer rounded-full border border-line bg-white px-2.5 py-1 text-[11.5px] font-semibold text-plum hover:border-brand">
                  {item.imageUrl ? "Change" : "+ Photo"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        void uploadAsset(f, (url) => {
                          setRelationshipSection((prev) => ({
                            ...prev,
                            items: prev.items.map((r, i) =>
                              i === idx ? { ...r, imageUrl: url } : r,
                            ),
                          }));
                        });
                      }
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setRelationshipSection({
                      ...relationshipSection,
                      items: relationshipSection.items.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-[12px] font-bold text-rose-600 hover:underline"
                >
                  ×
                </button>
              </div>
              <input
                type="text"
                value={item.href}
                onChange={(e) => {
                  const next = relationshipSection.items.map((r, i) =>
                    i === idx ? { ...r, href: e.target.value } : r,
                  );
                  setRelationshipSection({ ...relationshipSection, items: next });
                }}
                placeholder="/shop?tag=mother"
                className={`text-[12px] ${inputCls}`}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Footer & Socials */}
      <section className="rounded-3xl border border-line bg-white p-5 shadow-card">
        <h3 className="font-display text-[20px] text-plum">Footer Bio, Address &amp; Socials</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted sm:col-span-2">
            Footer Brand Bio
            <textarea
              rows={2}
              value={footer.bio}
              onChange={(e) => setFooter({ ...footer, bio: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Studio Address
            <input
              type="text"
              value={footer.address}
              onChange={(e) => setFooter({ ...footer, address: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Instagram URL
            <input
              type="url"
              value={footer.instagramUrl}
              onChange={(e) => setFooter({ ...footer, instagramUrl: e.target.value })}
              placeholder="https://instagram.com/..."
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Facebook URL
            <input
              type="url"
              value={footer.facebookUrl}
              onChange={(e) => setFooter({ ...footer, facebookUrl: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            YouTube URL
            <input
              type="url"
              value={footer.youtubeUrl}
              onChange={(e) => setFooter({ ...footer, youtubeUrl: e.target.value })}
              className={inputCls}
            />
          </label>
        </div>
      </section>

      {/* SEO & Marketing Popup */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-line bg-white p-5 shadow-card">
          <h3 className="font-display text-[20px] text-plum">SEO Controls</h3>
          <div className="mt-3 flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
              Default Title
              <input
                type="text"
                value={seo.titleSuffix}
                onChange={(e) => setSeo({ ...seo, titleSuffix: e.target.value })}
                className={inputCls}
              />
            </label>
            <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
              Meta Description
              <textarea
                rows={2}
                value={seo.defaultDescription}
                onChange={(e) => setSeo({ ...seo, defaultDescription: e.target.value })}
                className={inputCls}
              />
            </label>
            <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
              Keywords (comma separated)
              <input
                type="text"
                value={seo.keywords}
                onChange={(e) => setSeo({ ...seo, keywords: e.target.value })}
                className={inputCls}
              />
            </label>
            <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
              Social Share OG Image URL
              <input
                type="text"
                value={seo.ogImageUrl}
                onChange={(e) => setSeo({ ...seo, ogImageUrl: e.target.value })}
                className={inputCls}
              />
            </label>
          </div>
        </section>

        <section className="rounded-3xl border border-line bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-[20px] text-plum">Promotional Popup</h3>
            <label className="flex items-center gap-2 text-[12.5px] font-semibold text-plum">
              <input
                type="checkbox"
                checked={marketing.popupEnabled}
                onChange={(e) => setMarketing({ ...marketing, popupEnabled: e.target.checked })}
                className="h-4 w-4 accent-brand"
              />
              Enable Popup
            </label>
          </div>
          <div className="mt-3 flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
              Popup Title
              <input
                type="text"
                value={marketing.popupTitle}
                onChange={(e) => setMarketing({ ...marketing, popupTitle: e.target.value })}
                className={inputCls}
              />
            </label>
            <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
              Popup Message
              <textarea
                rows={2}
                value={marketing.popupBody}
                onChange={(e) => setMarketing({ ...marketing, popupBody: e.target.value })}
                className={inputCls}
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
                Coupon Code
                <input
                  type="text"
                  value={marketing.popupCouponCode}
                  onChange={(e) =>
                    setMarketing({ ...marketing, popupCouponCode: e.target.value.toUpperCase() })
                  }
                  className={inputCls}
                />
              </label>
              <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
                CTA Button Label
                <input
                  type="text"
                  value={marketing.popupCtaLabel}
                  onChange={(e) => setMarketing({ ...marketing, popupCtaLabel: e.target.value })}
                  className={inputCls}
                />
              </label>
            </div>
          </div>
        </section>
      </div>

      {/* Maintenance Mode & Notifications */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-line bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-[20px] text-plum">Maintenance Mode</h3>
            <label className="flex items-center gap-2 text-[12.5px] font-semibold text-rose-700">
              <input
                type="checkbox"
                checked={maintenance.enabled}
                onChange={(e) => setMaintenance({ ...maintenance, enabled: e.target.checked })}
                className="h-4 w-4 accent-rose-600"
              />
              Enable Maintenance
            </label>
          </div>
          <div className="mt-3 flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
              Headline
              <input
                type="text"
                value={maintenance.headline}
                onChange={(e) => setMaintenance({ ...maintenance, headline: e.target.value })}
                className={inputCls}
              />
            </label>
            <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
              Message
              <textarea
                rows={2}
                value={maintenance.message}
                onChange={(e) => setMaintenance({ ...maintenance, message: e.target.value })}
                className={inputCls}
              />
            </label>
          </div>
        </section>

        <section className="rounded-3xl border border-line bg-white p-5 shadow-card">
          <h3 className="font-display text-[20px] text-plum">Order Notifications</h3>
          <div className="mt-3 flex flex-col gap-2 text-[13px]">
            <label className="flex items-center gap-2 font-semibold text-plum">
              <input
                type="checkbox"
                checked={notifications.emailOrderPlaced}
                onChange={(e) =>
                  setNotifications({ ...notifications, emailOrderPlaced: e.target.checked })
                }
                className="h-4 w-4 accent-brand"
              />
              Order Confirmation Alert
            </label>
            <label className="flex items-center gap-2 font-semibold text-plum">
              <input
                type="checkbox"
                checked={notifications.emailOrderShipped}
                onChange={(e) =>
                  setNotifications({ ...notifications, emailOrderShipped: e.target.checked })
                }
                className="h-4 w-4 accent-brand"
              />
              Shipping &amp; Tracking Alert
            </label>
            <label className="flex flex-col gap-1 pt-2 text-[12px] font-semibold text-plum-muted">
              WhatsApp Status Template
              <textarea
                rows={2}
                value={notifications.whatsappTemplate}
                onChange={(e) =>
                  setNotifications({ ...notifications, whatsappTemplate: e.target.value })
                }
                className={inputCls}
              />
            </label>
          </div>
        </section>
      </div>

      {/* Policies & FAQ */}
      <section className="rounded-3xl border border-line bg-white p-5 shadow-card">
        <h3 className="font-display text-[20px] text-plum">Store Policies &amp; FAQ</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Privacy Policy
            <textarea
              rows={3}
              value={policies.privacyBody}
              onChange={(e) => setPolicies({ ...policies, privacyBody: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Shipping &amp; Delivery Policy
            <textarea
              rows={3}
              value={policies.shippingBody}
              onChange={(e) => setPolicies({ ...policies, shippingBody: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Terms &amp; Conditions
            <textarea
              rows={3}
              value={policies.termsBody}
              onChange={(e) => setPolicies({ ...policies, termsBody: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Cancellation &amp; Refund Policy
            <textarea
              rows={3}
              value={policies.refundBody}
              onChange={(e) => setPolicies({ ...policies, refundBody: e.target.value })}
              className={inputCls}
            />
          </label>
        </div>

        <div className="mt-5 border-t border-line pt-4">
          <div className="flex items-center justify-between">
            <h4 className="text-[14px] font-bold text-plum">FAQ Items ({faq.items.length})</h4>
            <button
              type="button"
              onClick={() =>
                setFaq({
                  ...faq,
                  items: [...faq.items, { question: "New question?", answer: "Answer here." }],
                })
              }
              className="rounded-full border border-brand px-3 py-1 text-[12px] font-semibold text-brand hover:bg-brand hover:text-white"
            >
              + Add FAQ
            </button>
          </div>
          <div className="mt-3 flex flex-col gap-2.5">
            {faq.items.map((item, idx) => (
              <div key={idx} className="grid gap-2 rounded-2xl border border-line bg-surface p-3 sm:grid-cols-12">
                <input
                  type="text"
                  value={item.question}
                  onChange={(e) => {
                    const next = faq.items.map((f, i) =>
                      i === idx ? { ...f, question: e.target.value } : f,
                    );
                    setFaq({ ...faq, items: next });
                  }}
                  placeholder="Question"
                  className={`sm:col-span-5 ${inputCls}`}
                />
                <input
                  type="text"
                  value={item.answer}
                  onChange={(e) => {
                    const next = faq.items.map((f, i) =>
                      i === idx ? { ...f, answer: e.target.value } : f,
                    );
                    setFaq({ ...faq, items: next });
                  }}
                  placeholder="Answer"
                  className={`sm:col-span-6 ${inputCls}`}
                />
                <button
                  type="button"
                  onClick={() =>
                    setFaq({ ...faq, items: faq.items.filter((_, i) => i !== idx) })
                  }
                  className="text-[12px] font-semibold text-rose-600 hover:underline sm:col-span-1"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="flex items-center justify-between rounded-2xl border border-line bg-white px-5 py-3 shadow-soft">
        <span className="text-[13px] font-semibold text-brand-dark">{statusMsg ?? ""}</span>
        <button
          type="submit"
          disabled={saving}
          className="rounded-full bg-brand px-6 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save Storefront Controls"}
        </button>
      </div>
    </form>
  );
}
