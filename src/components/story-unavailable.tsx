import type { ReactNode } from "react";

/** "This story isn’t available": a story link that is private, deleted or never existed. */
export function StoryUnavailable({
  description,
  children,
}: {
  description: string;
  /** Actions under the message, such as "Log in" or "Go to My Stories". */
  children?: ReactNode;
}) {
  return (
    <div className="mx-auto mt-8 w-full max-w-235 px-4">
      <div className="rounded-xl border border-stroke-neutral-weak bg-bg-neutral-solid p-8 text-center">
        <h1 className="font-garamond text-3xl text-text-neutral-strong">
          This story isn’t available
        </h1>
        <p className="mt-2 font-inter text-sm text-text-neutral-weak">{description}</p>
        {children ? <div className="mt-5 flex justify-center">{children}</div> : null}
      </div>
    </div>
  );
}
