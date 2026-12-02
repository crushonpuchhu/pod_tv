import type { Metadata } from "next";
import { CatalogGrid } from "@/components/catalog-grid";
import { getCatalog } from "@/lib/data";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "Movies",
  description: "Live movie channels from India, Hollywood and world cinema.",
};

export default async function MoviesPage() {
  const catalog = await getCatalog();
  const movies = catalog.all.filter((t) => t.kind === "movie");

  return (
    <div className="mx-auto max-w-[1600px] px-4 pb-10 pt-8 sm:px-6 lg:px-10">
      <div className="mb-6">
        <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">Movies</h1>
        <p className="mt-1 text-[13px] text-white/55">
          {movies.length} live movie channels — Bollywood, South Indian, Hollywood and world cinema.
        </p>
      </div>
      <CatalogGrid items={movies} showKindFilter={false} />
    </div>
  );
}
