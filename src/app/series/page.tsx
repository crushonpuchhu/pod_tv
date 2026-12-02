import type { Metadata } from "next";
import { CatalogGrid } from "@/components/catalog-grid";
import { getCatalog } from "@/lib/data";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "Series",
  description: "Live series channels: Indian dramas and international shows.",
};

export default async function SeriesPage() {
  const catalog = await getCatalog();
  const series = catalog.all.filter((t) => t.kind === "series");

  return (
    <div className="mx-auto max-w-[1600px] px-4 pb-10 pt-8 sm:px-6 lg:px-10">
      <div className="mb-6">
        <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">Series</h1>
        <p className="mt-1 text-[13px] text-white/55">
          {series.length} live series channels — Indian drama, English shows and international box sets.
        </p>
      </div>
      <CatalogGrid items={series} showKindFilter={false} />
    </div>
  );
}
