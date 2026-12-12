"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "../actions/auth";
import Icon from "./Icon";
import ThemeToggle from "./ThemeToggle";

export type MenuItem = {
  href: string;
  label: string;
  extraMatchPrefixes?: string[];
};

export type RoleLayoutProps = {
  role: "admin" | "guru" | "siswa" | "kurikulum" | "kepala-sekolah";
  rolePrefix: "admin" | "guru" | "siswa" | "kurikulum" | "kepsek";
  roleBadge: string;
  headerLabel: string;
  headerTitle: string;
  user: {
    nama: string;
    roleLabel: string;
    fotoProfil?: string;
  };
  menuItems: MenuItem[];
  children: React.ReactNode;
};

export default function RoleLayout({
  role,
  rolePrefix,
  roleBadge,
  headerLabel,
  headerTitle,
  user,
  menuItems,
  children,
}: RoleLayoutProps) {
  const [openPathname, setOpenPathname] = useState<string | null>(null);
  const [profilePathname, setProfilePathname] = useState<string | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);
  const pathname = usePathname();
  const isOpen = openPathname === pathname;
  const isProfileOpen = profilePathname === pathname;

  const closeSidebar = () => setOpenPathname(null);
  const toggleSidebar = () =>
    setOpenPathname((prev) => (prev === pathname ? null : pathname));

  const closeProfile = () => setProfilePathname(null);
  const toggleProfile = () =>
    setProfilePathname((prev) => (prev === pathname ? null : pathname));

  // Handle ESC key and lock body scroll on mobile when sidebar is open
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenPathname(null);
      }
    };

    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.classList.add("sidebar-open-locked");
    } else {
      document.body.classList.remove("sidebar-open-locked");
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.classList.remove("sidebar-open-locked");
    };
  }, [isOpen]);

  // Close profile dropdown on outside click or Escape
  useEffect(() => {
    if (!isProfileOpen) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(e.target as Node)
      ) {
        setProfilePathname(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProfilePathname(null);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isProfileOpen]);

  const isLinkActive = (item: MenuItem) => {
    if (pathname === item.href) return true;
    if (item.href.endsWith("/dashboard")) return false;
    if (pathname.startsWith(item.href)) return true;
    if (item.extraMatchPrefixes) {
      return item.extraMatchPrefixes.some((prefix) =>
        pathname.startsWith(prefix)
      );
    }
    return false;
  };

  return (
    <div className={`${rolePrefix}-layout`}>
      {/* MOBILE BACKDROP OVERLAY */}
      <div
        className={`sidebar-backdrop ${isOpen ? "active" : ""}`}
        onClick={closeSidebar}
        aria-hidden="true"
      />

      {/* SIDEBAR */}
      <aside
        className={`${rolePrefix}-sidebar ${isOpen ? "open" : ""}`}
        aria-label={`${roleBadge} Sidebar Menu`}
      >
        <div className="sidebar-brand-wrapper">
          <div className={`${rolePrefix}-logo`}>
            Edu<span>Class</span>
          </div>

          <button
            type="button"
            className="sidebar-close-btn"
            onClick={closeSidebar}
            aria-label="Tutup menu navigasi"
            title="Tutup Menu"
          >
            <Icon name="close" />
          </button>
        </div>

        <div className={`${rolePrefix}-role`}>{roleBadge}</div>

        <nav className={`${rolePrefix}-sidebar-menu`}>
          {menuItems.map((item) => {
            const active = isLinkActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={active ? "active" : ""}
                onClick={closeSidebar}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className={`${rolePrefix}-sidebar-bottom`}>
          <form action={logoutAction}>
            <button type="submit" onClick={closeSidebar}>
              Logout
            </button>
          </form>
        </div>
      </aside>

      {/* CONTENT */}
      <div className={`${rolePrefix}-content`}>
        {/* HEADER */}
        <header className={`${rolePrefix}-header`}>
          <div className="role-header-left">
            {/* THREE-DOTS TOGGLE BUTTON (PAS DI HP) */}
            <button
              type="button"
              className="sidebar-toggle-btn"
              onClick={toggleSidebar}
              aria-label="Buka menu navigasi"
              aria-expanded={isOpen}
              title="Menu Navigasi (Titik Tiga)"
            >
              <Icon name="dots-vertical" />
            </button>

            <div className="role-header-titles">
              <p className={`${rolePrefix}-header-label`}>{headerLabel}</p>
              <h1>{headerTitle}</h1>
            </div>
          </div>

          <div className="role-header-right">
            <ThemeToggle compactOnMobile />

            <div className="role-profile-menu" ref={profileRef}>
              <button
                type="button"
                className={`${rolePrefix}-user role-profile-trigger ${isProfileOpen ? "is-open" : ""}`}
                onClick={toggleProfile}
                aria-haspopup="menu"
                aria-expanded={isProfileOpen}
                aria-label="Menu profil pengguna"
              >
                <div className={`${rolePrefix}-user-avatar`}>
                  {user.fotoProfil ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.fotoProfil}
                      alt={user.nama}
                      className="role-avatar-img"
                    />
                  ) : user.nama ? (
                    user.nama.charAt(0).toUpperCase()
                  ) : (
                    "U"
                  )}
                </div>

                <div className="role-user-text">
                  <strong>{user.nama}</strong>
                  <span>{user.roleLabel}</span>
                </div>

                <span className="role-profile-chevron" aria-hidden="true">
                  <Icon name="chevron-down" />
                </span>
              </button>

              {isProfileOpen && (
                <div className="role-profile-dropdown" role="menu">
                  <div className="role-profile-dropdown-head">
                    <div className={`${rolePrefix}-user-avatar`}>
                      {user.fotoProfil ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={user.fotoProfil}
                          alt={user.nama}
                          className="role-avatar-img"
                        />
                      ) : user.nama ? (
                        user.nama.charAt(0).toUpperCase()
                      ) : (
                        "U"
                      )}
                    </div>
                    <div className="role-profile-dropdown-meta">
                      <strong>{user.nama}</strong>
                      <span>{user.roleLabel}</span>
                    </div>
                  </div>

                  <div className="role-profile-dropdown-divider" />

                  <Link
                    href={`/${role}/profile`}
                    className="role-profile-dropdown-item"
                    role="menuitem"
                    onClick={closeProfile}
                  >
                    <Icon name="user" />
                    <span>Lihat Profile</span>
                  </Link>

                  <form action={logoutAction}>
                    <button
                      type="submit"
                      className="role-profile-dropdown-item is-danger"
                      role="menuitem"
                      onClick={closeProfile}
                    >
                      <Icon name="logout" />
                      <span>Logout</span>
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* MAIN CONTENT */}
        <main className={`${rolePrefix}-main`}>{children}</main>
      </div>
    </div>
  );
}
