import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAdminLayout } from "./AdminLayoutContext";
import { hasAdminPermission, getAdminUser, getAdminRoleLabel } from "@/features/admin/lib/adminAuth";
import {
  LayoutDashboard,
  Users,
  ChevronDown,
  ChevronRight,
  LibraryBig,
  Album,
  Music,
  Tag,
  FileText,
  Sliders,
  UploadCloud,
  Megaphone,
  Crown,
  ShieldCheck,
} from "lucide-react";

const Row = ({ icon: Icon, label, active, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`group relative w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150 ${
      active
        ? "bg-sky-50 text-sky-800 border border-sky-200 shadow-sm font-medium"
        : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
    }`}
  >
    {active && <span className="absolute -left-1 top-1/2 -translate-y-1/2 h-7 w-[3px] rounded-full bg-sky-500" />}
    <Icon className={`w-4 h-4 ${active ? "text-sky-600" : "text-slate-400 group-hover:text-sky-500"}`} />
    <span className="truncate">{label}</span>
  </button>
);

const SectionLabel = ({ children }) => (
  <div className="px-4 pt-4 pb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
    {children}
  </div>
);

const Collapsible = ({ icon: Icon, label, open, onToggle, active, children }) => (
  <div className="px-2">
    <button
      type="button"
      onClick={onToggle}
      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs sm:text-sm transition-all ${
        active || open
          ? "bg-slate-100 text-slate-900 border border-slate-200"
          : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
      }`}
    >
      <span className="flex items-center gap-3">
        <Icon className={`w-4 h-4 ${active || open ? "text-sky-500" : "text-slate-400"}`} />
        <span className="truncate">{label}</span>
      </span>
      {open ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
    </button>
    {open && <div className="mt-1 ml-3 pl-3 border-l border-slate-200 space-y-1">{children}</div>}
  </div>
);

const AdminSidebar = () => {
  const nav = useNavigate();
  const { pathname } = useLocation();
  const { isSidebarOpen, isMobileSidebarOpen, setIsMobileSidebarOpen } = useAdminLayout();
  const admin = getAdminUser();

  const can = (p) => hasAdminPermission(p);

  const [songOpen, setSongOpen] = useState(pathname.includes("/songs") || pathname.includes("/YTsongs"));
  const [catalogOpen, setCatalogOpen] = useState(
    pathname.includes("/albums") || pathname.includes("/genres") || pathname.includes("/category") || pathname.includes("/playlists")
  );

  const go = (path) => {
    nav(path);
    setIsMobileSidebarOpen(false);
  };

  const SidebarInner = () => (
    <div className="h-full flex flex-col bg-slate-50 text-slate-900">
      <div className="px-4 py-4 border-b border-slate-200 bg-white">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center shadow-sm">
            <LayoutDashboard className="w-4 h-4 text-sky-600" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold tracking-tight truncate">Music4U Admin</div>
            <div className="text-[11px] font-medium text-sky-700 truncate">{getAdminRoleLabel(admin?.role)}</div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pb-4">
        <SectionLabel>Core</SectionLabel>
        <div className="px-2 space-y-1">
          <Row icon={LayoutDashboard} label="Dashboard" active={pathname === "/admin" || pathname === "/admin/"} onClick={() => go("/admin")} />

          {can("manage_algorithms") && (
            <Row icon={Sliders} label="Algorithm Studio & AI" active={pathname.startsWith("/admin/algorithm")} onClick={() => go("/admin/algorithm")} />
          )}

          {can("manage_ads") && (
            <Row icon={Megaphone} label="Ads Manager (Free Tier)" active={pathname.startsWith("/admin/ads")} onClick={() => go("/admin/ads")} />
          )}

          {can("manage_plans") && (
            <Row icon={Crown} label="Plans & Revenue" active={pathname.startsWith("/admin/plans")} onClick={() => go("/admin/plans")} />
          )}

          {can("manage_team") && (
            <Row icon={ShieldCheck} label="Team & RBAC Roles" active={pathname.startsWith("/admin/team")} onClick={() => go("/admin/team")} />
          )}
        </div>

        {can("manage_content") && (
          <>
            <SectionLabel>Content & Catalog</SectionLabel>
            <div className="space-y-1.5">
              <Collapsible icon={Music} label="Media Library" open={songOpen} onToggle={() => setSongOpen((v) => !v)} active={pathname.includes("/songs") || pathname.includes("/YTsongs")}>
                <Row icon={Music} label="Audio Songs" active={pathname.startsWith("/admin/masters/songs")} onClick={() => go("/admin/masters/songs")} />
                <Row icon={Music} label="YouTube Videos" active={pathname.startsWith("/admin/masters/YTsongs")} onClick={() => go("/admin/masters/YTsongs")} />
                <Row icon={UploadCloud} label="Bulk Import & Health" active={pathname.startsWith("/admin/tools")} onClick={() => go("/admin/tools/bulk-import")} />
              </Collapsible>

              <Collapsible icon={Album} label="Organize Catalog" open={catalogOpen} onToggle={() => setCatalogOpen((v) => !v)} active={pathname.includes("/albums") || pathname.includes("/genres")}>
                <Row icon={Album} label="Albums" active={pathname.startsWith("/admin/masters/albums")} onClick={() => go("/admin/masters/albums")} />
                <Row icon={LibraryBig} label="Genres" active={pathname.startsWith("/admin/masters/genres")} onClick={() => go("/admin/masters/genres")} />
                <Row icon={Tag} label="Categories" active={pathname.startsWith("/admin/masters/category")} onClick={() => go("/admin/masters/category")} />
                <Row icon={Users} label="Playlists" active={pathname.startsWith("/admin/masters/playlists")} onClick={() => go("/admin/masters/playlists")} />
              </Collapsible>
            </div>
          </>
        )}

        {(can("manage_sections") || can("manage_blogs") || can("manage_users")) && (
          <>
            <SectionLabel>Curation & Community</SectionLabel>
            <div className="px-2 space-y-1">
              {can("manage_sections") && (
                <Row icon={FileText} label="Home Sections & Rules" active={pathname.startsWith("/admin/masters/sections")} onClick={() => go("/admin/masters/sections")} />
              )}
              {can("manage_blogs") && (
                <Row icon={FileText} label="Blogs" active={pathname.startsWith("/admin/masters/blogs")} onClick={() => go("/admin/masters/blogs")} />
              )}
              {can("manage_users") && (
                <Row icon={Users} label="Listeners Directory" active={pathname.startsWith("/admin/users")} onClick={() => go("/admin/users")} />
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className={`hidden lg:block h-full border-r border-slate-200 transition-[width] duration-300 overflow-hidden bg-slate-50 ${isSidebarOpen ? "w-64" : "w-0"}`}>
        {isSidebarOpen && <SidebarInner />}
      </aside>
      <div className={`lg:hidden ${isMobileSidebarOpen ? "fixed inset-0 z-50" : "hidden"}`}>
        <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px]" onClick={() => setIsMobileSidebarOpen(false)} />
        <aside className="absolute left-0 top-0 h-full w-72 max-w-[80vw] bg-white border-r border-slate-200 shadow-2xl">
          <SidebarInner />
        </aside>
      </div>
    </>
  );
};

export default AdminSidebar;
