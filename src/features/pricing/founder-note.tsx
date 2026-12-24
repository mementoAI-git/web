import portrait from "@/assets/image/team/wisdom-augustine.webp";
import { useStore } from "@/hooks/use-store";

/** A short letter under the plans: thanks first, then what a membership is for. */
export function FounderNote({ member }: { /** Already on a paid plan, so there is nothing left to consider. */ member: boolean }) {
  const { user } = useStore();
  const name = (user?.nickname || user?.first_name)?.trim();

  return (
    <section
      aria-label="A note from our co-founder"
      className="pricing-note flex flex-col gap-4 px-6 py-7 text-base leading-7 text-text-neutral-strong"
    >
      <p>Hi {name || "there"},</p>
      <p>
        {member
          ? "Thank you for being a member. We hope Pro feels like"
          : "Thank you for considering Pro. We hope it becomes"}{" "}
        an investment in the small moments you’ll be glad you kept.
      </p>
      <p>Your support also helps us keep improving Memento, and we don’t take that lightly.</p>
      {/* Signed as on the website. */}
      <footer className="mt-2 flex items-center gap-3.5">
        {/* Decorative: the name is right beside it. */}
        <img src={portrait} alt="" width={56} height={56} loading="lazy" decoding="async" className="size-14 shrink-0 rounded-full object-cover" />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="font-garamond text-[26px] italic leading-8">Wisdom Augustine</span>
          <span className="text-sm leading-5 text-text-neutral-weak">Co-Founder &amp; Product Designer</span>
        </span>
      </footer>
    </section>
  );
}
