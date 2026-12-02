import type { Metadata } from "next";
import { CatalogGrid } from "@/components/catalog-grid";
import { getCatalog } from "@/lib/data";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "Explore",
  description: "Search every movie and series channel in the catalogue.",
};

export default async function ExplorePage() {
  const catalog = await getCatalog();

  return (
    <div className="mx-auto max-w-[1600px] px-4 pb-10 pt-8 sm:px-6 lg:px-10">
      <div className="mb-6">
        <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">Explore</h1>
        <p className="mt-1 text-[13px] text-white/55">
          Everything in one place: {catalog.all.length.toLocaleString()} channels, filtered by language, region and
          type.
        </p>
      </div>
      <CatalogGrid items={catalog.all} />
    </div>
  );
}
