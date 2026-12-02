export default function Loading() {
  return (
    <div className="-mt-16 sm:-mt-[72px]">
      <div className="relative flex min-h-[560px] items-center bg-[#0f1014] px-4 sm:min-h-[620px] sm:px-6 lg:px-10">
        <div className="w-full max-w-[620px] space-y-4">
          <div className="skeleton-pulse h-6 w-40 rounded-full" />
          <div className="skeleton-pulse h-14 w-[85%] rounded-xl" />
          <div className="skeleton-pulse h-4 w-full rounded" />
          <div className="skeleton-pulse h-4 w-[70%] rounded" />
          <div className="flex gap-3 pt-2">
            <div className="skeleton-pulse h-12 w-36 rounded-xl" />
            <div className="skeleton-pulse h-12 w-40 rounded-xl" />
          </div>
        </div>
      </div>
      <div className="space-y-8 px-4 py-8 sm:px-6 lg:px-10">
        {[0, 1, 2].map((row) => (
          <div key={row} className="space-y-3">
            <div className="skeleton-pulse h-5 w-48 rounded" />
            <div className="flex gap-3 overflow-hidden">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="skeleton-pulse aspect-[2/3] w-[134px] shrink-0 rounded-xl sm:w-[152px] lg:w-[170px]" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
