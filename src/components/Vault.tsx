"use client";

import React, { useState } from "react";
import { Table, LayoutGrid, Search, Upload, RefreshCw, Trash2, Eye, Play, Film, CheckCircle2, AlertCircle } from "lucide-react";

export interface AssetClip {
  id: string;
  name: string;
  url: string;
  category: string;
  tags: string[];
  status: "Available" | "Used";
  usageCount: number;
  duration: string;
  resolution: string;
  dateAdded: string;
}

interface VaultProps {
  assets: AssetClip[];
  onRecycle: (id: string) => void;
  onDelete: (id: string) => void;
  onBulkUpload: (rawUrls: string, category: string, rawTags: string) => void;
}

export default function Vault({ assets, onRecycle, onDelete, onBulkUpload }: VaultProps) {
  const [viewType, setViewType] = useState<"grid" | "table">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | "Available" | "Used">("All");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [showUploadForm, setShowUploadForm] = useState(false);
  
  // Hover preview active ID state
  const [hoveredAssetId, setHoveredAssetId] = useState<string | null>(null);

  // Bulk upload form states
  const [bulkUrls, setBulkUrls] = useState("");
  const [uploadCategory, setUploadCategory] = useState("Finance");
  const [uploadTags, setUploadTags] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState(false);

  // Categories list extracted from assets
  const categories = ["All", ...Array.from(new Set(assets.map(a => a.category)))];

  // Filters logic
  const filteredAssets = assets.filter((asset) => {
    const matchesSearch = asset.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          asset.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === "All" || asset.status === statusFilter;
    const matchesCategory = categoryFilter === "All" || asset.category === categoryFilter;
    return matchesSearch && matchesStatus && matchesCategory;
  });

  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkUrls.trim()) return;
    onBulkUpload(bulkUrls, uploadCategory, uploadTags);
    setBulkUrls("");
    setUploadTags("");
    setUploadSuccess(true);
    setTimeout(() => {
      setUploadSuccess(false);
      setShowUploadForm(false);
    }, 2000);
  };

  const handleRecycleAll = () => {
    // Recycles all used clips
    assets.forEach(asset => {
      if (asset.status === "Used") {
        onRecycle(asset.id);
      }
    });
  };

  return (
    <div className="glass-panel rounded-2xl border border-space-700 p-6 flex flex-col h-full shadow-xl">
      {/* Upper Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Film className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white tracking-wide">THE VAULT</h2>
            <p className="text-xs text-gray-400">Manage B-Roll footage database library</p>
          </div>
        </div>

        {/* Action button cluster */}
        <div className="flex items-center space-x-3.5 self-end sm:self-auto">
          {/* Recycle all used clips */}
          <button
            onClick={handleRecycleAll}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-space-800 border border-space-700 hover:border-space-600 text-xs font-semibold text-gray-300 hover:text-white transition-all cursor-pointer"
            title="Reset status of all used clips to 'Available'"
          >
            <RefreshCw className="w-3.5 h-3.5 text-indigo-400" />
            <span>RECYCLE USED</span>
          </button>

          {/* Bulk Upload toggle */}
          <button
            onClick={() => setShowUploadForm(!showUploadForm)}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-extrabold text-white transition-all shadow-md shadow-indigo-500/10 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-indigo-200" />
            <span>BULK UPLOAD</span>
          </button>
        </div>
      </div>

      {/* Bulk Upload Drawer / Modal Inline */}
      {showUploadForm && (
        <div className="mb-6 p-4 rounded-xl border border-indigo-500/30 bg-indigo-950/20 backdrop-blur-sm animate-float-slow">
          <h3 className="text-xs font-bold text-white mb-1 uppercase tracking-wider">BULK UPLOAD DIRECT MP4 URLs</h3>
          <p className="text-[10px] text-gray-400 mb-3 font-mono">Input direct video links, select categories, and tag assets to insert them instantly into the engine database.</p>
          
          {uploadSuccess ? (
            <div className="flex items-center space-x-2 text-emerald-400 font-mono text-xs py-3">
              <CheckCircle2 className="w-4 h-4" />
              <span>Database catalog updated successfully! Injecting clips...</span>
            </div>
          ) : (
            <form onSubmit={handleBulkSubmit} className="space-y-3">
              <div>
                <label className="text-[9px] font-mono text-gray-500 uppercase block mb-1">Direct Video MP4 Links (One URL per line)</label>
                <textarea
                  value={bulkUrls}
                  onChange={(e) => setBulkUrls(e.target.value)}
                  placeholder="https://assets.mixkit.co/videos/preview/mixkit-coin-spinning-loop.mp4&#10;https://assets.mixkit.co/videos/preview/mixkit-stocks-chart-loop.mp4"
                  rows={3}
                  className="w-full bg-space-950 border border-space-700 rounded-lg p-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500/50 font-mono"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[9px] font-mono text-gray-500 uppercase block mb-1">Category Category</label>
                  <select
                    value={uploadCategory}
                    onChange={(e) => setUploadCategory(e.target.value)}
                    className="w-full bg-space-950 border border-space-700 rounded-lg p-2 text-xs text-gray-300 focus:outline-none"
                  >
                    <option value="Finance">Finance</option>
                    <option value="Crypto">Crypto</option>
                    <option value="Business">Business</option>
                    <option value="Tech">Tech</option>
                    <option value="Abstract">Abstract</option>
                  </select>
                </div>
                <div>
                  <label className="text-[9px] font-mono text-gray-500 uppercase block mb-1">Search Keywords / Tags (Comma separated)</label>
                  <input
                    type="text"
                    value={uploadTags}
                    onChange={(e) => setUploadTags(e.target.value)}
                    placeholder="trading, charts, coin, money"
                    className="w-full bg-space-950 border border-space-700 rounded-lg p-2 text-xs text-white placeholder-gray-600 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-2 pt-2 border-t border-space-700/40">
                <button
                  type="button"
                  onClick={() => setShowUploadForm(false)}
                  className="px-3 py-1.5 rounded bg-space-800 border border-space-700 hover:border-space-600 text-xs font-semibold text-gray-400 hover:text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white transition-colors cursor-pointer"
                >
                  Add to Vault
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Control filters bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center mb-6 pb-5 border-b border-space-700/60">
        {/* Search */}
        <div className="lg:col-span-4 relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search keywords, titles, tags..."
            className="w-full bg-space-900 border border-space-700 rounded-xl py-2 pl-9 pr-3.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500/50 transition-colors"
          />
          <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-gray-500" />
        </div>

        {/* Status filters */}
        <div className="lg:col-span-4 flex items-center space-x-1.5 bg-space-900/60 p-1 rounded-xl border border-space-700 max-w-fit">
          <span className="text-[10px] font-mono text-gray-500 uppercase px-2">Status:</span>
          {(["All", "Available", "Used"] as const).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                statusFilter === status
                  ? "bg-space-800 text-white shadow-sm"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        {/* Category dropdown & View Toggles */}
        <div className="lg:col-span-4 flex items-center justify-between lg:justify-end gap-3 w-full">
          {/* Category Dropdown */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-space-900 border border-space-700 rounded-xl px-3 py-2 text-xs text-gray-300 focus:outline-none focus:border-indigo-500/50"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === "All" ? "All Categories" : c}
              </option>
            ))}
          </select>

          {/* View Mode Toggle */}
          <div className="flex items-center space-x-1 bg-space-900/60 p-1 rounded-xl border border-space-700">
            <button
              onClick={() => setViewType("grid")}
              className={`p-1.5 rounded-lg transition-all ${
                viewType === "grid" ? "bg-space-800 text-indigo-400" : "text-gray-500 hover:text-gray-300"
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewType("table")}
              className={`p-1.5 rounded-lg transition-all ${
                viewType === "table" ? "bg-space-800 text-indigo-400" : "text-gray-500 hover:text-gray-300"
              }`}
              title="Table View"
            >
              <Table className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Database catalog output */}
      <div className="flex-grow overflow-y-auto max-h-[360px]">
        {filteredAssets.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-center text-gray-500 font-mono">
            <AlertCircle className="w-8 h-8 text-space-600 mb-2" />
            <p className="text-xs font-bold uppercase tracking-wider">No catalog items match filters</p>
            <p className="text-[10px] text-gray-600 mt-1">Try refining search query or category selectors.</p>
          </div>
        ) : viewType === "grid" ? (
          /* GRID VIEW WITH MOUSEPLAY HOVER PREVIEWS */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAssets.map((asset) => (
              <div
                key={asset.id}
                onMouseEnter={() => setHoveredAssetId(asset.id)}
                onMouseLeave={() => setHoveredAssetId(null)}
                className="group relative rounded-xl border border-space-700/80 bg-space-900/40 hover:bg-space-900/85 hover:border-indigo-500/25 overflow-hidden transition-all shadow-md flex flex-col justify-between"
              >
                {/* Visual Video Slot */}
                <div className="relative aspect-video bg-space-950 flex items-center justify-center overflow-hidden border-b border-space-700/60">
                  {hoveredAssetId === asset.id ? (
                    /* Hover autoplay silent direct loop preview */
                    <video
                      src={asset.url}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="absolute inset-0 w-full h-full object-cover z-10"
                    />
                  ) : (
                    /* Default static background state */
                    <div className="absolute inset-0 bg-radial-grid opacity-30 flex items-center justify-center">
                      <Film className="w-8 h-8 text-space-700" />
                    </div>
                  )}

                  {/* Top status indicator tag */}
                  <span
                    className={`absolute top-2.5 left-2.5 z-20 text-[9px] font-mono font-bold tracking-widest px-2 py-0.5 rounded uppercase border ${
                      asset.status === "Available"
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                        : "bg-indigo-500/10 border-indigo-500/30 text-indigo-400"
                    }`}
                  >
                    {asset.status}
                  </span>

                  {/* Lower Duration badge */}
                  <span className="absolute bottom-2.5 right-2.5 z-20 text-[9px] font-mono px-1.5 py-0.5 rounded bg-space-950/80 border border-space-700 text-gray-400">
                    {asset.duration}
                  </span>

                  {/* Hover visual label overlay */}
                  <div className="absolute inset-0 bg-space-950/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all z-20">
                    <Play className="w-8 h-8 text-white filter drop-shadow opacity-90 transition-transform group-hover:scale-110 pointer-events-none" />
                  </div>
                </div>

                {/* Text and details details */}
                <div className="p-3.5 flex flex-col justify-between flex-grow">
                  <div>
                    <div className="flex items-start justify-between">
                      <h4 className="text-xs font-bold text-white group-hover:text-indigo-300 transition-colors line-clamp-1">
                        {asset.name}
                      </h4>
                    </div>
                    
                    {/* Tags list */}
                    <div className="flex flex-wrap gap-1 mt-2">
                      {asset.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="text-[8px] font-mono bg-space-800 text-gray-400 px-1.5 py-0.5 rounded-md border border-space-700"
                        >
                          #{tag}
                        </span>
                      ))}
                      {asset.tags.length > 3 && (
                        <span className="text-[8px] font-mono bg-space-800 text-gray-500 px-1 py-0.5 rounded">
                          +{asset.tags.length - 3}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Foot stats and actions */}
                  <div className="flex items-center justify-between border-t border-space-800/80 pt-3 mt-3 text-[10px] font-mono text-gray-500">
                    <div>
                      <span>USED: </span>
                      <span className="text-gray-300 font-bold">{asset.usageCount}x</span>
                    </div>

                    <div className="flex items-center space-x-2.5">
                      {asset.status === "Used" && (
                        <button
                          onClick={() => onRecycle(asset.id)}
                          className="p-1 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 hover:text-white hover:bg-indigo-600 transition-colors cursor-pointer"
                          title="Recycle clip to 'Available'"
                        >
                          <RefreshCw className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        onClick={() => onDelete(asset.id)}
                        className="p-1 rounded bg-space-800 border border-space-700 text-gray-500 hover:text-rose-400 hover:border-rose-500/30 transition-colors cursor-pointer"
                        title="Delete asset"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* TABLE VIEW FOR COMPACT EDITORS */
          <div className="border border-space-700 rounded-xl overflow-hidden bg-space-950/30">
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead>
                <tr className="bg-space-900 border-b border-space-700 text-gray-400 text-[10px] tracking-wider font-bold">
                  <th className="p-3.5">FOOTAGE NAME</th>
                  <th className="p-3.5">CATEGORY</th>
                  <th className="p-3.5">STATUS</th>
                  <th className="p-3.5">RESO / TIME</th>
                  <th className="p-3.5 text-center">USAGE COUNT</th>
                  <th className="p-3.5 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-space-800/80">
                {filteredAssets.map((asset) => (
                  <tr
                    key={asset.id}
                    className="hover:bg-space-900/30 text-gray-300 transition-colors group"
                  >
                    <td className="p-3.5 font-bold text-white max-w-[200px] truncate">
                      <div className="flex items-center space-x-2">
                        <Film className="w-3.5 h-3.5 text-gray-500 group-hover:text-indigo-400" />
                        <span>{asset.name}</span>
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded bg-space-800 border border-space-700 text-[10px] text-gray-400 uppercase">
                        {asset.category}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`inline-block w-2 h-2 rounded-full mr-2 ${
                          asset.status === "Available" ? "bg-emerald-400" : "bg-indigo-400"
                        }`}
                      />
                      <span
                        className={asset.status === "Available" ? "text-emerald-400 font-semibold" : "text-indigo-400"}
                      >
                        {asset.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-gray-400">
                      <span>{asset.resolution}</span>
                      <span className="text-gray-600 mx-1.5">/</span>
                      <span>{asset.duration}</span>
                    </td>
                    <td className="p-3.5 text-center font-bold text-white">{asset.usageCount}x</td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        {asset.status === "Used" && (
                          <button
                            onClick={() => onRecycle(asset.id)}
                            className="p-1.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 hover:text-white hover:bg-indigo-600 transition-all cursor-pointer"
                            title="Recycle clip to 'Available'"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => onDelete(asset.id)}
                          className="p-1.5 rounded bg-space-800 border border-space-700 text-gray-500 hover:text-rose-400 hover:border-rose-500/30 transition-all cursor-pointer"
                          title="Delete clip"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
