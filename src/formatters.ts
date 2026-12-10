import type { Rule } from './Rule'
import type { InstructionRenderer, OutputFormat } from './formats'

type InstructionProject = {
  title: string
  rules: Rule[]
}

function projectTitle(project: InstructionProject): string {
  return project.title.trim() || 'Untitled instructions'
}

function indentLines(text: string, spaces: number): string {
  return text.trim().replace(/\n/g, `\n${' '.repeat(spaces)}`)
}

function ruleDetails(rule: Rule): string[] {
  return [
    rule.instruction.trim() && `- ${indentLines(rule.instruction, 2)}`,
    rule.avoid.trim() && `- Avoid: ${indentLines(rule.avoid, 2)}`,
    rule.goodExample.trim() && `- Good example: ${indentLines(rule.goodExample, 2)}`,
    rule.antiExample.trim() && `- Example to avoid: ${indentLines(rule.antiExample, 2)}`,
  ].filter((line): line is string => Boolean(line))
}

function renderRuleSections(rules: Rule[]): string {
  return rules.map((rule, index) => [
    `### ${index + 1}. ${rule.title}`,
    ...ruleDetails(rule),
  ].join('\n')).join('\n\n')
}

function renderRuleBullets(rules: Rule[]): string {
  return rules.map((rule) => [
    `- **${rule.title}:** ${indentLines(rule.instruction, 2)}`,
    rule.avoid.trim() && `  - **Avoid:** ${indentLines(rule.avoid, 4)}`,
    rule.goodExample.trim() && `  - **Good example:** ${indentLines(rule.goodExample, 4)}`,
    rule.antiExample.trim() && `  - **Avoid example:** ${indentLines(rule.antiExample, 4)}`,
  ].filter(Boolean).join('\n')).join('\n')
}

function renderPortable(project: InstructionProject): string {
  return [
    `# ${projectTitle(project)}`,
    '',
    'Use these working preferences for this project.',
    '',
    '## Instructions',
    renderRuleSections(project.rules),
  ].join('\n').trim() + '\n'
}

function renderCopilot(project: InstructionProject): string {
  return [
    `# GitHub Copilot instructions: ${projectTitle(project)}`,
    '',
    'These repository-wide instructions apply to work in this repository.',
    '',
    '## Guidance',
    renderRuleBullets(project.rules),
  ].join('\n').trim() + '\n'
}

function renderClaudeCode(project: InstructionProject): string {
  return [
    `# ${projectTitle(project)}`,
    '',
    '## Project instructions for Claude Code',
    'Apply these concise working agreements when helping with this project.',
    '',
    renderRuleSections(project.rules),
  ].join('\n').trim() + '\n'
}

function renderCursor(project: InstructionProject): string {
  return [
    '---',
    'description: AgentForge project-wide guidance',
    'alwaysApply: true',
    '---',
    '',
    `# ${projectTitle(project)}`,
    '',
    'Apply this always-on rule when working in this project.',
    '',
    renderRuleBullets(project.rules),
  ].join('\n').trim() + '\n'
}

function renderCopilotScoped(project: InstructionProject, options?: InstructionRenderOptions): string {
  const applyTo = options?.applyTo?.trim() || '**/*.ts'
  return [
    '---',
    `applyTo: ${JSON.stringify(applyTo)}`,
    '---',
    '',
    `# ${projectTitle(project)}`,
    '',
    'Apply these instructions to files that match the applyTo pattern above.',
    '',
    renderRuleBullets(project.rules),
  ].join('\n').trim() + '\n'
}

function renderCopilotPrompt(project: InstructionProject): string {
  return [
    '---',
    `description: ${JSON.stringify(projectTitle(project))}`,
    '---',
    '',
    `# ${projectTitle(project)}`,
    '',
    'Follow these instructions for this task.',
    '',
    renderRuleSections(project.rules),
  ].join('\n').trim() + '\n'
}

function renderAgentsMd(project: InstructionProject): string {
  return [
    `# ${projectTitle(project)}`,
    '',
    'Project instructions for AI coding agents working in this repository.',
    '',
    '## Instructions',
    renderRuleSections(project.rules),
  ].join('\n').trim() + '\n'
}

function renderWindsurf(project: InstructionProject): string {
  return [
    '---',
    'trigger: always_on',
    '---',
    '',
    `# ${projectTitle(project)}`,
    '',
    'Apply this always-on rule when working in this project.',
    '',
    renderRuleBullets(project.rules),
  ].join('\n').trim() + '\n'
}

function renderChatGptProject(project: InstructionProject): string {
  return [
    `# Project: ${projectTitle(project)}`,
    '',
    '## Goal',
    `Help me with work related to ${projectTitle(project)}.`,
    '',
    '## Instructions',
    renderRuleSections(project.rules),
    '',
    '## Response expectations',
    'Follow any response format specified in my request or the instructions above. If key context is missing, ask before making assumptions.',
  ].join('\n').trim() + '\n'
}

function renderChatGptCustom(project: InstructionProject): string {
  const rules = project.rules.map((rule) => [
    `${rule.title}: ${rule.instruction.trim()}`,
    rule.avoid.trim() && `Avoid: ${rule.avoid.trim()}`,
    rule.goodExample.trim() && `Good example: ${rule.goodExample.trim()}`,
    rule.antiExample.trim() && `Avoid example: ${rule.antiExample.trim()}`,
  ].filter(Boolean).join(' ')).join('\n')

  return [
    `For ${projectTitle(project)}:`,
    rules,
    'Follow my requested format. Ask if important context is missing.',
  ].filter(Boolean).join('\n').trim() + '\n'
}

function renderGeminiGem(project: InstructionProject): string {
  return [
    `# Gem instructions: ${projectTitle(project)}`,
    '',
    '## Persona',
    `You are a helpful assistant supporting me with ${projectTitle(project)}.`,
    '',
    '## Task',
    'Help with my requests for this project using the guidance below.',
    '',
    '## Context and guidance',
    renderRuleSections(project.rules),
    '',
    '## Response format',
    'Follow any format requested in my prompt or rules. Otherwise, respond clearly and directly; ask a question when important information is missing.',
  ].join('\n').trim() + '\n'
}

function renderGeminiCli(project: InstructionProject): string {
  return [
    `# ${projectTitle(project)}`,
    '',
    'Persistent project guidance for Gemini CLI.',
    '',
    '## Instructions',
    renderRuleSections(project.rules),
  ].join('\n').trim() + '\n'
}

type InstructionRenderOptions = {
  applyTo?: string
}

const renderers: Record<InstructionRenderer, (project: InstructionProject, options?: InstructionRenderOptions) => string> = {
  portable: renderPortable,
  copilot: renderCopilot,
  'copilot-scoped': renderCopilotScoped,
  'copilot-prompt': renderCopilotPrompt,
  'agents-md': renderAgentsMd,
  'claude-code': renderClaudeCode,
  cursor: renderCursor,
  windsurf: renderWindsurf,
  'chatgpt-project': renderChatGptProject,
  'chatgpt-custom': renderChatGptCustom,
  'gemini-gem': renderGeminiGem,
  'gemini-cli': renderGeminiCli,
}

export function renderInstructions(project: InstructionProject, format: OutputFormat, options?: InstructionRenderOptions): string {
  return renderers[format.renderer](project, options)
}

export function countCharacters(text: string): number {
  return Array.from(text).length
}
