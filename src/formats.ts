export type InstructionRenderer =
  | 'portable'
  | 'copilot'
  | 'copilot-scoped'
  | 'copilot-prompt'
  | 'agents-md'
  | 'claude-code'
  | 'cursor'
  | 'windsurf'
  | 'chatgpt-project'
  | 'chatgpt-custom'
  | 'gemini-gem'
  | 'gemini-cli'

export type OutputFormat = {
  id: string
  name: string
  filename: string
  path: string
  help: string
  renderer: InstructionRenderer
  maxCharacters?: number
  limitLabel?: string
}

export const formats: OutputFormat[] = [
  {
    id: 'portable',
    name: 'Portable Markdown',
    filename: 'agent-instructions.md',
    path: 'agent-instructions.md',
    help: 'A clean Markdown instruction document you can adapt for other AI tools.',
    renderer: 'portable',
  },
  {
    id: 'copilot',
    name: 'VS Code · GitHub Copilot',
    filename: 'copilot-instructions.md',
    path: '.github/copilot-instructions.md',
    help: 'Repository-wide instructions for GitHub Copilot in VS Code. Save this file at the indicated path.',
    renderer: 'copilot',
  },
  {
    id: 'copilot-scoped',
    name: 'VS Code · Copilot path-specific instructions',
    filename: 'agentforge.instructions.md',
    path: '.github/instructions/agentforge.instructions.md',
    help: 'Copilot instructions that apply only to matching files. Set the file pattern below; the default targets TypeScript files.',
    renderer: 'copilot-scoped',
  },
  {
    id: 'copilot-prompt',
    name: 'VS Code · Local prompt file (legacy)',
    filename: 'agentforge.prompt.md',
    path: '.github/prompts/agentforge.prompt.md',
    help: 'A VS Code Local-harness prompt file, not a Copilot-harness prompt. Local prompt files are deprecated for removal in February 2027; use an agent skill for reusable Copilot workflows.',
    renderer: 'copilot-prompt',
  },
  {
    id: 'agents-md',
    name: 'AGENTS.md - Codex and other tools',
    filename: 'AGENTS.md',
    path: 'AGENTS.md',
    help: 'Project instructions for Codex and other tools that read AGENTS.md. Save this file at the root of your project.',
    renderer: 'agents-md',
  },
  {
    id: 'claude-code',
    name: 'Claude Code',
    filename: 'CLAUDE.md',
    path: 'CLAUDE.md',
    help: 'Project instructions for Claude Code. Save this file at the root of your project.',
    renderer: 'claude-code',
  },
  {
    id: 'cursor',
    name: 'Cursor · project rule',
    filename: 'agentforge.mdc',
    path: '.cursor/rules/agentforge.mdc',
    help: 'An always-on Cursor project rule with MDC frontmatter. Save it at the indicated path.',
    renderer: 'cursor',
  },
  {
    id: 'windsurf',
    name: 'Windsurf · workspace rule',
    filename: 'agentforge.md',
    path: '.windsurf/rules/agentforge.md',
    help: 'An always-on Windsurf workspace rule for your project. Save this file at the indicated path.',
    renderer: 'windsurf',
  },
  {
    id: 'chatgpt-project',
    name: 'ChatGPT · Project instructions',
    filename: 'chatgpt-project-instructions.md',
    path: 'chatgpt-project-instructions.md',
    help: 'Copy these project-scoped instructions into your ChatGPT Project. OpenAI does not publish a character cap for this field.',
    renderer: 'chatgpt-project',
  },
  {
    id: 'chatgpt-custom-1500',
    name: 'ChatGPT · Custom Instructions (1,500 chars)',
    filename: 'chatgpt-custom-instructions.txt',
    path: 'chatgpt-custom-instructions.txt',
    help: 'Compact plain text for the 1,500-character Free/Go limit. Higher eligible plans support up to 5,000 characters.',
    renderer: 'chatgpt-custom',
    maxCharacters: 1500,
    limitLabel: 'Free/Go plan limit',
  },
  {
    id: 'chatgpt-custom-5000',
    name: 'ChatGPT · Custom Instructions (5,000 chars)',
    filename: 'chatgpt-custom-instructions.txt',
    path: 'chatgpt-custom-instructions.txt',
    help: 'Compact plain text for eligible Plus, Pro, Business, Enterprise, and Education plans.',
    renderer: 'chatgpt-custom',
    maxCharacters: 5000,
    limitLabel: 'Eligible plan limit',
  },
  {
    id: 'gemini-gem',
    name: 'Gemini · Gem instructions',
    filename: 'gemini-gem-instructions.md',
    path: 'gemini-gem-instructions.md',
    help: 'Copy the structured persona, task, and response guidance into your Gem. Google does not publish a character cap in its Gem instructions guide.',
    renderer: 'gemini-gem',
  },
  {
    id: 'gemini-cli',
    name: 'Gemini CLI · GEMINI.md',
    filename: 'GEMINI.md',
    path: 'GEMINI.md',
    help: 'Project-level instructions for Gemini CLI. Save this file at the root of your project.',
    renderer: 'gemini-cli',
  },
]
