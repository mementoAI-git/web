import { Button } from "@/components/ui/button";
import { useRequestRecovery } from "@/hooks/use-request-recovery";
import DailyPromptSection from "../overview/sections/daily-prompt-section";
import { Link } from "react-router-dom";
import useSWR from "swr";
import CategoryCard from "@/components/category-card";
import endpoint from "@/api/endpoint";
import { collectionResponseFetcher } from "@/api/domain-fetchers";
import { TypographyH2 } from "@/components/ui/typography";
import { getExploreCategoryArtwork } from "@/utility/data/categories";
import type { ExploreCategory } from "@/features/explore/explore-types";
import { resolveExploreCatalog } from "@/features/explore/explore-catalog";

export default function ExplorePage() {
  const { data: categoryResponse, isLoading: categoriesLoading, error, mutate } = useSWR(
    endpoint.exploreCategories,
    collectionResponseFetcher<ExploreCategory>,
  );
  const retry = useRequestRecovery("explore-categories", error, mutate, "Categories couldn’t be loaded. Try again.");
  const { categories, usingBundledCatalog } = resolveExploreCatalog(
    categoryResponse?.data,
  );

  return (
    <div className="page-viewport hide-scrollbar">
      <div className="container">
        <div className="mx-auto w-full max-w-[800px] pt-6 md:pt-12">
          <DailyPromptSection pageTitle />
        </div>

        <div className="mx-auto w-full max-w-[800px] space-y-6 py-6 md:py-12">
          <div className="flex w-full items-center justify-between">
            <TypographyH2 className="font-garamond text-[30px] leading-[32px] text-text-neutral-strong sm:text-[40px] sm:leading-[48px]">
              Categories
            </TypographyH2>
            <Link
              to="/explore/categories"
              className="hidden text-lg font-inter font-semibold text-blue-6 underline"
            >
              See all
            </Link>
          </div>

          {error && <Button variant="outline" onClick={retry}>Retry loading categories</Button>}
          {!error && !categoriesLoading && usingBundledCatalog && (
            <p role="status" className="text-sm text-text-neutral-weak">
              Questions are temporarily unavailable while Topics is being
              updated.
            </p>
          )}
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-3 md:gap-x-4">
            {categories.map((category, index) => {
              if (!getExploreCategoryArtwork(category.slug)) return null;
              return (
                <CategoryCard
                  key={category.slug}
                  slug={category.slug}
                  title={category.title}
                  subtitle={category.description}
                  imageCategory={category.slug}
                  imageLoading={index === 0 ? "eager" : "lazy"}
                  imageSizes="(min-width: 768px) 260px, (min-width: 640px) 50vw, 100vw"
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
