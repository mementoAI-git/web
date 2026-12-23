/** Greetings that are implied questions; use "?" after the name instead of "." */
const QUESTION_GREETINGS = new Set([
  "Back at it,",
  "Can't sleep,",
  "Burning the midnight oil,",
  "Keeping a late night,",
  "Late night session,",
  "Still going,",
]);

export function getGreetingPunctuation(greeting: string): "." | "?" {
  return QUESTION_GREETINGS.has(greeting) ? "?" : ".";
}

/** Bright control 6:00–16:59 local; moonface from 17:00 (evening) through 5:59. */
export function shouldUseBrightWelcomeIcon(at: Date = new Date()): boolean {
  const hour = at.getHours();
  return hour >= 6 && hour < 17;
}

/** A greeting for the hour, one of a few so it does not read the same every visit. Ends with a comma, for the name. */
export function getGreeting(): string {
  const hour = new Date().getHours();
  const greetings =
    hour >= 4 && hour < 7
      ? ["Up early today,", "Starting the day early,", "Rise and shine,"]
      : hour >= 7 && hour < 12
        ? ["Good morning,", "Back at it,", "Morning,"]
        : hour >= 12 && hour < 17
          ? ["Good afternoon,", "Welcome back,", "Afternoon,"]
          : hour >= 17 && hour < 21
            ? ["Good evening,", "Evening,", "Ready to reflect,"]
            : hour >= 21
              ? [
                  "Keeping a late night,",
                  "Night owl mode,",
                  "Burning the midnight oil,",
                ]
              : ["Still going,", "Can't sleep,", "Late night session,"];
  return greetings[Math.floor(Math.random() * greetings.length)];
}
