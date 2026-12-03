import React, { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { ChevronLeft, ChevronRight, GraduationCap } from "lucide-react";
import { getDeveloperNavSections } from "./Navitems";

function Sidebar({ collapsed, onToggleCollapse }) {
  const developerRoute = import.meta.env.VITE_DEVELOPER_ROUTE || "";
  const sections = getDeveloperNavSections(developerRoute);

  return (
    <aside className={`cr-sidebar hidden lg:flex flex-col${collapsed ? " collapsed" : ""}`}>
      <div className="flex flex-col h-full">
        {/* Brand + Collapse Control */}
        <div
          className="h-[68px] flex items-center border-b border-[#eef0f6] flex-shrink-0"
          style={{ padding: collapsed ? "0 14px" : "0 16px 0 20px", justifyContent: collapsed ? "center" : "space-between" }}
        >
          {!collapsed && (
            <Link
              to={`${developerRoute}/developer/dashboard`}
              className="flex items-center gap-2.5 no-underline min-w-0"
            >
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-white shadow-sm"
                style={{ background: "linear-gradient(135deg, #FF8E3C 0%, #EF4444 100%)" }}
              >
                <GraduationCap size={18} strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <div className="font-extrabold text-[16px] tracking-tight text-[#111827] leading-tight truncate">
                  AlumniConnect
                </div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                  Super Admin
                </div>
              </div>
            </Link>
          )}

          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="w-7 h-7 rounded-lg border border-[#eceef4] bg-white hover:bg-[#f6f7fb] text-gray-400 hover:text-gray-700 flex items-center justify-center transition-colors cursor-pointer flex-shrink-0"
          >
            {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          {sections.map((group) => (
            <div key={group.section}>
              {!collapsed ? (
                <div className="cr-nav-section">{group.section}</div>
              ) : (
                <div className="h-px bg-[#f1f3f8] my-2 mx-2" />
              )}

              <div>
                {group.items.map(({ id, label, icon: Icon, href, exact }) => (
                  <NavLink
                    key={id}
                    to={href}
                    end={exact}
                    title={collapsed ? label : undefined}
                    className={({ isActive }) => `cr-nav-item${isActive ? " active" : ""}`}
                    style={collapsed ? { justifyContent: "center", padding: "10px" } : undefined}
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          size={16}
                          strokeWidth={isActive ? 2.2 : 1.85}
                          className={isActive ? "text-white flex-shrink-0" : "text-gray-400 flex-shrink-0"}
                        />
                        {!collapsed && (
                          <>
                            <span className="flex-1 truncate">{label}</span>
                            <ChevronRight
                              size={13}
                              className={isActive ? "text-white/90 flex-shrink-0" : "text-gray-300 flex-shrink-0"}
                            />
                          </>
                        )}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </div>
    </aside>
  );
}

export default Sidebar;
