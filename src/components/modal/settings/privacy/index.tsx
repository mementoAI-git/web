"use client";

import { useState } from "react";
import DeleteAccount from "./delete-account";
import LogoutAccount from "./logout-account";
import ExportArchive from "./export-archive";
import { createPortal } from "react-dom";
import { cn } from "@/utility";
import { PRIVACY_URL, TERMS_URL } from "@/utility/legal-links";
import { useIsSwiftLayout } from "@/hooks/use-layout-mode";
import { ListButtonRow, ListGroup } from "@/components/swift/settings/swift-list";

export default function Privacy() {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showExport, setShowExport] = useState(false);

  const swift = useIsSwiftLayout();
  const dialogs = (
    <>
      {showDeleteConfirm &&
        createPortal(<DeleteAccount close={() => setShowDeleteConfirm(false)} open={showDeleteConfirm} />, document.body)}
      {showExport && <ExportArchive close={() => setShowExport(false)} />}
      {showLogoutConfirm &&
        createPortal(<LogoutAccount close={() => setShowLogoutConfirm(false)} open={showLogoutConfirm} />, document.body)}
    </>
  );

  // Swift: grouped lists as on the Profile page. The actions are rows; how we protect your data and
  // the policy links are quiet notes under them.
  if (swift)
    return (
      <div className="page-stagger flex w-full flex-col gap-6">
        <ListGroup
          label="Your data"
          footer={
            <>
              Memento encrypts your information in transit and at rest, deletes it when you ask, and never sells it.
              Read the{" "}
              <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer" className="text-[var(--swift-accent-text)] underline-offset-2 hover:underline">Privacy Policy</a>
              {" "}and{" "}
              <a href={TERMS_URL} target="_blank" rel="noopener noreferrer" className="text-[var(--swift-accent-text)] underline-offset-2 hover:underline">Terms</a>.
            </>
          }
        >
          <ListButtonRow label="Export your archive" onClick={() => setShowExport(true)} />
        </ListGroup>
        <ListGroup label="Account">
          <ListButtonRow label="Log out of other devices" onClick={() => setShowLogoutConfirm(true)} />
          <ListButtonRow
            label={<span className="text-text-error-strong">Delete account</span>}
            tone="action"
            onClick={() => setShowDeleteConfirm(true)}
          />
        </ListGroup>
        {dialogs}
      </div>
    );

  const actionRowBase = "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between";
  const actionButtonBase = "w-full sm:w-auto rounded-full px-4 py-2 text-sm font-semibold motion-safe:transition-opacity motion-safe:duration-150";

  return (
    <div className="page-stagger flex w-full flex-col gap-6 sm:gap-8">
      <p className="font-inter text-sm text-v3-text-weak text-pretty">
        Memento believes in transparent data practices. Learn how your information is protected when using our products, and visit our
        {" "}<a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-v3-brand-strong underline">Privacy Policy</a> and
        {" "}<a href={TERMS_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-v3-brand-strong underline">Terms</a> pages for more details.
      </p>

      {/* Protection Info Card */}
      <div className="settings-card flex flex-col gap-4 p-4 sm:p-6">
        <span className="font-inter text-sm font-semibold text-v3-text-strong">
          How we protect your information
        </span>
        <span className="font-inter text-sm font-normal leading-5 text-v3-text-weak">
          Memento employs industry-standard security measures to protect your data.
        </span>
        <ul className="ml-4 list-outside list-disc font-inter text-sm font-normal leading-5 text-v3-text-weak">
          <li>
            Memento encrypts your information and shared data in transit and at rest.
          </li>
          <li>
            You have control over your conversations and data, and you can change your preferences anytime in your Privacy Settings.
          </li>
          <li>
            Memento promptly deletes your data when requested, except for safety violations or feedback you&apos;ve shared.
          </li>
          <li>Memento doesn&apos;t sell your data to third parties.</li>
        </ul>
      </div>

      {/* Privacy Settings Card */}
      <div className="settings-card flex flex-col gap-4 p-4 sm:p-6">
        <span className="font-inter text-sm font-semibold text-v3-text-strong">
          Privacy settings
        </span>
        <div className="flex flex-col gap-4">
          <div className={actionRowBase}>
            <span className="font-inter text-sm text-v3-text-weak">Export your archive</span>
            <button
              type="button"
              onClick={() => setShowExport(true)}
              className={cn(
                actionButtonBase,
                "border border-v3-stroke-weak text-v3-text-strong hover:bg-v3-fill-weak",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v3-stroke-strong focus-visible:ring-offset-2",
              )}
            >
              Export
            </button>
          </div>
          <div className={actionRowBase}>
            <span className="font-inter text-sm text-v3-text-weak">Shared stories/conversations</span>
            <button
              type="button"
              disabled
              className={cn(
                actionButtonBase,
                "cursor-not-allowed border border-v3-stroke-weak text-v3-text-weaker",
              )}
            >
              Coming soon...
            </button>
          </div>
        </div>
      </div>

      {/* Account Settings Card */}
      <div className="settings-card flex flex-col gap-4 p-4 sm:p-6">
        <span className="font-inter text-sm font-semibold text-v3-text-strong">Account Settings</span>
        <div className="flex flex-col gap-4">
          <div className={actionRowBase}>
            <span className="font-inter text-sm text-v3-text-weak">Log out of all devices</span>
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              className={cn(
                actionButtonBase,
                "border border-v3-stroke-weak text-v3-text-strong hover:bg-v3-fill-weak",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v3-stroke-strong focus-visible:ring-offset-2",
              )}
            >
              Log out
            </button>
          </div>
          <div className={actionRowBase}>
            <span className="font-inter text-sm text-v3-text-weak">Delete your account</span>
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className={cn(
                actionButtonBase,
                "bg-[color:var(--fill-error-solid)] text-white hover:opacity-90",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-error-strong focus-visible:ring-offset-2",
              )}
            >
              Delete account
            </button>
          </div>
        </div>
      </div>

      {showDeleteConfirm &&
        createPortal(
          <DeleteAccount
            close={() => setShowDeleteConfirm(false)}
            open={showDeleteConfirm}
          />,
          document.body,
        )}

      {showExport && <ExportArchive close={() => setShowExport(false)} />}

      {showLogoutConfirm &&
        createPortal(
          <LogoutAccount
            close={() => setShowLogoutConfirm(false)}
            open={showLogoutConfirm}
          />,
          document.body,
        )}
    </div>
  );
}
