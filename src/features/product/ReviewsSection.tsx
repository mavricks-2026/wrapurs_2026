"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { ProductDetail, Review } from "@/config/product-details";
import { AnimatedText, Reveal, StaggerGroup, StaggerItem } from "@/components/motion";
import { Icon } from "@/components/ui/Icon";
import { StarRating } from "@/components/common/StarRating";
import { cn } from "@/lib/utils";

const SORTS = ["Most Helpful First", "Newest Reviews", "With Customer Photos"] as const;

/** Turn a "days ago" number into a friendly relative label. */
function relativeDate(daysAgo: number) {
  if (daysAgo <= 0) return "Today";
  if (daysAgo === 1) return "1 day ago";
  if (daysAgo < 14) return `${daysAgo} days ago`;
  const weeks = Math.round(daysAgo / 7);
  return weeks <= 1 ? "1 week ago" : `${weeks} weeks ago`;
}

/**
 * ReviewsSection — rating summary with distribution bars, interactive
 * "Write a Review" form (with optional photo upload), and sortable review list.
 */
export function ReviewsSection({
  detail,
  productId,
  productSlug,
}: {
  detail: ProductDetail;
  productId?: string;
  productSlug?: string;
}) {
  const [sort, setSort] = useState<(typeof SORTS)[number]>(SORTS[0]);
  const [reviews, setReviews] = useState<Review[]>(detail.reviews);
  const [avgRating, setAvgRating] = useState<number>(detail.reviewSummary.rating);
  const [totalCount, setTotalCount] = useState<number>(detail.reviewSummary.total);

  const [formOpen, setFormOpen] = useState(false);
  const [ratingInput, setRatingInput] = useState(5);
  const [authorName, setAuthorName] = useState("");
  const [authorLocation, setAuthorLocation] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const breakdown = detail.reviewSummary.breakdown;

  const displayedReviews = useMemo(() => {
    if (sort === "With Customer Photos") {
      return reviews.filter((r) => Boolean(r.image));
    }
    if (sort === "Newest Reviews") {
      return [...reviews].sort((a, b) => a.daysAgo - b.daysAgo);
    }
    return reviews;
  }, [reviews, sort]);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingPhoto(true);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        setErrorMsg(data.message || data.error || "Could not upload photo.");
      } else {
        setImageUrl(data.url as string);
      }
    } catch {
      setErrorMsg("Photo upload failed. Please try again.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          productSlug,
          rating: ratingInput,
          authorName,
          authorLocation,
          title,
          body,
          imageUrl: imageUrl || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.review) {
        setErrorMsg(data.error || "Could not submit your review. Please check all fields.");
        return;
      }

      const nextTotal = totalCount + 1;
      const nextAvg = Number(((avgRating * totalCount + ratingInput) / nextTotal).toFixed(1));
      setReviews((prev) => [data.review as Review, ...prev]);
      setTotalCount(nextTotal);
      setAvgRating(nextAvg);

      setAuthorName("");
      setAuthorLocation("");
      setTitle("");
      setBody("");
      setImageUrl("");
      setRatingInput(5);
      setFormOpen(false);
      setSuccessMsg("Thank you! Your review has been published.");
    } catch {
      setErrorMsg("Network error while submitting review. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mt-14">
      <Reveal>
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <AnimatedText
            as="h2"
            text="Customer Stories & Reviews"
            highlight="Reviews"
            className="font-display text-[26px] text-plum sm:text-[30px]"
          />
          <button
            type="button"
            onClick={() => {
              setFormOpen((v) => !v);
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className="inline-flex w-fit items-center gap-2 rounded-full border border-brand px-5 py-2.5 font-mono text-[12px] font-medium uppercase tracking-[0.12em] text-brand transition-colors hover:bg-section"
          >
            <Icon name={formOpen ? "close" : "rate_review"} className="text-[18px]" />
            {formOpen ? "Close Form" : "Write a Review"}
          </button>
        </div>
      </Reveal>

      {successMsg ? (
        <div className="mb-5 flex items-center gap-2 rounded-[16px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13.5px] font-semibold text-emerald-800">
          <Icon name="check_circle" className="text-[18px]" />
          <span>{successMsg}</span>
        </div>
      ) : null}

      {formOpen ? (
        <form
          onSubmit={handleSubmit}
          className="mb-8 rounded-[24px] border border-brand/30 bg-white p-5 shadow-soft sm:p-6"
        >
          <h3 className="font-display text-[22px] text-plum">Share Your Experience</h3>
          <p className="mt-0.5 font-body text-[13px] text-plum-muted">
            Tell other shoppers how your personalized keepsake turned out.
          </p>

          {errorMsg ? (
            <div className="mt-3 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] font-semibold text-rose-700">
              {errorMsg}
            </div>
          ) : null}

          <div className="mt-4">
            <label className="block font-body text-[13px] font-semibold text-plum">
              Your Rating *
            </label>
            <div className="mt-1.5 flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRatingInput(star)}
                  aria-label={`Rate ${star} stars`}
                  className="rounded-full p-1 transition-transform hover:scale-110"
                >
                  <Icon
                    name="star"
                    filled={star <= ratingInput}
                    className={cn(
                      "text-[28px]",
                      star <= ratingInput ? "text-amber-400" : "text-line",
                    )}
                  />
                </button>
              ))}
              <span className="ml-2 font-body text-[13px] font-semibold text-plum-muted">
                {ratingInput} / 5
              </span>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-body text-[13px] font-semibold text-plum">
                Your Name *
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="e.g. Priya Sharma"
                className="mt-1.5 w-full rounded-[14px] border border-line bg-surface px-3.5 py-2.5 font-body text-[14px] text-plum outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="block font-body text-[13px] font-semibold text-plum">
                City / Location (Optional)
              </label>
              <input
                type="text"
                maxLength={60}
                value={authorLocation}
                onChange={(e) => setAuthorLocation(e.target.value)}
                placeholder="e.g. Mumbai"
                className="mt-1.5 w-full rounded-[14px] border border-line bg-surface px-3.5 py-2.5 font-body text-[14px] text-plum outline-none focus:border-brand"
              />
            </div>
          </div>

          <div className="mt-4">
            <label className="block font-body text-[13px] font-semibold text-plum">
              Review Headline *
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Beautiful craftsmanship & fast delivery!"
              className="mt-1.5 w-full rounded-[14px] border border-line bg-surface px-3.5 py-2.5 font-body text-[14px] text-plum outline-none focus:border-brand"
            />
          </div>

          <div className="mt-4">
            <label className="block font-body text-[13px] font-semibold text-plum">
              Your Review *
            </label>
            <textarea
              required
              rows={3}
              maxLength={1500}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write what you loved about the product, packaging, or personalization..."
              className="mt-1.5 w-full rounded-[14px] border border-line bg-surface px-3.5 py-2.5 font-body text-[14px] text-plum outline-none focus:border-brand"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 font-body text-[13px] font-semibold text-plum transition-colors hover:border-brand hover:text-brand">
                <Icon name="add_a_photo" className="text-[18px]" />
                <span>{uploadingPhoto ? "Uploading..." : imageUrl ? "Change Photo" : "Add Photo (Optional)"}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingPhoto}
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
              {imageUrl ? (
                <div className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl}
                    alt="Uploaded review preview"
                    className="h-11 w-11 rounded-[10px] border border-line object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setImageUrl("")}
                    className="text-[12px] font-semibold text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ) : null}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-full border border-line px-5 py-2.5 font-body text-[13px] font-semibold text-plum-muted hover:border-plum"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || uploadingPhoto}
                className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-2.5 font-mono text-[12.5px] font-semibold uppercase tracking-[0.1em] text-white shadow-soft transition-colors hover:bg-brand-dark disabled:opacity-60"
              >
                {submitting ? "Submitting..." : "Submit Review"}
              </button>
            </div>
          </div>
        </form>
      ) : null}

      <Reveal delay={0.05}>
        <div className="mb-5 flex flex-wrap gap-2">
          {SORTS.map((label) => (
            <button
              key={label}
              type="button"
              onClick={() => setSort(label)}
              aria-pressed={sort === label}
              className={cn(
                "rounded-full px-3.5 py-1.5 font-body text-[13px] font-semibold transition-colors",
                sort === label
                  ? "bg-brand text-white"
                  : "border border-line bg-white text-plum-muted hover:border-brand hover:text-brand",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </Reveal>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Summary */}
        <Reveal className="lg:col-span-4" from="left">
          <div className="rounded-[24px] border border-line bg-white p-5 shadow-soft">
            <div className="flex items-end gap-2">
              <span className="font-display text-[46px] leading-none text-brand-dark">
                {avgRating.toFixed(1)}
              </span>
              <span className="pb-1 font-body text-[13px] text-plum-muted">out of 5.0</span>
            </div>
            <StarRating rating={avgRating} allowHalf className="mt-1.5" iconClassName="text-[20px]" />
            <p className="mt-2 font-body text-[13px] text-plum-muted">
              {totalCount.toLocaleString("en-IN")} verified purchasers
            </p>

            <div className="mt-4 flex flex-col gap-2">
              {breakdown.map((row) => (
                <div key={row.stars} className="flex items-center gap-3">
                  <span className="w-14 shrink-0 font-body text-[12px] font-semibold text-plum-muted">
                    {row.stars} Star
                  </span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-section">
                    <motion.span
                      className="block h-full rounded-full bg-brand"
                      initial={{ width: 0 }}
                      whileInView={{ width: `${row.percent}%` }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </span>
                  <span className="w-9 shrink-0 text-right font-body text-[12px] text-plum-muted">
                    {row.percent}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        {/* Review list */}
        <div className="lg:col-span-8">
          <Reveal>
            <div className="mb-4 rounded-[16px] bg-section px-4 py-3">
              <p className="font-body text-[13px] font-bold text-brand-dark">
                Authentic Keepsake Reviews
              </p>
              <p className="font-body text-[12px] text-plum-muted">
                Every review corresponds to a verified customized production batch.
              </p>
            </div>
          </Reveal>

          {displayedReviews.length === 0 ? (
            <div className="rounded-[20px] border border-dashed border-line bg-white p-6 text-center">
              <p className="font-body text-[14px] text-plum-muted">
                No reviews with customer photos yet. Be the first to share a photo!
              </p>
            </div>
          ) : (
            <StaggerGroup className="flex flex-col gap-4">
              {displayedReviews.map((review, idx) => (
                <StaggerItem key={review.id || `${review.title}-${idx}`}>
                  <article className="rounded-[20px] border border-line bg-white p-4 shadow-soft sm:p-5">
                    <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <StarRating rating={review.rating} iconClassName="text-[16px]" />
                      <span className="inline-flex items-center gap-1 rounded-full bg-section px-2.5 py-0.5 font-body text-[11px] font-semibold text-brand-dark">
                        <Icon name="verified" filled className="text-[13px]" />
                        Verified Buyer
                      </span>
                      <span className="font-body text-[12px] text-plum-muted">
                        {relativeDate(review.daysAgo)}
                      </span>
                    </div>

                    <h3 className="font-body text-[15px] font-bold text-plum">{review.title}</h3>
                    <p className="mt-1 font-body text-[14px] leading-relaxed text-plum-muted">
                      {review.body}
                    </p>

                    {review.image ? (
                      <div className="relative mt-3 h-40 w-full max-w-xs overflow-hidden rounded-[16px] border border-line bg-surface">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={review.image}
                          alt={`Photo shared by ${review.name}`}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : null}

                    <div className="mt-3 flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand font-mono text-[13px] font-bold uppercase tracking-[0.12em] text-white">
                        {review.name.charAt(0)}
                      </span>
                      <div>
                        <p className="font-body text-[13px] font-semibold text-plum">
                          {review.name}
                        </p>
                        <p className="font-body text-[12px] text-plum-muted">{review.location}</p>
                      </div>
                    </div>
                  </article>
                </StaggerItem>
              ))}
            </StaggerGroup>
          )}
        </div>
      </div>
    </section>
  );
}
