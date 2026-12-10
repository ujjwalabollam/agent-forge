# AgentForge

AgentForge helps you write and export reusable instructions for AI assistants. Choose a starter pack, tailor its rules, preview the result, and copy or download output formatted for your chosen tool.

## What it does

- Starter packs for software developers, founders, sales/customer success, project managers, research, and customer support.
- Add, edit, delete, and reorder instruction rules.
- Autosaves the current project in the browser's local storage.
- Imports and exports a portable JSON project backup.
- Copies or downloads a destination-specific preview for:
  - Portable Markdown
  - GitHub Copilot in VS Code (`.github/copilot-instructions.md`)
  - GitHub Copilot path-specific instructions (`.github/instructions/agentforge.instructions.md`)
  - VS Code Local-harness prompt file (`.github/prompts/agentforge.prompt.md`; legacy, not for the Copilot harness)
  - AGENTS.md for Codex and other tools (`AGENTS.md`)
  - Claude Code (`CLAUDE.md`)
  - Cursor project rules (`.cursor/rules/agentforge.mdc`)
  - Windsurf workspace rules (`.windsurf/rules/agentforge.md`)
  - ChatGPT Project instructions and plan-aware Custom Instructions (paste-ready text)
  - Gemini Gem instructions (persona/task structure)
  - Gemini CLI (`GEMINI.md`)
- Responsive layout with no account or server required.

## Local development

Requirements: Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
```

Run the production checks:

```sh
npm run lint
npm run build
npm run preview
```

## Cloudflare Workers deployment

Connect the repository using Workers Builds. Set the production branch to `main`, build command to `npm run build`, deploy command to `npx wrangler deploy`, and root directory to `/`. `wrangler.jsonc` configures Wrangler to publish the generated `dist/` directory as static assets.

## Privacy and data

This version runs entirely in the browser. The current project is saved to local storage on the device and is not uploaded to AgentForge. Use **Export project** to create a JSON backup before changing browsers or clearing site data. Do not treat browser storage as a durable backup.

## Platform format notes

AI products do not share one universal instruction-file format. AgentForge renders a destination-specific preview for each export. Copilot, AGENTS.md, Claude Code, Cursor, Windsurf and Gemini CLI produce files for their indicated project paths. The VS Code prompt-file export works only with the legacy Local harness, not the Copilot harness; VS Code plans to remove Local prompt-file support in February 2027. ChatGPT Project and Gemini Gem outputs are text to paste into the product's instruction field. ChatGPT Custom Instructions have plan-dependent character limits: the export offers 1,500-character and 5,000-character variants. Project files without a published hard cap show their generated character count without inventing a maximum. Check the destination UI and current product documentation before use.

## Current scope

This is a local-first starter version. It does not have user accounts, cloud sync, collaboration, AI-generated rules, or telemetry. It does not verify that a chosen instruction is followed by a particular model.
