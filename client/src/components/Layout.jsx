
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { useApp } from "../context/AppContext";

import {
  DASHBOARD_ROUTES,
  ROLE_LABELS,
} from "../data/mockData";

import {
  Brand,
  ThemeToggle,
  Icon,
  Avatar,
  ConfirmDialog,
  Toast,
} from "./UI";

/* ========================================
   1. NAVIGATION CONFIGURATION
======================================== */

const publicNavigation = [
  {
    label: "Find Care",
    section: "caretakers",
  },
  {
    label: "How It Works",
    section: "how-it-works",
  },
  {
    label: "Become a Caretaker",
    section: "earn-with-us",
  },
  {
    label: "FAQs",
    section: "faq",
  },
];

export const DASHBOARD_NAV = {
  admin: [
    {
      id: "overview",
      label: "Overview",
      icon: "dashboard",
    },
    {
      id: "verification",
      label: "Verification",
      icon: "shield",
    },
    {
      id: "caretakers",
      label: "Caretakers",
      icon: "heart",
    },
    {
      id: "users",
      label: "Users",
      icon: "users",
    },
    {
      id: "bookings",
      label: "Bookings",
      icon: "calendar",
    },
    {
      id: "payments",
      label: "Payments",
      icon: "wallet",
    },
    {
      id: "reviews",
      label: "Reviews",
      icon: "star",
    },
    {
      id: "activity",
      label: "Activity Records",
      icon: "activity",
    },
    {
      id: "profile",
      label: "My Profile",
      icon: "user",
    },
  ],

  caretaker: [
    {
      id: "overview",
      label: "Overview",
      icon: "dashboard",
    },
    {
      id: "verification",
      label: "Verification",
      icon: "shield",
    },
    {
      id: "bookings",
      label: "Bookings",
      icon: "calendar",
    },
    {
      id: "availability",
      label: "Availability",
      icon: "clock",
    },
    {
      id: "earnings",
      label: "Earnings",
      icon: "wallet",
    },
    {
      id: "reviews",
      label: "Reviews",
      icon: "star",
    },
    {
      id: "profile",
      label: "My Profile",
      icon: "user",
    },
  ],

  booker: [
    {
      id: "overview",
      label: "Overview",
      icon: "dashboard",
    },
    {
      id: "find-care",
      label: "Find Care",
      icon: "search",
    },
    {
      id: "bookings",
      label: "My Bookings",
      icon: "calendar",
    },
    {
      id: "patients",
      label: "Patient Profiles",
      icon: "users",
    },
    {
      id: "payments",
      label: "Payments",
      icon: "wallet",
    },
    {
      id: "reviews",
      label: "Reviews",
      icon: "star",
    },
    {
      id: "profile",
      label: "My Profile",
      icon: "user",
    },
  ],
};

export function dashboardHref(
  role,
  section = "overview"
) {
  const route =
    DASHBOARD_ROUTES[role] || "/";

  return section === "overview"
    ? `#${route}`
    : `#${route}?section=${section}`;
}

/* ========================================
   2. DEMO NOTIFICATIONS
======================================== */

function getNotifications(user) {
  const common = {
    id: "welcome",
    title: "Welcome to CareBridge",
    description:
      "Your demo workspace is ready to explore.",
    icon: "heart",
    section: "overview",
  };

  if (user.role === "admin") {
    return [
      {
        id: "verification",
        title: "Review sample profiles",
        description:
          "Explore pending caretaker verification records.",
        icon: "shield",
        section: "verification",
      },
      common,
    ];
  }

  if (user.role === "caretaker") {
    return [
      {
        id: "verification",
        title: "Verification status",
        description:
          user.verificationStatus === "verified"
            ? "Your profile is marked verified."
            : "Your profile requires admin approval.",
        icon: "shield",
        section: "verification",
      },
      common,
    ];
  }

  return [
    {
      id: "find-care",
      title: "Explore the caretaker directory",
      description:
        "Compare sample caretaker profiles.",
      icon: "search",
      section: "find-care",
    },
    common,
  ];
}

/* ========================================
   3. DASHBOARD STYLES
======================================== */

function DashboardStyles() {
  return (
    <style>{`
      /* Dashboard shell */

      .cb-dashboard {
        display: grid;
        grid-template-columns: 252px minmax(0, 1fr);
        grid-template-rows: 76px 1fr;
        grid-template-areas:
          "sidebar header"
          "sidebar content";
        min-height: 100vh;
        background: var(--background);
      }

      .cb-dashboard.sidebar-collapsed {
        grid-template-columns: 82px minmax(0, 1fr);
      }

      .cb-sidebar {
        grid-area: sidebar;
        position: sticky;
        top: 0;
        display: flex;
        flex-direction: column;
        min-width: 0;
        height: 100vh;
        height: 100dvh;
        padding: 20px 15px;
        background: var(--surface);
        border-right: 1px solid var(--border);
        overflow-y: auto;
      }

      .cb-sidebar-brand {
        padding: 0 5px 22px;
      }

      .cb-sidebar .brand {
        font-size: 22px;
      }

      .cb-sidebar .brand-icon {
        flex-shrink: 0;
        width: 40px;
        height: 40px;
      }

      .cb-sidebar-role {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
        padding: 13px 10px;
        background: var(--surface-alt);
        border: 1px solid var(--border);
        border-radius: 12px;
      }

      .cb-sidebar-role-copy {
        min-width: 0;
      }

      .cb-sidebar-role-copy strong,
      .cb-sidebar-role-copy small {
        display: block;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .cb-sidebar-role-copy strong {
        font-size: 13px;
      }

      .cb-sidebar-role-copy small {
        color: var(--text-muted);
        font-size: 11px;
      }

      .cb-sidebar-caption {
        margin: 26px 10px 11px;
        color: var(--text-muted);
        font-size: 10px;
        font-weight: 750;
        letter-spacing: 0.12em;
      }

      .cb-sidebar-nav {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }

      .cb-nav-item {
        display: flex;
        align-items: center;
        gap: 12px;
        min-height: 45px;
        width: 100%;
        padding: 11px 13px;
        border: 0;
        border-radius: 10px;
        background: transparent;
        color: var(--text-secondary);
        font-size: 13px;
        font-weight: 550;
        text-align: left;
        white-space: nowrap;
        transition:
          background var(--transition),
          color var(--transition);
      }

      .cb-nav-item:hover {
        background: var(--surface-alt);
        color: var(--text);
      }

      .cb-nav-item.active {
        background: var(--primary-soft);
        color: var(--primary-text);
        font-weight: 700;
      }

      .cb-sidebar-bottom {
        display: flex;
        flex-direction: column;
        gap: 7px;
        margin-top: auto;
        padding-top: 25px;
      }

      .cb-sidebar-bottom .logout {
        color: var(--danger);
      }

      .cb-sidebar-note {
        padding: 12px 8px 0;
        color: var(--text-muted);
        text-align: center;
        font-size: 10px;
      }

      .sidebar-collapsed .cb-sidebar {
        padding-inline: 12px;
      }

      .sidebar-collapsed .cb-sidebar-brand {
        padding-inline: 8px;
      }

      .sidebar-collapsed .cb-sidebar .brand > span:last-child,
      .sidebar-collapsed .cb-sidebar-role-copy,
      .sidebar-collapsed .cb-sidebar-caption,
      .sidebar-collapsed .cb-nav-label,
      .sidebar-collapsed .cb-sidebar-note {
        display: none;
      }

      .sidebar-collapsed .cb-sidebar-role {
        justify-content: center;
        padding: 9px 0;
        margin-bottom: 18px;
      }

      .sidebar-collapsed .cb-nav-item {
        justify-content: center;
        padding: 12px;
      }

      /* Header */

      .cb-dashboard-header {
        grid-area: header;
        position: sticky;
        top: 0;
        z-index: 50;
        display: flex;
        align-items: center;
        justify-content: space-between;
        min-width: 0;
        gap: 16px;
        padding: 12px 28px;
        background: var(--surface);
        border-bottom: 1px solid var(--border);
      }

      .cb-header-left,
      .cb-header-right {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
      }

      .cb-breadcrumb {
        display: flex;
        align-items: center;
        gap: 8px;
        color: var(--text-muted);
        font-size: 12px;
        min-width: 0;
      }

      .cb-breadcrumb strong {
        color: var(--text);
        font-weight: 650;
      }

      .cb-dashboard-content {
        grid-area: content;
        min-width: 0;
        padding: 28px;
      }

      .cb-workspace {
        width: 100%;
        max-width: 1440px;
        margin-inline: auto;
      }

      .cb-dashboard-content .page-header {
        margin: 0 0 25px;
      }

      .cb-dashboard-content .page-header h1 {
        font-size: clamp(26px, 3vw, 36px);
      }

      .cb-page-heading-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 14px;
      }

      .cb-header-actions {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
      }

      .cb-dashboard-content .card {
        padding: 22px;
      }

      /* Avatar and profile dropdown */

      .cb-avatar {
        display: inline-grid;
        place-items: center;
        flex-shrink: 0;
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: var(--primary-soft);
        color: var(--primary-text);
        font-size: 13px;
        font-weight: 750;
      }

      .cb-avatar-small {
        width: 34px;
        height: 34px;
        font-size: 11px;
      }

      .cb-avatar-large {
        width: 72px;
        height: 72px;
        font-size: 25px;
      }

      .cb-header-popover {
        position: relative;
      }

      .cb-profile-trigger {
        display: flex;
        align-items: center;
        gap: 9px;
        max-width: 230px;
        min-height: 44px;
        padding: 4px 8px;
        border: 1px solid transparent;
        border-radius: 12px;
        background: transparent;
        color: var(--text);
        text-align: left;
      }

      .cb-profile-trigger:hover,
      .cb-profile-trigger[aria-expanded="true"] {
        background: var(--surface-alt);
        border-color: var(--border);
      }

      .cb-profile-trigger-copy {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }

      .cb-profile-trigger-copy strong {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 12px;
      }

      .cb-profile-trigger-copy small {
        color: var(--text-muted);
        font-size: 10px;
      }

      .cb-popover {
        position: absolute;
        top: calc(100% + 12px);
        right: 0;
        z-index: 100;
        width: 290px;
        padding: 12px;
        background: var(--surface);
        color: var(--text);
        border: 1px solid var(--border);
        border-radius: 16px;
        box-shadow: var(--shadow-lg);
        animation: fade-in 160ms ease both;
      }

      .cb-popover-profile {
        padding: 10px 8px 14px;
        margin-bottom: 7px;
        border-bottom: 1px solid var(--border);
      }

      .cb-popover-profile strong {
        display: block;
        font-size: 14px;
      }

      .cb-popover-profile p {
        color: var(--text-muted);
        font-size: 11px;
        overflow-wrap: anywhere;
      }

      /* Notifications */

      .cb-notification-button {
        position: relative;
      }

      .cb-unread-count {
        position: absolute;
        top: -5px;
        right: -5px;
        display: grid;
        place-items: center;
        min-width: 18px;
        height: 18px;
        padding: 1px 4px;
        border: 2px solid var(--surface);
        border-radius: 12px;
        background: var(--primary);
        color: var(--on-primary);
        font-size: 9px;
        font-weight: 750;
      }

      .cb-notification-panel {
        width: 350px;
      }

      .cb-notification-heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 5px 7px 12px;
        border-bottom: 1px solid var(--border);
      }

      .cb-notification-heading h3 {
        font-size: 15px;
      }

      .cb-notification-list {
        max-height: 340px;
        overflow-y: auto;
      }

      .cb-notification-item {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 13px 8px;
        border-bottom: 1px solid var(--border);
      }

      .cb-notification-item:last-child {
        border-bottom: 0;
      }

      .cb-notification-item:hover {
        background: var(--surface-alt);
        border-radius: 9px;
      }

      .cb-notification-copy {
        flex: 1;
        min-width: 0;
      }

      .cb-notification-copy strong {
        display: block;
        font-size: 12px;
      }

      .cb-notification-copy p {
        margin-top: 3px;
        color: var(--text-secondary);
        font-size: 11px;
        line-height: 1.6;
      }

      .cb-notification-footer {
        padding: 9px 6px 0;
        color: var(--text-muted);
        font-size: 10px;
        text-align: center;
      }

      /* Dashboard grids */

      .cb-workspace-stack {
        display: flex;
        flex-direction: column;
        gap: 20px;
      }

      .cb-stat-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 16px;
      }

      .cb-two-column {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        align-items: start;
        gap: 20px;
      }

      .cb-stat-card {
        display: flex;
        flex-direction: column;
        gap: 11px;
        min-height: 145px;
      }

      .cb-stat-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .cb-stat-label {
        color: var(--text-secondary);
        font-size: 12px;
        font-weight: 600;
      }

      .cb-stat-icon,
      .cb-activity-icon {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 40px;
        height: 40px;
        background: var(--primary-soft);
        color: var(--primary-text);
        border-radius: 12px;
      }

      .cb-stat-icon.tone-success {
        background: var(--success-soft);
        color: var(--success);
      }

      .cb-stat-icon.tone-warning {
        background: var(--warning-soft);
        color: var(--warning);
      }

      .cb-stat-icon.tone-info {
        background: var(--info-soft);
        color: var(--info);
      }

      .cb-stat-icon.tone-danger {
        background: var(--danger-soft);
        color: var(--danger);
      }

      .cb-stat-value {
        color: var(--text);
        font-size: clamp(23px, 2.6vw, 31px);
        font-weight: 750;
        line-height: 1.2;
        letter-spacing: -0.04em;
        overflow-wrap: anywhere;
      }

      .cb-stat-description {
        color: var(--text-muted);
        font-size: 11px;
      }

      /* Welcome panel */

      .cb-welcome-panel {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 20px;
        padding: 27px;
        background: linear-gradient(
          125deg,
          var(--visual-start),
          var(--visual-end)
        );
        border: 1px solid var(--border);
        border-radius: 20px;
      }

      .cb-welcome-panel h2 {
        margin-bottom: 9px;
        font-size: clamp(23px, 3vw, 31px);
      }

      .cb-welcome-panel p {
        max-width: 610px;
        color: var(--text-secondary);
        font-size: 13px;
      }

      /* Data tables */

      .cb-table-card {
        overflow: hidden;
      }

      .cb-table-heading h3 {
        margin-bottom: 5px;
      }

      .cb-table-heading p {
        font-size: 12px;
      }

      .cb-table-toolbar {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
        margin: 18px 0;
      }

      .cb-table-search {
        position: relative;
        flex: 1;
        min-width: min(200px, 100%);
        max-width: 380px;
      }

      .cb-table-search svg {
        position: absolute;
        top: 50%;
        left: 12px;
        transform: translateY(-50%);
        color: var(--text-muted);
        pointer-events: none;
      }

      .cb-table-search input,
      .cb-table-select {
        min-height: 42px;
        padding: 10px 12px;
        background: var(--surface);
        color: var(--text);
        border: 1px solid var(--border);
        border-radius: 10px;
        font-size: 12px;
      }

      .cb-table-search input {
        width: 100%;
        padding-left: 38px;
      }

      .cb-table-scroll {
        width: 100%;
        margin-top: 14px;
        overflow-x: auto;
        border: 1px solid var(--border);
        border-radius: 12px;
      }

      .cb-data-table {
        width: 100%;
        min-width: 560px;
        border-collapse: collapse;
        text-align: left;
      }

      .cb-data-table th {
        padding: 13px 15px;
        background: var(--surface-alt);
        color: var(--text-secondary);
        font-size: 11px;
        font-weight: 700;
        white-space: nowrap;
      }

      .cb-data-table td {
        padding: 14px 15px;
        border-top: 1px solid var(--border);
        font-size: 12px;
        vertical-align: middle;
      }

      .cb-data-table tbody tr:hover {
        background: var(--surface-alt);
      }

      .cb-data-table .cb-table-empty {
        padding: 35px 15px;
        color: var(--text-muted);
        text-align: center;
      }

      .cb-table-person {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .cb-table-person strong {
        display: block;
        font-size: 12px;
      }

      .cb-table-person small {
        color: var(--text-muted);
        font-size: 10px;
      }

      .cb-pagination {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
        padding-top: 17px;
        font-size: 12px;
      }

      .cb-pagination-actions {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .cb-pagination-actions .icon-button {
        width: 34px;
        height: 34px;
      }

      /* Charts and activity */

      .cb-chart-scroll {
        margin-top: 20px;
        overflow-x: auto;
      }

      .cb-chart-scroll svg {
        display: block;
        width: 100%;
        min-width: 280px;
        max-height: 280px;
      }

      .cb-activity-list {
        display: flex;
        flex-direction: column;
        margin-top: 14px;
      }

      .cb-activity-item {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 15px 0;
        border-bottom: 1px solid var(--border);
      }

      .cb-activity-item:last-child {
        border-bottom: 0;
      }

      .cb-activity-copy {
        flex: 1;
        min-width: 0;
      }

      .cb-activity-copy strong {
        font-size: 13px;
      }

      .cb-activity-copy p {
        margin-top: 4px;
        font-size: 12px;
      }

      .cb-activity-copy small {
        color: var(--text-muted);
        font-size: 10px;
      }

      .cb-activity-link {
        display: inline-flex;
        padding: 7px;
        color: var(--primary-text);
      }

      /* Profile details */

      .cb-profile-banner {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 18px;
        padding-bottom: 23px;
        margin-bottom: 22px;
        border-bottom: 1px solid var(--border);
      }

      .cb-detail-grid {
        display: grid;
        grid-template-columns:
          repeat(auto-fit, minmax(min(100%, 190px), 1fr));
        gap: 22px;
      }

      .cb-detail-item {
        min-width: 0;
      }

      .cb-detail-item > span {
        display: block;
        color: var(--text-muted);
        font-size: 11px;
        font-weight: 600;
      }

      .cb-detail-item > strong {
        display: block;
        margin-top: 5px;
        font-size: 14px;
        overflow-wrap: anywhere;
      }

      /* Verification steps */

      .cb-verification-list {
        display: flex;
        flex-direction: column;
        gap: 20px;
        margin-top: 22px;
      }

      .cb-verification-step {
        display: flex;
        align-items: flex-start;
        gap: 13px;
      }

      .cb-verification-number {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 36px;
        height: 36px;
        background: var(--surface-alt);
        color: var(--text-secondary);
        border-radius: 50%;
        font-size: 13px;
        font-weight: 700;
      }

      .cb-verification-number.completed {
        background: var(--success-soft);
        color: var(--success);
      }

      .cb-verification-step p {
        margin: 4px 0 8px;
        font-size: 12px;
      }

      /* Modal and confirmation */

      .cb-dialog {
        width: min(520px, calc(100% - 28px));
        max-height: calc(100dvh - 40px);
        margin: auto;
        padding: 0;
        overflow-y: auto;
        color: var(--text);
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 20px;
        box-shadow: var(--shadow-lg);
      }

      .cb-dialog::backdrop {
        background: rgba(2, 6, 23, 0.6);
        backdrop-filter: blur(3px);
      }

      .cb-dialog-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 15px;
        padding: 22px;
        border-bottom: 1px solid var(--border);
      }

      .cb-dialog-header h2 {
        font-size: 21px;
      }

      .cb-dialog-header p {
        margin-top: 7px;
        font-size: 13px;
      }

      .cb-dialog-body {
        padding: 22px;
      }

      .cb-dialog-footer {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        flex-wrap: wrap;
        gap: 10px;
        padding: 16px 22px;
        border-top: 1px solid var(--border);
      }

      .cb-confirm-icon {
        display: grid;
        place-items: center;
        width: 56px;
        height: 56px;
        border-radius: 16px;
        background: var(--primary-soft);
        color: var(--primary-text);
      }

      .cb-confirm-icon.danger {
        background: var(--danger-soft);
        color: var(--danger);
      }

      .cb-btn-danger {
        background: #b91c1c;
        color: #fff;
      }

      .cb-btn-danger:hover:not(:disabled) {
        background: #991b1b;
      }

      /* Toast */

      .cb-toast {
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 200;
        display: flex;
        align-items: center;
        gap: 12px;
        max-width: min(400px, calc(100% - 32px));
        padding: 14px 16px;
        background: var(--surface);
        color: var(--text);
        border: 1px solid var(--border);
        border-left: 4px solid var(--success);
        border-radius: 12px;
        box-shadow: var(--shadow-lg);
        font-size: 13px;
        animation: fade-in 180ms ease both;
      }

      .cb-toast-danger {
        border-left-color: var(--danger);
      }

      .cb-toast-info {
        border-left-color: var(--info);
      }

      .cb-toast-icon {
        display: inline-flex;
        color: var(--success);
      }

      .cb-toast-danger .cb-toast-icon {
        color: var(--danger);
      }

      .cb-toast-info .cb-toast-icon {
        color: var(--info);
      }

      .cb-plain-button {
        display: inline-grid;
        place-items: center;
        width: 30px;
        height: 30px;
        padding: 0;
        border: 0;
        border-radius: 8px;
        background: transparent;
        color: var(--text-secondary);
      }

      .cb-plain-button:hover {
        background: var(--surface-alt);
      }

      /* Responsive dashboard */

      .cb-mobile-sidebar-toggle {
        display: none;
      }

      @media (max-width: 1200px) {
        .cb-stat-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .cb-two-column {
          grid-template-columns: 1fr;
        }
      }

      @media (max-width: 900px) {
        .cb-dashboard,
        .cb-dashboard.sidebar-collapsed {
          grid-template-columns: minmax(0, 1fr);
          grid-template-rows: 66px auto 1fr;
          grid-template-areas:
            "header"
            "sidebar"
            "content";
        }

        .cb-sidebar {
          position: static;
          display: none;
          height: auto;
          max-height: 65dvh;
          padding: 15px 20px;
          border-right: 0;
          border-bottom: 1px solid var(--border);
        }

        .cb-sidebar.mobile-open {
          display: flex;
        }

        .cb-sidebar-brand {
          display: none;
        }

        .sidebar-collapsed .cb-sidebar-role-copy,
        .sidebar-collapsed .cb-sidebar-caption,
        .sidebar-collapsed .cb-nav-label,
        .sidebar-collapsed .cb-sidebar-note {
          display: revert;
        }

        .sidebar-collapsed .cb-sidebar-role {
          justify-content: flex-start;
          padding: 13px 10px;
          margin-bottom: 0;
        }

        .sidebar-collapsed .cb-nav-item {
          justify-content: flex-start;
          padding: 11px 13px;
        }

        .cb-desktop-sidebar-toggle {
          display: none;
        }

        .cb-mobile-sidebar-toggle {
          display: grid;
        }

        .cb-dashboard-header {
          padding: 10px 18px;
        }

        .cb-dashboard-content {
          padding: 22px 18px;
        }

        .cb-profile-trigger-copy {
          display: none;
        }

        .cb-profile-trigger {
          padding: 4px;
        }
      }

      @media (max-width: 600px) {
        .cb-dashboard-header {
          gap: 7px;
          padding: 10px 12px;
        }

        .cb-header-left,
        .cb-header-right {
          gap: 7px;
        }

        .cb-breadcrumb > span,
        .cb-breadcrumb > svg {
          display: none;
        }

        .cb-breadcrumb strong {
          max-width: 105px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: 11px;
        }

        .cb-dashboard-content {
          padding: 20px 13px;
        }

        .cb-dashboard-content .card {
          padding: 16px;
        }

        .cb-stat-grid {
          gap: 10px;
        }

        .cb-stat-card {
          min-height: 140px;
        }

        .cb-stat-icon {
          width: 31px;
          height: 31px;
          border-radius: 9px;
        }

        .cb-stat-icon svg {
          width: 17px;
          height: 17px;
        }

        .cb-stat-label {
          font-size: 10px;
        }

        .cb-stat-value {
          font-size: 23px;
        }

        .cb-stat-description {
          font-size: 10px;
        }

        .cb-popover {
          position: fixed;
          top: 76px;
          left: 12px;
          right: 12px;
          width: auto;
          max-height: calc(100dvh - 90px);
          overflow-y: auto;
        }

        .cb-table-search {
          max-width: none;
        }

        .cb-table-search input,
        .cb-table-select {
          font-size: 16px;
        }

        .cb-welcome-panel {
          padding: 21px;
        }

        .cb-welcome-panel .btn {
          width: 100%;
        }

        .cb-toast {
          bottom: 16px;
          right: 16px;
        }
      }

      @media (max-width: 380px) {
        .cb-stat-grid {
          grid-template-columns: 1fr;
        }

        .cb-stat-card {
          min-height: 120px;
        }

        .cb-header-right {
          gap: 5px;
        }

        .cb-breadcrumb strong {
          max-width: 75px;
        }
      }
    `}</style>
  );
}

/* ========================================
   4. DASHBOARD SIDEBAR
======================================== */

function DashboardSidebar({
  user,
  navigation,
  section,
  mobileOpen,
  onNavigate,
  onLogout,
}) {
  return (
    <aside
      id="dashboard-sidebar"
      className={`cb-sidebar ${
        mobileOpen ? "mobile-open" : ""
      }`}
    >
      <div className="cb-sidebar-brand">
        <Brand />
      </div>

      <div className="cb-sidebar-role">
        <Avatar name={user.name} />

        <div className="cb-sidebar-role-copy">
          <strong>{user.name}</strong>

          <small>
            {ROLE_LABELS[user.role]}
          </small>
        </div>
      </div>

      <p className="cb-sidebar-caption">
        WORKSPACE
      </p>

      <nav
        className="cb-sidebar-nav"
        aria-label="Dashboard navigation"
      >
        {navigation.map((item) => (
          <a
            key={item.id}
            href={dashboardHref(
              user.role,
              item.id
            )}
            className={`cb-nav-item ${
              section === item.id
                ? "active"
                : ""
            }`}
            aria-current={
              section === item.id
                ? "page"
                : undefined
            }
            aria-label={item.label}
            title={item.label}
            onClick={onNavigate}
          >
            <Icon name={item.icon} size={19} />

            <span className="cb-nav-label">
              {item.label}
            </span>
          </a>
        ))}
      </nav>

      <div className="cb-sidebar-bottom">
        <a
          href="#/"
          className="cb-nav-item"
          title="Visit Website"
          aria-label="Visit Website"
        >
          <Icon name="home" size={19} />

          <span className="cb-nav-label">
            Visit Website
          </span>
        </a>

        <button
          type="button"
          className="cb-nav-item logout"
          title="Sign Out"
          aria-label="Sign Out"
          onClick={onLogout}
        >
          <Icon name="logout" size={19} />

          <span className="cb-nav-label">
            Sign Out
          </span>
        </button>

        <span className="cb-sidebar-note">
          CareBridge · Frontend demo
        </span>
      </div>
    </aside>
  );
}

/* ========================================
   5. DASHBOARD LAYOUT
======================================== */

function DashboardLayout({
  user,
  section,
  children,
}) {
  const { logout, loading } = useApp();

  const [collapsed, setCollapsed] =
    useState(false);

  const [mobileOpen, setMobileOpen] =
    useState(false);

  const [openPanel, setOpenPanel] =
    useState(null);

  const [readIds, setReadIds] = useState([]);

  const [confirmLogout, setConfirmLogout] =
    useState(false);

  const [toast, setToast] = useState(null);

  const headerActionsRef = useRef(null);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  const navigation =
    DASHBOARD_NAV[user.role] || [];

  const currentItem =
    navigation.find(
      (item) => item.id === section
    ) || navigation[0];

  const notifications =
    getNotifications(user);

  const unreadCount = notifications.filter(
    (item) => !readIds.includes(item.id)
  ).length;

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        headerActionsRef.current &&
        !headerActionsRef.current.contains(
          event.target
        )
      ) {
        setOpenPanel(null);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setOpenPanel(null);
        setMobileOpen(false);
      }
    }

    function handleNavigation() {
      setOpenPanel(null);
      setMobileOpen(false);
    }

    document.addEventListener(
      "pointerdown",
      handleOutsideClick
    );

    window.addEventListener(
      "keydown",
      handleEscape
    );

    window.addEventListener(
      "hashchange",
      handleNavigation
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutsideClick
      );

      window.removeEventListener(
        "keydown",
        handleEscape
      );

      window.removeEventListener(
        "hashchange",
        handleNavigation
      );
    };
  }, []);

  function togglePanel(panel) {
    setOpenPanel((previous) =>
      previous === panel ? null : panel
    );
  }

  function markAsRead(id) {
    setReadIds((previous) =>
      previous.includes(id)
        ? previous
        : [...previous, id]
    );
  }

  function markAllAsRead() {
    setReadIds(
      notifications.map((item) => item.id)
    );

    setToast({
      message: "All notifications marked as read.",
      type: "success",
    });
  }

  function requestLogout() {
    setOpenPanel(null);
    setMobileOpen(false);
    setConfirmLogout(true);
  }

  async function handleLogout() {
    try {
      await logout();

      setConfirmLogout(false);

      window.location.hash = "/";
    } catch (error) {
      setConfirmLogout(false);

      setToast({
        message:
          error.message ||
          "Unable to sign out.",
        type: "danger",
      });
    }
  }

  return (
    <div
      className={`cb-dashboard ${
        collapsed ? "sidebar-collapsed" : ""
      }`}
    >
      <DashboardStyles />

      <a
        className="skip-link"
        href="#dashboard-content"
        onClick={(event) => {
          event.preventDefault();

          document
            .getElementById("dashboard-content")
            ?.focus();
        }}
      >
        Skip to dashboard content
      </a>

      <DashboardSidebar
        user={user}
        navigation={navigation}
        section={section}
        mobileOpen={mobileOpen}
        onNavigate={() => setMobileOpen(false)}
        onLogout={requestLogout}
      />

      <header className="cb-dashboard-header">
        <div className="cb-header-left">
          <button
            type="button"
            className="icon-button cb-desktop-sidebar-toggle"
            aria-label={
              collapsed
                ? "Expand sidebar"
                : "Collapse sidebar"
            }
            aria-expanded={!collapsed}
            aria-controls="dashboard-sidebar"
            onClick={() =>
              setCollapsed(
                (previous) => !previous
              )
            }
          >
            <Icon name="menu" />
          </button>

          <button
            type="button"
            className="icon-button cb-mobile-sidebar-toggle"
            aria-label={
              mobileOpen
                ? "Close navigation"
                : "Open navigation"
            }
            aria-expanded={mobileOpen}
            aria-controls="dashboard-sidebar"
            onClick={() =>
              setMobileOpen(
                (previous) => !previous
              )
            }
          >
            <Icon
              name={mobileOpen ? "close" : "menu"}
            />
          </button>

          <div className="cb-breadcrumb">
            <span>Workspace</span>

            <Icon name="chevronRight" size={15} />

            <strong>
              {currentItem?.label || "Overview"}
            </strong>
          </div>
        </div>

        <div
          className="cb-header-right"
          ref={headerActionsRef}
        >
          <ThemeToggle />

          {/* Notification panel */}

          <div className="cb-header-popover">
            <button
              type="button"
              className="icon-button cb-notification-button"
              aria-label={`Notifications, ${unreadCount} unread`}
              aria-expanded={
                openPanel === "notifications"
              }
              aria-controls="dashboard-notifications"
              onClick={() =>
                togglePanel("notifications")
              }
            >
              <Icon name="bell" />

              {unreadCount > 0 && (
                <span className="cb-unread-count">
                  {unreadCount}
                </span>
              )}
            </button>

            {openPanel === "notifications" && (
              <section
                id="dashboard-notifications"
                className="cb-popover cb-notification-panel"
                aria-label="Notifications"
              >
                <div className="cb-notification-heading">
                  <h3>Notifications</h3>

                  <button
                    type="button"
                    className="text-button"
                    disabled={unreadCount === 0}
                    onClick={markAllAsRead}
                  >
                    Mark all read
                  </button>
                </div>

                <div className="cb-notification-list">
                  {notifications.map((item) => (
                    <a
                      key={item.id}
                      href={dashboardHref(
                        user.role,
                        item.section
                      )}
                      className="cb-notification-item"
                      onClick={() => {
                        markAsRead(item.id);
                        setOpenPanel(null);
                      }}
                    >
                      <span className="cb-activity-icon">
                        <Icon
                          name={item.icon}
                          size={18}
                        />
                      </span>

                      <div className="cb-notification-copy">
                        <strong>
                          {item.title}
                        </strong>

                        <p>{item.description}</p>
                      </div>

                      {!readIds.includes(
                        item.id
                      ) && (
                        <span
                          className="status-dot"
                          aria-label="Unread"
                          style={{ marginTop: 6 }}
                        />
                      )}
                    </a>
                  ))}
                </div>

                <div className="cb-notification-footer">
                  Local demo notifications
                </div>
              </section>
            )}
          </div>

          {/* Profile dropdown */}

          <div className="cb-header-popover">
            <button
              type="button"
              className="cb-profile-trigger"
              aria-label="Account options"
              aria-expanded={
                openPanel === "profile"
              }
              aria-controls="dashboard-profile-menu"
              onClick={() =>
                togglePanel("profile")
              }
            >
              <Avatar
                name={user.name}
                size="small"
              />

              <span className="cb-profile-trigger-copy">
                <strong>{user.name}</strong>

                <small>
                  {ROLE_LABELS[user.role]}
                </small>
              </span>

              <Icon
                name="chevronDown"
                size={15}
              />
            </button>

            {openPanel === "profile" && (
              <section
                id="dashboard-profile-menu"
                className="cb-popover"
                aria-label="Account options"
              >
                <div className="cb-popover-profile">
                  <strong>{user.name}</strong>

                  <p>{user.email}</p>

                  <p>
                    {ROLE_LABELS[user.role]}
                  </p>
                </div>

                <a
                  className="cb-nav-item"
                  href={dashboardHref(
                    user.role,
                    "profile"
                  )}
                  onClick={() =>
                    setOpenPanel(null)
                  }
                >
                  <Icon name="user" size={18} />

                  My Profile
                </a>

                <a
                  className="cb-nav-item"
                  href="#/"
                >
                  <Icon name="home" size={18} />

                  Visit Website
                </a>

                <button
                  type="button"
                  className="cb-nav-item"
                  style={{
                    color: "var(--danger)",
                  }}
                  onClick={requestLogout}
                >
                  <Icon
                    name="logout"
                    size={18}
                  />

                  Sign Out
                </button>
              </section>
            )}
          </div>
        </div>
      </header>

      <main
        id="dashboard-content"
        className="cb-dashboard-content"
        tabIndex={-1}
      >
        <div className="cb-workspace">
          {children}
        </div>
      </main>

      <ConfirmDialog
        open={confirmLogout}
        title="Sign out of CareBridge?"
        description="You can sign in again to access your workspace."
        confirmLabel="Sign Out"
        danger
        busy={loading}
        onCancel={() =>
          setConfirmLogout(false)
        }
        onConfirm={handleLogout}
      />

      <Toast
        message={toast?.message}
        type={toast?.type}
        onDismiss={dismissToast}
      />
    </div>
  );
}

/* ========================================
   6. PUBLIC WEBSITE LAYOUT
======================================== */

function scrollToSection(event, section) {
  const destination =
    `#/?section=${section}`;

  if (window.location.hash === destination) {
    const target =
      document.getElementById(section);

    if (target) {
      event.preventDefault();

      target.scrollIntoView({
        block: "start",
      });
    }
  }
}

function PublicLayout({ children }) {
  const { user, logout, loading } = useApp();

  const [menuOpen, setMenuOpen] =
    useState(false);

  const [error, setError] = useState("");

  useEffect(() => {
    function closeMenu() {
      setMenuOpen(false);
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        closeMenu();
      }
    }

    window.addEventListener(
      "hashchange",
      closeMenu
    );

    window.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      window.removeEventListener(
        "hashchange",
        closeMenu
      );

      window.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, []);

  async function handleLogout() {
    setError("");

    try {
      await logout();

      setMenuOpen(false);

      window.location.hash = "/";
    } catch (err) {
      setError(
        err.message || "Unable to sign out."
      );
    }
  }

  function handleNavClick(event, section) {
    scrollToSection(event, section);
    setMenuOpen(false);
  }

  function renderAuth(mobile = false) {
    const blockClass = mobile
      ? " btn-block"
      : "";

    return user ? (
      <>
        <a
          href={dashboardHref(user.role)}
          className={
            mobile
              ? "btn btn-primary btn-block"
              : "nav-link"
          }
          onClick={() => setMenuOpen(false)}
        >
          Dashboard
        </a>

        <button
          type="button"
          className={`btn btn-outline${blockClass}`}
          disabled={loading}
          onClick={handleLogout}
        >
          Logout
        </button>
      </>
    ) : (
      <>
        <a
          href="#/login"
          className={
            mobile
              ? "btn btn-outline btn-block"
              : "nav-link"
          }
          onClick={() => setMenuOpen(false)}
        >
          Log in
        </a>

        <a
          href="#/register"
          className={`btn btn-primary${blockClass}`}
          onClick={() => setMenuOpen(false)}
        >
          Get Started
        </a>
      </>
    );
  }

  return (
    <div className="app-shell">
      <a
        href="#main-content"
        className="skip-link"
        onClick={(event) => {
          event.preventDefault();

          document
            .getElementById("main-content")
            ?.focus();
        }}
      >
        Skip to content
      </a>

      <header className="navbar">
        <div className="navbar-inner">
          <Brand />

          <nav
            className="desktop-nav"
            aria-label="Main navigation"
          >
            {publicNavigation.map((item) => (
              <a
                key={item.section}
                href={`#/?section=${item.section}`}
                className="nav-link"
                onClick={(event) =>
                  handleNavClick(
                    event,
                    item.section
                  )
                }
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="nav-actions">
            <ThemeToggle />

            <div className="desktop-auth">
              {renderAuth()}
            </div>

            <button
              type="button"
              className="icon-button mobile-menu-button"
              aria-label={
                menuOpen
                  ? "Close navigation"
                  : "Open navigation"
              }
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              onClick={() =>
                setMenuOpen(
                  (previous) => !previous
                )
              }
            >
              <Icon
                name={
                  menuOpen ? "close" : "menu"
                }
              />
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav
            id="mobile-navigation"
            className="mobile-navigation"
            aria-label="Mobile navigation"
          >
            {publicNavigation.map((item) => (
              <a
                key={item.section}
                href={`#/?section=${item.section}`}
                onClick={(event) =>
                  handleNavClick(
                    event,
                    item.section
                  )
                }
              >
                {item.label}
              </a>
            ))}

            <div className="mobile-auth">
              {renderAuth(true)}
            </div>
          </nav>
        )}
      </header>

      {error && (
        <div
          className="container error-message"
          role="alert"
        >
          {error}
        </div>
      )}

      <main
        id="main-content"
        className="main-content"
        tabIndex={-1}
      >
        {children}
      </main>

      <footer className="footer">
        <div className="container footer-grid">
          <div className="footer-brand">
            <Brand />

            <p>
              Bringing families and responsible
              caretakers together for everyday
              hospital support.
            </p>

            <span className="footer-demo-label">
              Frontend demonstration
            </span>
          </div>

          <div className="footer-column">
            <h3>For Families</h3>

            <a
              href="#/?section=caretakers"
              onClick={(event) =>
                scrollToSection(
                  event,
                  "caretakers"
                )
              }
            >
              Find Care
            </a>

            <a
              href="#/?section=how-it-works"
              onClick={(event) =>
                scrollToSection(
                  event,
                  "how-it-works"
                )
              }
            >
              How It Works
            </a>

            <a href="#/register?role=booker">
              Join as a Booker
            </a>
          </div>

          <div className="footer-column">
            <h3>For Caretakers</h3>

            <a href="#/register?role=caretaker">
              Join CareBridge
            </a>

            <a
              href="#/?section=earn-with-us"
              onClick={(event) =>
                scrollToSection(
                  event,
                  "earn-with-us"
                )
              }
            >
              Earning Opportunities
            </a>

            <a
              href="#/?section=trust"
              onClick={(event) =>
                scrollToSection(event, "trust")
              }
            >
              Verification
            </a>
          </div>

          <div className="footer-column">
            <h3>Information</h3>

            <a
              href="#/?section=trust"
              onClick={(event) =>
                scrollToSection(event, "trust")
              }
            >
              Trust and Safety
            </a>

            <a
              href="#/?section=faq"
              onClick={(event) =>
                scrollToSection(event, "faq")
              }
            >
              Frequently Asked Questions
            </a>

            <a href="#/login">
              Account Login
            </a>
          </div>
        </div>

        <div className="container">
          <div className="footer-notice">
            CareBridge is designed for non-clinical
            assistance. Medical emergencies and
            treatment must be handled by authorised
            healthcare professionals.
          </div>

          <div className="footer-inner footer-bottom">
            <span>
              © {new Date().getFullYear()} CareBridge
            </span>

            <span>
              Built around care, dignity and trust.
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ========================================
   7. MAIN LAYOUT SWITCHER
======================================== */

export default function Layout({
  children,
  currentPath = "/",
  currentSection = "overview",
}) {
  const { user } = useApp();

  const isDashboard =
    user &&
    currentPath === DASHBOARD_ROUTES[user.role];

  if (isDashboard) {
    return (
      <DashboardLayout
        key={user.id}
        user={user}
        section={currentSection}
      >
        {children}
      </DashboardLayout>
    );
  }

  return (
    <PublicLayout>
      {children}
    </PublicLayout>
  );
}
