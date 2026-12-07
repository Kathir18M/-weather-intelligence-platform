import type { YouTubeRecommendationsResponse } from "@/types/weather";

interface YouTubePanelProps {
  data: YouTubeRecommendationsResponse | null;
}

export function YouTubePanel({ data }: YouTubePanelProps) {
  if (!data) {
    return null;
  }

  return (
    <section
      aria-label="Weather video recommendations"
      className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-md"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-white">
            Weather Video Insights
          </h3>
          <p className="text-xs text-slate-400">
            Search topic: <span className="font-mono text-slate-300">{data.query}</span>
          </p>
        </div>
        <span className="self-start rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 text-[11px] text-slate-300">
          YouTube Data API v3
        </span>
      </div>

      {!data.available || data.videos.length === 0 ? (
        <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-4 text-sm text-amber-200">
          {data.message ||
            "No video recommendations are available for the current configuration."}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {data.videos.map((video) => (
            <a
              key={video.video_id}
              href={video.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-slate-900/60 transition hover:border-sky-400/40"
            >
              {video.thumbnail_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={video.thumbnail_url}
                  alt={video.title}
                  className="aspect-video w-full object-cover transition group-hover:opacity-90"
                />
              )}
              <div className="flex flex-1 flex-col justify-between p-3.5">
                <h4 className="line-clamp-2 text-sm font-medium text-slate-100 group-hover:text-sky-300">
                  {video.title}
                </h4>
                <p className="mt-2 text-xs text-slate-400">{video.channel_title}</p>
              </div>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
