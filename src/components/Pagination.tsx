"use client";

type Props = { page: number; totalPages: number; onPageChange: (page: number) => void; };

export function Pagination({ page, totalPages, onPageChange }: Props) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-1 pt-2">
      <button onClick={() => onPageChange(page - 1)} disabled={page === 1}
        className="k-btn-outline k-btn-xs disabled:opacity-30 disabled:cursor-not-allowed">
        ←
      </button>
      {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
        <button key={p} onClick={() => onPageChange(p)}
          className={`w-8 h-8 text-xs rounded-lg transition-all hover:opacity-80 ${
            p === page ? "k-tab-active font-semibold" : "k-tab-inactive"
          }`}>
          {p}
        </button>
      ))}
      <button onClick={() => onPageChange(page + 1)} disabled={page === totalPages}
        className="k-btn-outline k-btn-xs disabled:opacity-30 disabled:cursor-not-allowed">
        →
      </button>
    </div>
  );
}
