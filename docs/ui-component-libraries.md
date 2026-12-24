# UI component libraries

Before building a component from scratch, check whether a clean version already exists in one of these libraries. Use the `/find-ui-component` skill to run the check.

These are web libraries (React, mostly Tailwind and Motion). They do not run in the React Native app.

## The list

Check shadcn first. Most of the others install through the shadcn CLI, so their components arrive as source files in `src/components/ui` that we own and can edit.

| Library | Good for | Search | Install |
| --- | --- | --- | --- |
| [shadcn/ui](https://ui.shadcn.com) | The base: buttons, dialogs, menus, forms, tables. Our components are built on it (`components.json`). | `npx shadcn@latest search @shadcn -q <term>` | `npx shadcn@latest add <name>` |
| [affectUI](https://www.affectui.com) | Components for AI products: chat, streaming answers, thinking states, agent views. Each item is one file with no Tailwind or animation library. 75 free; the rest need a paid Pro key. | `npx shadcn@latest search @affectui -q <term>` | `npx shadcn@latest add @affectui/<slug>` |
| [Motion Primitives](https://motion-primitives.com) | Small motion pieces: text effects, transitions, morphing dialogs, animated numbers. | `npx shadcn@latest search @motion-primitives -q <term>` | `npx shadcn@latest add @motion-primitives/<slug>` |
| [Libraries.dev](https://libraries.dev) | AI-state effects as npm packages: border beam, thinking orbs, voice glow, bot avatars, liquid metal, image reveal. | See the `libraries-dev` skill | `npm i <package>` |
| [Cult UI](https://www.cult-ui.com) | Polished, interactive components: buttons, docks, expandable cards, text effects. | `npx shadcn@latest search @cult-ui -q <term>` | `npx shadcn@latest add @cult-ui/<slug>` |
| [React Bits](https://reactbits.dev) | Showy text, backgrounds and cursor effects. Use the `-TS-TW` versions (TypeScript + Tailwind). | `npx shadcn@latest search @react-bits -q <term>` | `npx shadcn@latest add @react-bits/<Name>-TS-TW` |
| [Animate UI](https://animate-ui.com) | Animated versions of standard primitives (dialog, tabs, tooltip, accordion), plus animated icons. | `npx shadcn@latest search @animate-ui -q <term>` | `npx shadcn@latest add @animate-ui/<slug>` |
| [Aceternity UI](https://ui.aceternity.com) | Landing-page effects: hero backgrounds, 3D cards, spotlights. Usually too loud for the app; better for marketing pages. | `npx shadcn@latest search @aceternity -q <term>` | `npx shadcn@latest add @aceternity/<slug>` |

To read a component's source before installing it, run `npx shadcn@latest view @<registry>/<slug>`.

## Using one in Memento

- Prefer what's already in `src/components/ui` over adding something new.
- Every component we add must work in all four themes (Light, Light Sky, Dark, Deep Sky). Swap its hard-coded colours for our theme variables. See `.cursor/rules/theme-adaptive-components.mdc`.
- Keep motion calm. Memento is a quiet, personal product, so most landing-page effects are too much inside the app.
- Respect reduced motion.
- Treat an added component as our code: rename it, trim what we don't use, and add tests like any other component.
