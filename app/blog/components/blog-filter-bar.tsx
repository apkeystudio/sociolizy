"use client";

import React, { useState, useTransition } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search, X } from "lucide-react";

interface CategoryItem {
  id: number;
  name: string;
  slug: string;
  color?: string | null;
  _count?: {
    articles: number;
  };
}

interface BlogFilterBarProps {
  categories: CategoryItem[];
  currentCategory: string;
  currentSearch: string;
}

export default function BlogFilterBar({
  categories,
  currentCategory,
  currentSearch,
}: BlogFilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [searchTerm, setSearchTerm] = useState(currentSearch || "");

  const handleCategorySelect = (slug: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (slug === "all") {
      params.delete("category");
    } else {
      params.set("category", slug);
    }
    params.delete("page");

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    if (searchTerm.trim()) {
      params.set("search", searchTerm.trim());
    } else {
      params.delete("search");
    }
    params.delete("page");

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const handleClearSearch = () => {
    setSearchTerm("");
    const params = new URLSearchParams(searchParams.toString());
    params.delete("search");
    params.delete("page");

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const isAll = !currentCategory || currentCategory === "all";

  return (
    <div className="card">
      <div className="card__body">
        <form onSubmit={handleSearchSubmit} className="filters">
          {/* Search Input Bar */}
          <div className="filters__row">
            <div className="filters__search">
              <Search className="ico" aria-hidden="true" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search articles..."
                aria-label="Search articles"
                className="input"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="icon-btn filters__clear"
                  aria-label="Clear search"
                >
                  <X className="ico ico--sm" aria-hidden="true" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="btn btn--ink btn--sm"
              aria-busy={isPending}
            >
              Search
            </button>
          </div>

          {/* Category Pills Slider */}
          <div className="chips-row">
            <button
              type="button"
              onClick={() => handleCategorySelect("all")}
              aria-pressed={isAll}
              className="chip"
            >
              All Topics
            </button>

            {categories.map((cat) => {
              const isActive = currentCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategorySelect(cat.slug)}
                  aria-pressed={isActive}
                  className="chip"
                >
                  <span>{cat.name}</span>
                  {typeof cat._count?.articles === "number" && (
                    <span>({cat._count.articles})</span>
                  )}
                </button>
              );
            })}
          </div>
        </form>
      </div>
    </div>
  );
}
