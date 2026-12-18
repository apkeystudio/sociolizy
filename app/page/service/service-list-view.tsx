"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Search,
  X,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Info,
  ShoppingCart,
  RefreshCw,
  Globe,
  SlidersHorizontal,
  AlertCircle,
  ShieldCheck,
  Filter,
} from "lucide-react";

export interface PublicServiceItem {
  id: number;
  uuid: string;
  service_id: string;
  service_name: string;
  slug: string;
  min: number;
  max: number;
  desc: string | null;
  rate_sale: number;
  category?: {
    id: number;
    name: string;
    slug: string;
    icon?: string | null;
    platform?: {
      id: number;
      name: string;
      slug: string;
      icon?: string | null;
    } | null;
  } | null;
}

interface ServiceListViewProps {
  initialServices: PublicServiceItem[];
}

export default function ServiceListView({ initialServices }: ServiceListViewProps) {
  const [services, setServices] = useState<PublicServiceItem[]>(initialServices || []);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filters & Search State
  const [search, setSearch] = useState("");
  const [selectedPlatform, setSelectedPlatform] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState("id_asc");

  // Pagination State - Default 10 per page
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Service Detail Modal State
  const [selectedService, setSelectedService] = useState<PublicServiceItem | null>(null);

  // Extract unique platforms
  const platformList = useMemo(() => {
    const map = new Map<string, { name: string; count: number }>();
    services.forEach((s) => {
      const pName = s.category?.platform?.name || "Other";
      const existing = map.get(pName);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(pName, { name: pName, count: 1 });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [services]);

  // Extract available categories based on selected platform
  const categoryList = useMemo(() => {
    const map = new Map<string, { id: number; name: string; platformName?: string }>();
    services.forEach((s) => {
      if (s.category) {
        const platName = s.category.platform?.name || "Other";
        if (selectedPlatform === "all" || platName.toLowerCase() === selectedPlatform.toLowerCase()) {
          const key = String(s.category.id);
          if (!map.has(key)) {
            map.set(key, {
              id: s.category.id,
              name: s.category.name,
              platformName: platName,
            });
          }
        }
      }
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [services, selectedPlatform]);

  // Reset category filter if not in current platform
  useEffect(() => {
    if (selectedCategory !== "all") {
      const exists = categoryList.some((c) => String(c.id) === selectedCategory);
      if (!exists) {
        setSelectedCategory("all");
      }
    }
  }, [selectedPlatform, categoryList, selectedCategory]);

  // Reset to first page when search/filter inputs change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedPlatform, selectedCategory, itemsPerPage, sortBy]);

  // Close the detail modal with Escape
  useEffect(() => {
    if (!selectedService) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedService(null);
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedService]);

  // Filter & Sort services
  const filteredServices = useMemo(() => {
    return services
      .filter((svc) => {
        // 1. Text search
        if (search.trim()) {
          const query = search.toLowerCase();
          const matchName = svc.service_name.toLowerCase().includes(query);
          const matchId = String(svc.service_id || svc.id).includes(query);
          const matchCat = svc.category?.name.toLowerCase().includes(query);
          const matchPlat = svc.category?.platform?.name.toLowerCase().includes(query);
          if (!matchName && !matchId && !matchCat && !matchPlat) {
            return false;
          }
        }

        // 2. Platform filter
        if (selectedPlatform !== "all") {
          const platName = svc.category?.platform?.name || "Other";
          if (platName.toLowerCase() !== selectedPlatform.toLowerCase()) {
            return false;
          }
        }

        // 3. Category filter
        if (selectedCategory !== "all") {
          if (String(svc.category?.id) !== selectedCategory) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case "id_desc":
            return Number(b.service_id || b.id) - Number(a.service_id || a.id);
          case "price_asc":
            return a.rate_sale - b.rate_sale;
          case "price_desc":
            return b.rate_sale - a.rate_sale;
          case "name_asc":
            return a.service_name.localeCompare(b.service_name);
          case "name_desc":
            return b.service_name.localeCompare(a.service_name);
          case "min_asc":
            return a.min - b.min;
          case "max_desc":
            return b.max - a.max;
          case "id_asc":
          default:
            return Number(a.service_id || a.id) - Number(b.service_id || b.id);
        }
      });
  }, [services, search, selectedPlatform, selectedCategory, sortBy]);

  // Pagination Math
  const totalItems = filteredServices.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  const paginatedServices = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredServices.slice(start, start + itemsPerPage);
  }, [filteredServices, currentPage, itemsPerPage]);

  // Generate pagination page numbers
  const pageNumbers = useMemo(() => {
    const pages: (number | string)[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, "...", totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, "...", totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages);
      }
    }
    return pages;
  }, [totalPages, currentPage]);

  // Refresh data handler
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch("/api/services");
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setServices(json.data);
      }
    } catch (err) {
      console.error("Failed to refresh services:", err);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  const resetFilters = () => {
    setSearch("");
    setSelectedPlatform("all");
    setSelectedCategory("all");
    setSortBy("id_asc");
  };

  const hasActiveFilters =
    Boolean(search) || selectedPlatform !== "all" || selectedCategory !== "all";

  return (
    <div className="flow">
      {/* Search & Filter Card */}
      <div className="card">
        <div className="card__body filters">
          <div className="filters__row">
            <div className="filters__search">
              <Search className="ico" aria-hidden="true" />
              <input
                type="text"
                className="input"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search services by name, ID, category, platform..."
                aria-label="Search services by name, ID, category, platform..."
              />
              {search && (
                <button
                  type="button"
                  className="icon-btn filters__clear"
                  onClick={() => setSearch("")}
                  title="Clear search"
                  aria-label="Clear search"
                >
                  <X className="ico ico--sm" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="filters__row">
              {hasActiveFilters && (
                <button type="button" className="chip" onClick={resetFilters}>
                  <X className="ico ico--sm" aria-hidden="true" />
                  <span>Reset Filters</span>
                </button>
              )}

              <button
                type="button"
                className="chip"
                onClick={handleRefresh}
                disabled={isRefreshing}
                title="Refresh services list"
              >
                <RefreshCw
                  className={isRefreshing ? "ico ico--sm is-spin" : "ico ico--sm"}
                  aria-hidden="true"
                />
                <span>{isRefreshing ? "Loading..." : "Refresh"}</span>
              </button>
            </div>
          </div>

          <div className="filters__grid">
            <div className="field">
              <label htmlFor="filter-platform">
                <Globe className="ico ico--sm" aria-hidden="true" /> Platform
              </label>
              <select
                id="filter-platform"
                className="select"
                value={selectedPlatform}
                onChange={(e) => setSelectedPlatform(e.target.value)}
              >
                <option value="all">All Platforms ({services.length})</option>
                {platformList.map((plat) => (
                  <option key={plat.name} value={plat.name}>
                    {plat.name} ({plat.count})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="filter-category">
                <Filter className="ico ico--sm" aria-hidden="true" /> Category
              </label>
              <select
                id="filter-category"
                className="select"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="all">All Categories ({categoryList.length})</option>
                {categoryList.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.platformName ? `[${cat.platformName}] ` : ""}
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="filter-sort">
                <ArrowUpDown className="ico ico--sm" aria-hidden="true" /> Sort By
              </label>
              <select
                id="filter-sort"
                className="select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="id_asc">Service ID (Low to High)</option>
                <option value="id_desc">Service ID (High to Low)</option>
                <option value="price_asc">Price (Low to High)</option>
                <option value="price_desc">Price (High to Low)</option>
                <option value="name_asc">Service Name (A - Z)</option>
                <option value="name_desc">Service Name (Z - A)</option>
                <option value="min_asc">Min Order (Low to High)</option>
                <option value="max_desc">Max Order (High to Low)</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="filter-per-page">
                <SlidersHorizontal className="ico ico--sm" aria-hidden="true" /> Per Page
              </label>
              <select
                id="filter-per-page"
                className="select"
                value={itemsPerPage}
                onChange={(e) => setItemsPerPage(Number(e.target.value))}
              >
                <option value={10}>10 per page (Default)</option>
                <option value={25}>25 per page</option>
                <option value={50}>50 per page</option>
                <option value={100}>100 per page</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Services Table Card */}
      <div className="card">
        <div className="card__head">
          <div className="filters__row">
            <span className="card__title">Available Services</span>
            <span className="badge badge--live">{totalItems} Services</span>
          </div>
          {totalItems > 0 && (
            <span className="muted nowrap">
              Showing <b>{startItem}</b> - <b>{endItem}</b> of <b>{totalItems}</b> services
            </span>
          )}
        </div>

        <div className="table-wrap">
          <table className="dtable">
            <thead>
              <tr>
                <th className="c">ID</th>
                <th>Service</th>
                <th>Platform / Category</th>
                <th className="r">Rate / 1K</th>
                <th className="c">Min / Max</th>
                <th className="c">Details</th>
                <th className="c">Action</th>
              </tr>
            </thead>
            <tbody>
              {paginatedServices.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="empty">
                      <span className="empty__mark">
                        <AlertCircle className="ico ico--lg" aria-hidden="true" />
                      </span>
                      <strong>No services found</strong>
                      <p>
                        {search
                          ? `No results matching "${search}". Try another keyword.`
                          : "No services match the selected filter criteria."}
                      </p>
                      {hasActiveFilters && (
                        <button type="button" className="chip" onClick={resetFilters}>
                          <span>Reset All Filters</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedServices.map((svc) => {
                  const platName = svc.category?.platform?.name || "Other";

                  return (
                    <tr key={svc.id}>
                      <td className="c">
                        <span className="svc-id">#{svc.service_id || svc.id}</span>
                      </td>

                      <td>
                        <span className="svc-name">{svc.service_name}</span>
                        {svc.category?.name && (
                          <span className="svc-cat">{svc.category.name}</span>
                        )}
                      </td>

                      <td>
                        <span className="badge">{platName}</span>
                      </td>

                      <td className="r">
                        <span className="svc-rate">
                          ${Number(svc.rate_sale).toFixed(4)}
                          <small>per 1,000</small>
                        </span>
                      </td>

                      <td className="c">
                        <span className="svc-range">
                          {svc.min.toLocaleString()}
                          <small>up to {svc.max.toLocaleString()}</small>
                        </span>
                      </td>

                      <td className="c">
                        <button
                          type="button"
                          className="chip"
                          onClick={() => setSelectedService(svc)}
                          title="View service details"
                        >
                          <Info className="ico ico--sm" aria-hidden="true" />
                          <span>Details</span>
                        </button>
                      </td>

                      <td className="c">
                        <Link
                          href={`/member/order?service=${svc.id}`}
                          className="row-link"
                        >
                          <ShoppingCart className="ico ico--sm" aria-hidden="true" />
                          <span>Order</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {totalItems > 0 && (
          <div className="card__foot">
            <span>
              Showing <b>{startItem}</b> - <b>{endItem}</b> of <b>{totalItems}</b> services
            </span>

            <nav className="pager" aria-label="Services pagination">
              <button
                type="button"
                className="pager__btn"
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                title="First Page"
                aria-label="First Page"
              >
                <ChevronsLeft className="ico" aria-hidden="true" />
              </button>

              <button
                type="button"
                className="pager__btn"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                title="Previous Page"
                aria-label="Previous Page"
              >
                <ChevronLeft className="ico" aria-hidden="true" />
              </button>

              {pageNumbers.map((pageNum, idx) => {
                if (pageNum === "...") {
                  return (
                    <span key={`ellipsis-${idx}`} className="pager__gap">
                      ...
                    </span>
                  );
                }

                const isActive = pageNum === currentPage;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    className="pager__btn mono"
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => setCurrentPage(Number(pageNum))}
                  >
                    {pageNum}
                  </button>
                );
              })}

              <button
                type="button"
                className="pager__btn"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                title="Next Page"
                aria-label="Next Page"
              >
                <ChevronRight className="ico" aria-hidden="true" />
              </button>

              <button
                type="button"
                className="pager__btn"
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages}
                title="Last Page"
                aria-label="Last Page"
              >
                <ChevronsRight className="ico" aria-hidden="true" />
              </button>
            </nav>
          </div>
        )}
      </div>

      {/* Service Detail Modal */}
      {selectedService && (
        <div
          className="modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-detail-title"
        >
          <button
            type="button"
            className="modal__scrim"
            aria-label="Close Modal"
            tabIndex={-1}
            onClick={() => setSelectedService(null)}
          />
          <div className="modal__panel">
            <div className="modal__head">
              <div className="flow flow--xs">
                <div className="filters__row">
                  <span className="svc-id">
                    ID: #{selectedService.service_id || selectedService.id}
                  </span>
                  <span className="badge">
                    {selectedService.category?.platform?.name || "Platform"}
                  </span>
                </div>
                <h3 className="card__title" id="service-detail-title">
                  {selectedService.service_name}
                </h3>
                {selectedService.category?.name && (
                  <p className="muted">
                    Category: {selectedService.category.name}
                  </p>
                )}
              </div>

              <button
                type="button"
                className="icon-btn"
                onClick={() => setSelectedService(null)}
                title="Close Modal"
                aria-label="Close Modal"
              >
                <X className="ico" aria-hidden="true" />
              </button>
            </div>

            <div className="modal__body">
              <dl className="specs">
                <div>
                  <dt>Rate / 1K</dt>
                  <dd>${Number(selectedService.rate_sale).toFixed(4)}</dd>
                </div>
                <div>
                  <dt>Min Order</dt>
                  <dd>{selectedService.min.toLocaleString()}</dd>
                </div>
                <div>
                  <dt>Max Order</dt>
                  <dd>{selectedService.max.toLocaleString()}</dd>
                </div>
              </dl>

              <div className="flow flow--sm">
                <span className="kicker kicker--icon">
                  <Info className="ico ico--sm" aria-hidden="true" />
                  Service Description &amp; Terms
                </span>
                <div className="panel">
                  {selectedService.desc ? (
                    <p className="doc__note">{selectedService.desc}</p>
                  ) : (
                    <p>
                      No specific description provided. Orders are processed
                      automatically according to SMM server standards.
                    </p>
                  )}
                </div>
              </div>

              <div className="panel panel--accent">
                <span className="panel__title">
                  <ShieldCheck className="ico ico--sm" aria-hidden="true" />
                  24/7 automated server. Ensure the destination account/post is
                  public while the order is in progress.
                </span>
              </div>
            </div>

            <div className="modal__foot">
              <button
                type="button"
                className="chip"
                onClick={() => setSelectedService(null)}
              >
                <span>Close</span>
              </button>
              <Link
                href={`/member/order?service=${selectedService.id}`}
                className="row-link"
              >
                <ShoppingCart className="ico ico--sm" aria-hidden="true" />
                <span>Order Now</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
