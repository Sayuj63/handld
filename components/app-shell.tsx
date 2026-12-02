"use client";

import { useCallback, useEffect, useState } from "react";
import { Frame, Navigation, TopBar } from "@shopify/polaris";
import {
  HomeIcon,
  NotificationIcon,
  OrganizationIcon,
  PlusIcon,
  SettingsIcon,
} from "@shopify/polaris-icons";
import { usePathname, useRouter } from "next/navigation";

import { api } from "@/lib/api-client";
import { signOut } from "@/lib/auth-client";
import type { OrgLite } from "@/lib/types";

type ShellUser = { id: string; name: string; email: string; globalRole: string };

export function AppShell({
  user,
  orgs,
  children,
}: {
  user: ShellUser;
  orgs: OrgLite[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const staff = user.globalRole === "super_admin" || user.globalRole === "team_member";

  const [unread, setUnread] = useState(0);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  // Polaris v13 mobile nav is fully controlled: the TopBar burger flips this,
  // Frame hosts the drawer (MASTER-AUDIT P0-1 — nav was unreachable on phones).
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const loadUnread = useCallback(async () => {
    try {
      const res = await api<{ unread: number }>("/api/notifications");
      setUnread(res.unread);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    loadUnread();
    const t = setInterval(loadUnread, 60_000);
    return () => clearInterval(t);
  }, [loadUnread]);

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  const doSignOut = async () => {
    await signOut();
    router.push("/sign-in");
    router.refresh();
  };

  const navigationItems = [
    ...(staff
      ? [
          {
            label: "Queue",
            icon: HomeIcon,
            url: "/admin",
            selected: pathname?.startsWith("/admin") && !pathname?.startsWith("/admin/orgs"),
          },
          {
            label: "Organizations",
            icon: OrganizationIcon,
            url: "/admin/orgs",
            selected: pathname?.startsWith("/admin/orgs"),
          },
        ]
      : [
          {
            label: "Dashboard",
            icon: HomeIcon,
            url: "/dashboard",
            selected: pathname === "/dashboard" || pathname?.startsWith("/requests"),
          },
          {
            label: "New request",
            icon: PlusIcon,
            url: "/dashboard/new",
            selected: pathname?.startsWith("/dashboard/new"),
          },
        ]),
    { label: "Notifications", icon: NotificationIcon, url: "/notifications" },
    { label: "Settings", icon: SettingsIcon, url: "/settings" },
  ];

  const userMenuMarkup = (
    <TopBar.UserMenu
      name={user.name || "Account"}
      detail={user.email}
      initials={(user.name || "CD")
        .split(" ")
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()}
      open={userMenuOpen}
      onToggle={() => setUserMenuOpen((v) => !v)}
      actions={[
        {
          items: [
            ...(orgs.length > 0
              ? [
                  {
                    content: `Organizations: ${orgs.map((o) => o.orgName).slice(0, 3).join(", ")}${orgs.length > 3 ? "…" : ""}`,
                    onAction: () => {},
                  },
                ]
              : [{ content: "No organization yet", onAction: () => {} }]),
            ...(staff ? [{ content: "Open queue", onAction: () => router.push("/admin") }] : []),
            { content: "Sign out", onAction: doSignOut },
          ],
        },
      ]}
    />
  );

  const bellMarkup = (
    <TopBar.Menu
      activatorContent={
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
            width: 40,
            height: 40,
          }}
        >
          <NotificationIcon width={20} height={20} />
          {unread > 0 && (
            <span
              style={{
                position: "absolute",
                top: 4,
                right: 4,
                minWidth: 16,
                height: 16,
                borderRadius: 8,
                background: "#d82c0d",
                color: "#fff",
                fontSize: 11,
                lineHeight: "16px",
                textAlign: "center",
                padding: "0 4px",
                fontWeight: 600,
                boxSizing: "border-box",
              }}
            >
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </div>
      }
      actions={[
        {
          items: [{ content: "View all notifications", onAction: () => router.push("/notifications") }],
        },
      ]}
      open={bellOpen}
      onOpen={() => setBellOpen(true)}
      onClose={() => setBellOpen(false)}
    />
  );

  const topBar = (
    <TopBar
      // Presence of the mobile hamburger (small viewports only).
      showNavigationToggle
      onNavigationToggle={() => setMobileNavOpen((v) => !v)}
      userMenu={userMenuMarkup}
      secondaryMenu={bellMarkup}
    />
  );

  const logo = {
    topBarSource: "/brand/handld-logo.png",
    contextualSaveBarSource: "/brand/handld-logo.png",
    width: 34,
    url: staff ? "/admin" : "/dashboard",
    accessibilityLabel: "handld",
  };

  return (
    <Frame
      topBar={topBar}
      logo={logo}
      showMobileNavigation={mobileNavOpen}
      onNavigationDismiss={() => setMobileNavOpen(false)}
      navigation={
        <Navigation location="/">
          <Navigation.Section items={navigationItems} />
        </Navigation>
      }
    >
      {children}
    </Frame>
  );
}
