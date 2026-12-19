import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { catalog, collections } from "@/config/catalog";
import { getProductDetail } from "@/config/product-details";
import { prisma } from "@/lib/prisma";
import { getMergedProductBySlug, getMergedProducts } from "@/services/product.service";
import { Container } from "@/components/ui/Container";
import { Breadcrumbs } from "@/components/layout/WhatsAppButton";
import {
  AlsoViewed,
  FrequentlyBought,
  ProductDetailView,
  ProductTabs,
  ReviewsSection,
} from "@/features/product";

/** Pre-render the static catalogue pages; database slugs render on demand. */
export const dynamicParams = true;
export const dynamic = "force-dynamic";
export const revalidate = 0;

export function generateStaticParams() {
  return catalog.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getMergedProductBySlug(slug);
  if (!product) return { title: "Product not found", robots: { index: false, follow: false } };

  return {
    title: product.title,
    description: product.description,
    alternates: { canonical: `/product/${encodeURIComponent(slug)}` },
    openGraph: {
      title: product.title,
      description: product.description,
      images: [{ url: product.image }],
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getMergedProductBySlug(slug);
  if (!product) notFound();

  const baseDetail = getProductDetail(product);
  const dbReviews = await prisma.productReview
    .findMany({
      where: { product: { slug } },
      orderBy: { createdAt: "desc" },
      take: 50,
    })
    .catch(() => []);

  const mappedDbReviews = dbReviews.map((r) => ({
    id: r.id,
    title: r.title,
    body: r.body,
    name: r.authorName,
    location: r.authorLocation || "India",
    daysAgo: Math.max(0, Math.floor((Date.now() - r.createdAt.getTime()) / (1000 * 60 * 60 * 24))),
    rating: r.rating,
    image: r.imageUrl || undefined,
  }));

  const detail =
    mappedDbReviews.length > 0
      ? (() => {
          const combined = [...mappedDbReviews, ...baseDetail.reviews];
          const prevTotal = baseDetail.reviewSummary.total;
          const prevSum = baseDetail.reviewSummary.rating * prevTotal;
          const newSum = mappedDbReviews.reduce((acc, r) => acc + r.rating, 0);
          const nextTotal = prevTotal + mappedDbReviews.length;
          return {
            ...baseDetail,
            reviews: combined,
            reviewSummary: {
              ...baseDetail.reviewSummary,
              total: nextTotal,
              rating: Number(((prevSum + newSum) / Math.max(1, nextTotal)).toFixed(1)),
            },
          };
        })()
      : baseDetail;

  // Build a related pool: products sharing a tag first, then the rest.
  const all = await getMergedProducts();
  const sameTag = all.filter(
    (p) => p.slug !== product.slug && p.tags.some((tag) => product.tags.includes(tag)),
  );
  const others = all.filter((p) => p.slug !== product.slug && !sameTag.includes(p));
  const pool = [...sameTag, ...others];
  const bundle = pool.slice(0, 2);
  const alsoViewed = pool.slice(2, 6);

  // Breadcrumb collection — the first collection this product belongs to.
  const collectionEntry = Object.entries(collections).find(
    ([key, value]) => key !== "gift-cards" && product.tags.includes(value.tag),
  );
  const collectionHref = collectionEntry ? `/collections/${collectionEntry[0]}` : "/shop";
  const collectionLabel = collectionEntry ? collectionEntry[1].title : "Shop";

  return (
    <Container className="pb-20 pt-6">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Shop", href: "/shop" },
          { label: collectionLabel, href: collectionHref },
          { label: product.title },
        ]}
      />

      <ProductDetailView product={product} detail={detail} />

      <ProductTabs detail={detail} image={detail.storyImage} />

      <FrequentlyBought product={product} related={bundle} />

      <ReviewsSection detail={detail} productId={product.id} productSlug={product.slug} />

      <AlsoViewed related={alsoViewed} collectionHref={collectionHref} />
    </Container>
  );
}
