"use client";

import { useState } from "react";
import DeleteAccount from "./delete-account";
import ExportArchive from "./export-archive";
import { createPortal } from "react-dom";
import { ShieldCheck } from "lucide-react";
import { cn } from "@/utility";
import { PRIVACY_URL, TERMS_URL } from "@/utility/legal-links";

export default function Privacy() {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showExport, setShowExport] = useState(false);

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
        <span className="flex items-center gap-2 font-inter text-sm font-semibold text-v3-text-strong">
          <ShieldCheck className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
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
            You control your conversations and data, and can change your sharing preferences at any time.
          </li>
          <li>
            Memento deletes your account data when requested, subject to legal and safety obligations.
          </li>
          <li>Memento doesn’t sell your personal data to third parties.</li>
        </ul>
      </div>

      {/* Privacy Settings Card */}
      <div className="settings-card flex flex-col gap-4 p-4 sm:p-6">
        <span className="font-inter text-sm font-semibold text-v3-text-strong">
          Privacy Settings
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
            <span className="font-inter text-sm text-v3-text-weak">Delete your account</span>
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className={cn(
                actionButtonBase,
                "border border-v3-stroke-weak text-text-error-strong hover:bg-v3-fill-weak",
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

    </div>
  );
}
