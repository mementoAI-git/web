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
      <p>{member ? "Thank you for being a member." : "Thank you for considering Pro."}</p>
      <p>
        I know it’s one more thing to pay for. I hope it feels more like an investment in the
        voices, small moments and lessons you’ll be glad you kept.
      </p>
      <p>It’s an investment in Memento too. Your support helps us keep improving it, and I don’t take that lightly.</p>
      <p>{member ? "I’m glad your story is here." : "Whichever plan you choose, I’m glad your story is here."}</p>
      {/* Signed as on the website. */}
      <footer className="mt-2 flex flex-col gap-0.5">
        <span className="font-garamond text-[26px] italic leading-8">Wisdom Augustine</span>
        <span className="text-sm leading-5 text-text-neutral-weak">Co-Founder &amp; Product Designer</span>
      </footer>
    </section>
  );
}
