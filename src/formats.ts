export type OutputFormat = {
  id: string
  name: string
  filename: string
  path: string
  help: string
  preamble: string
}

export const formats: OutputFormat[] = [
  {
    id: 'portable',
    name: 'Portable Markdown',
    filename: 'agent-instructions.md',
    path: 'agent-instructions.md',
    help: 'A clean Markdown file you can copy into most AI tools or adapt for a project.',
    preamble: 'Use these as my working preferences for this project.',
  },
  {
    id: 'copilot',
    name: 'VS Code · GitHub Copilot',
    filename: 'copilot-instructions.md',
    path: '.github/copilot-instructions.md',
    help: 'Repository-wide instructions for GitHub Copilot in VS Code. Put this file at that path in your repository.',
    preamble: 'These are repository-wide instructions for GitHub Copilot.',
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT · paste into instructions',
    filename: 'chatgpt-instructions.md',
    path: 'chatgpt-instructions.md',
    help: 'Copy the text into your ChatGPT Project instructions or custom GPT instructions. This is not a special ChatGPT-importable file.',
    preamble: 'Use these preferences when helping me with this project.',
  },
  {
    id: 'gemini',
    name: 'Gemini · paste into a Gem',
    filename: 'gemini-gem-instructions.md',
    path: 'gemini-gem-instructions.md',
    help: 'Copy the text into the instructions when creating or editing a Gemini Gem. This is a paste-ready Markdown export.',
    preamble: 'Use these instructions as the role and working preferences for this Gem.',
  },
  {
    id: 'gemini-cli',
    name: 'Gemini CLI · GEMINI.md',
    filename: 'GEMINI.md',
    path: 'GEMINI.md',
    help: 'Project-level instructions for Gemini CLI. Save the downloaded file at the root of your project.',
    preamble: 'Follow these project instructions when working in this repository.',
  },
]
