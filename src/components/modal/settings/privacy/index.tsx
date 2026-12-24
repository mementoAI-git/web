"use client";

import { useState } from "react";
import DeleteAccount from "./delete-account";
import LogoutAccount from "./logout-account";
import ExportArchive from "./export-archive";
import { createPortal } from "react-dom";
import { PRIVACY_URL, TERMS_URL } from "@/utility/legal-links";
import {
  ListButtonRow,
  ListGroup,
} from "@/components/swift/settings/swift-list";

export default function Privacy() {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showExport, setShowExport] = useState(false);

  const dialogs = (
    <>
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
    </>
  );

  // Grouped lists as on the Profile page. The actions are rows; how we protect your data and the
  // policy links are a quiet note under them.
  return (
    <div className="page-stagger flex w-full flex-col gap-6">
      <ListGroup
        label="Your data"
        footer={
          <>
            Memento encrypts your information in transit and at rest, deletes it
            when you ask, and never sells it. Read the{" "}
            <a
              href={PRIVACY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--swift-accent-text)] underline-offset-2 hover:underline"
            >
              Privacy Policy
            </a>{" "}
            and{" "}
            <a
              href={TERMS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--swift-accent-text)] underline-offset-2 hover:underline"
            >
              Terms
            </a>
            .
          </>
        }
      >
        <ListButtonRow
          label="Export your archive"
          onClick={() => setShowExport(true)}
        />
      </ListGroup>
      <ListGroup label="Account">
        <ListButtonRow
          label="Log out of other devices"
          onClick={() => setShowLogoutConfirm(true)}
        />
        <ListButtonRow
          label={<span className="text-text-error-strong">Delete account</span>}
          tone="action"
          onClick={() => setShowDeleteConfirm(true)}
        />
      </ListGroup>
      {dialogs}
    </div>
  );
}
