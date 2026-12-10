import type { Rule } from './Rule'
import type { InstructionRenderer, OutputFormat } from './formats'

type InstructionProject = {
  title: string
  rules: Rule[]
}

function projectTitle(project: InstructionProject): string {
  return project.title.trim() || 'Untitled instructions'
}

function ruleDetails(rule: Rule): string[] {
  return [
    rule.instruction.trim() && `- ${rule.instruction.trim()}`,
    rule.avoid.trim() && `- Avoid: ${rule.avoid.trim()}`,
    rule.goodExample.trim() && `- Good example: ${rule.goodExample.trim()}`,
    rule.antiExample.trim() && `- Example to avoid: ${rule.antiExample.trim()}`,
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
    `- **${rule.title}:** ${rule.instruction.trim()}`,
    rule.avoid.trim() && `  - **Avoid:** ${rule.avoid.trim()}`,
    rule.goodExample.trim() && `  - **Good example:** ${rule.goodExample.trim()}`,
    rule.antiExample.trim() && `  - **Avoid example:** ${rule.antiExample.trim()}`,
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

const renderers: Record<InstructionRenderer, (project: InstructionProject) => string> = {
  portable: renderPortable,
  copilot: renderCopilot,
  'claude-code': renderClaudeCode,
  cursor: renderCursor,
  'chatgpt-project': renderChatGptProject,
  'chatgpt-custom': renderChatGptCustom,
  'gemini-gem': renderGeminiGem,
  'gemini-cli': renderGeminiCli,
}

export function renderInstructions(project: InstructionProject, format: OutputFormat): string {
  return renderers[format.renderer](project)
}

export function countCharacters(text: string): number {
  return Array.from(text).length
}
