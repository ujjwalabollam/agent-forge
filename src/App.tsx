import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'
import type { Rule } from './Rule'
import { formats } from './formats'
import { countCharacters, renderInstructions } from './formatters'
import { templates } from './templates'

type Project = {
  version: 1
  title: string
  templateId: string
  rules: Rule[]
}

const STORAGE_KEY = 'agentforge.project.v1'
function createId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

const initialProject: Project = {
  version: 1,
  title: templates[0].projectTitle,
  templateId: 'developer',
  rules: templates[0].rules.map((rule) => ({ ...rule, id: createId() })),
}

function hasProjectEdits(project: Project): boolean {
  const template = templates.find((item) => item.id === project.templateId)
  if (!template) return project.rules.length > 0 || project.title !== 'Untitled instructions'
  if (project.title !== template.projectTitle || project.rules.length !== template.rules.length) return true

  return project.rules.some((rule, index) => {
    const starterRule = template.rules[index]
    return rule.title !== starterRule.title
      || rule.instruction !== starterRule.instruction
      || rule.avoid !== starterRule.avoid
      || rule.goodExample !== starterRule.goodExample
      || rule.antiExample !== starterRule.antiExample
  })
}

function isRule(value: unknown): value is Rule {
  if (!value || typeof value !== 'object') return false
  const rule = value as Record<string, unknown>
  return ['id', 'title', 'instruction', 'avoid', 'goodExample', 'antiExample']
    .every((key) => typeof rule[key] === 'string')
}

function isProject(value: unknown): value is Project {
  if (!value || typeof value !== 'object') return false
  const project = value as Record<string, unknown>
  return project.version === 1
    && typeof project.title === 'string'
    && typeof project.templateId === 'string'
    && Array.isArray(project.rules)
    && project.rules.every(isRule)
}

function loadProject(): Project {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const parsed: unknown = JSON.parse(stored)
      if (isProject(parsed)) return parsed
    }
  } catch {
    // Storage can be unavailable in private browsing; the app still works in memory.
  }
  return initialProject
}

function getDownloadFilename(project: Project, formatId: string): string {
  const format = formats.find((item) => item.id === formatId) ?? formats[0]
  if (format.renderer !== 'portable') return format.filename

  const projectSlug = project.title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'agent-instructions'
  return `${projectSlug}-${format.id}.md`
}

function App() {
  const [project, setProject] = useState<Project>(loadProject)
  const [formatId, setFormatId] = useState(formats[0].id)
  const [copilotApplyTo, setCopilotApplyTo] = useState('**/*.ts')
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null)
  const [formData, setFormData] = useState<Omit<Rule, 'id'>>({
    title: '',
    instruction: '',
    avoid: '',
    goodExample: '',
    antiExample: '',
  })
  const [notice, setNotice] = useState('')
  const [copied, setCopied] = useState(false)
  const [importMessage, setImportMessage] = useState('')
  const [pendingTemplateId, setPendingTemplateId] = useState<string | null>(null)
  const [confirmStartBlank, setConfirmStartBlank] = useState(false)
  const importRef = useRef<HTMLInputElement>(null)
  const cancelTemplateRef = useRef<HTMLButtonElement>(null)
  const cancelStartBlankRef = useRef<HTMLButtonElement>(null)
  const selectedFormat = formats.find((item) => item.id === formatId) ?? formats[0]
  const markdown = useMemo(
    () => renderInstructions(project, selectedFormat, { applyTo: copilotApplyTo }),
    [project, selectedFormat, copilotApplyTo],
  )
  const outputCharacters = countCharacters(markdown)
  const overCharacterLimit = selectedFormat.maxCharacters !== undefined && outputCharacters > selectedFormat.maxCharacters
  const missingCopilotPattern = formatId === 'copilot-scoped' && !copilotApplyTo.trim()
  const exportDisabled = overCharacterLimit || missingCopilotPattern

  useEffect(() => {
    if (!pendingTemplateId && !confirmStartBlank) return

    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const cancelButton = pendingTemplateId ? cancelTemplateRef.current : cancelStartBlankRef.current
    cancelButton?.focus()
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setPendingTemplateId(null)
        setConfirmStartBlank(false)
      }
      if(event.key === 'Tab' ) {
        const buttons = document.querySelectorAll<HTMLButtonElement>('.confirm-dialog button')
        const first = buttons[0]
        const last = buttons[buttons.length - 1]
        if(!first || !last) return
        if(event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if(!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        } else if(!document.activeElement?.closest('.confirm-dialog')) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      previouslyFocused?.focus()
    }
  }, [pendingTemplateId, confirmStartBlank])

  function updateProject(nextProject: Project) {
    setProject(nextProject)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextProject))
      setNotice('Saved on this device')
    } catch {
      setNotice('Autosave unavailable — export a backup to keep your work')
    }
  }

  function applyTemplate(templateId: string) {
    const template = templates.find((item) => item.id === templateId)
    if (!template) return
    updateProject({
      ...project,
      templateId,
      title: template.projectTitle,
      rules: template.rules.map((rule) => ({ ...rule, id: createId() })),
    })
    setEditingRuleId(null)
    setFormData({ title: '', instruction: '', avoid: '', goodExample: '', antiExample: '' })
    setPendingTemplateId(null)
  }

  function startBlank() {
    updateProject({ version: 1, title: 'Untitled instructions', templateId: '', rules: [] })
    cancelEdit()
    setPendingTemplateId(null)
    setConfirmStartBlank(false)
  }

  function chooseTemplate(templateId: string) {
    if (templateId === project.templateId && !hasProjectEdits(project)) return
    if (hasProjectEdits(project)) {
      setPendingTemplateId(templateId)
      return
    }
    applyTemplate(templateId)
  }

  function submitRule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const title = formData.title.trim()
    const instruction = formData.instruction.trim()
    if (!title || !instruction) {
      setNotice('Add a rule name and instruction before saving')
      return
    }

    if (editingRuleId) {
      updateProject({
        ...project,
        rules: project.rules.map((rule) => rule.id === editingRuleId
          ? { ...formData, id: editingRuleId, title, instruction }
          : rule),
      })
    } else {
      updateProject({
        ...project,
        rules: [...project.rules, { ...formData, id: createId(), title, instruction }],
      })
    }
    cancelEdit()
  }

  function editRule(rule: Rule) {
    setFormData({
      title: rule.title,
      instruction: rule.instruction,
      avoid: rule.avoid,
      goodExample: rule.goodExample,
      antiExample: rule.antiExample,
    })
    setEditingRuleId(rule.id)
  }

  function cancelEdit() {
    setEditingRuleId(null)
    setFormData({ title: '', instruction: '', avoid: '', goodExample: '', antiExample: '' })
  }

  function deleteRule(id: string) {
    updateProject({ ...project, rules: project.rules.filter((rule) => rule.id !== id) })
    if (editingRuleId === id) cancelEdit()
  }

  function moveRule(index: number, offset: number) {
    const target = index + offset
    if (target < 0 || target >= project.rules.length) return
    const rules = [...project.rules]
    ;[rules[index], rules[target]] = [rules[target], rules[index]]
    updateProject({ ...project, rules })
  }

  async function copyMarkdown() {
    if (missingCopilotPattern) {
      setNotice('Enter a file pattern before copying these scoped instructions')
      return
    }

    if (overCharacterLimit) {
      setNotice(`Shorten the instructions to fit the ${selectedFormat.maxCharacters}-character limit before copying`)
      return
    }

    try {
      await navigator.clipboard.writeText(markdown)
      setCopied(true)
      setNotice('Instructions copied to clipboard')
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setNotice('Could not access the clipboard. Select and copy the preview instead.')
    }
  }

  function downloadFile(name: string, content: string, type: string) {
    const url = URL.createObjectURL(new Blob([content], { type }))
    const link = document.createElement('a')
    link.href = url
    link.download = name
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function exportMarkdown() {
    if (exportDisabled) return
    const type = selectedFormat.renderer === 'chatgpt-custom' ? 'text/plain;charset=utf-8' : 'text/markdown;charset=utf-8'
    downloadFile(getDownloadFilename(project, formatId), markdown, type)
  }

  function exportProject() {
    downloadFile('agentforge-project.json', JSON.stringify(project, null, 2), 'application/json')
  }

  async function importProject(file: File | undefined) {
    if (!file) {
      setImportMessage('')
      return
    }
    try {
      if (file.size > 1_000_000) throw new Error('Project backups must be smaller than 1 MB.')
      const parsed: unknown = JSON.parse(await file.text())
      if (!isProject(parsed)) {
        throw new Error('Choose an AgentForge project backup (.json) made with “Export project”. Instruction .md files cannot be imported here.')
      }
      updateProject(parsed)
      cancelEdit()
      setImportMessage(`Imported “${file.name}”`)
    } catch (error) {
      setImportMessage(error instanceof Error ? error.message : 'Could not read that project file.')
    } finally {
      if (importRef.current) importRef.current.value = ''
    }
  }

  function openProjectPicker() {
    const input = importRef.current
    if (!input) {
      setImportMessage('Could not open the file picker. Please refresh and try again.')
      return
    }

    setImportMessage('')
    if (typeof input.showPicker === 'function') {
      input.showPicker()
    } else {
      input.click()
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand" aria-label="AgentForge">
          <span className="brand-mark">A</span>
          <span>agentforge<span className="brand-period">.</span></span>
        </div>
        <div className="topbar-right">
          <span className="save-status"><span className="status-dot" />{notice || 'Autosaves on this device'}</span>
          <button className="button button-quiet" type="button" onClick={exportProject}>Export project</button>
          <button className="button button-primary top-export" type="button" disabled={exportDisabled} onClick={exportMarkdown}>Download instructions</button>
        </div>
      </header>

      <main className="workspace">
        <section className="intro">
          <div className="eyebrow"><span className="eyebrow-line" />YOUR AGENT, YOUR RULES</div>
          <h1>Create better AI instructions, <span>without starting from scratch.</span></h1>
          <p>Build reusable instructions for coding, business, sales, research, and more. Start with an editable guide, make it yours, and export it for the AI tools you use.</p>
        </section>

        <section className="template-section" aria-labelledby="template-heading">
          <div className="section-heading">
            <div>
              <span className="step-label">01 / START WITH A GUIDE</span>
              <h2 id="template-heading">Pick a starting point</h2>
            </div>
            <p>Starter rules are examples. Edit or remove anything you don’t need.</p>
          </div>
          <div className="template-grid">
            {templates.map((template) => (
              <button
                className={`template-card ${project.templateId === template.id ? 'is-selected' : ''}`}
                key={template.id}
                type="button"
                onClick={() => chooseTemplate(template.id)}
                aria-pressed={project.templateId === template.id}
              >
                <span className={`template-icon ${template.color}`} aria-hidden="true">{template.icon}</span>
                <span className="template-copy">
                  <strong>{template.name}</strong>
                  <span>{template.description}</span>
                </span>
                <span className="template-arrow" aria-hidden="true">↗</span>
              </button>
            ))}
          </div>
        </section>

        <div className="builder-heading">
          <div>
            <span className="step-label">02 / MAKE IT YOURS</span>
            <h2>Build your instruction file</h2>
          </div>
          <label className="project-name">
            <span>PROJECT NAME · USED IN TITLE & DOWNLOAD</span>
            <input
              aria-label="Project name"
              value={project.title}
              maxLength={80}
              onChange={(event) => updateProject({ ...project, title: event.target.value })}
            />
          </label>
        </div>

        <section className="builder-layout">
          <div className="editor-column">
            <form className="rule-form panel" onSubmit={submitRule}>
              <div className="panel-title">
                <div>
                  <span className="step-label">{editingRuleId ? 'EDIT RULE' : 'ADD A RULE'}</span>
                  <h3>{editingRuleId ? 'Refine this instruction' : 'What should your AI know?'}</h3>
                </div>
                <span className="form-spark" aria-hidden="true">✳</span>
              </div>

              <label className="field">
                <span>Rule name <i>required</i></span>
                <input
                  required
                  maxLength={100}
                  placeholder="e.g. Keep it practical"
                  value={formData.title}
                  onChange={(event) => setFormData({ ...formData, title: event.target.value })}
                />
              </label>
              <label className="field">
                <span>What should it do? <i>required</i></span>
                <textarea
                  required
                  rows={3}
                  maxLength={1200}
                  placeholder="Describe the behavior you want..."
                  value={formData.instruction}
                  onChange={(event) => setFormData({ ...formData, instruction: event.target.value })}
                />
              </label>
              <details className="more-fields">
                <summary>{formData.avoid || formData.goodExample || formData.antiExample ? 'Hide examples and guardrails' : 'Add an example or a guardrail'}</summary>
                <label className="field">
                  <span>What should it avoid?</span>
                  <textarea rows={2} maxLength={1000} placeholder="A behavior you don't want..." value={formData.avoid} onChange={(event) => setFormData({ ...formData, avoid: event.target.value })} />
                </label>
                <label className="field">
                  <span>Good example <small>(optional)</small></span>
                  <textarea rows={2} maxLength={1000} placeholder="Show a short example of the right approach..." value={formData.goodExample} onChange={(event) => setFormData({ ...formData, goodExample: event.target.value })} />
                </label>
                <label className="field">
                  <span>Example to avoid <small>(optional)</small></span>
                  <textarea rows={2} maxLength={1000} placeholder="Show a short example of what not to do..." value={formData.antiExample} onChange={(event) => setFormData({ ...formData, antiExample: event.target.value })} />
                </label>
              </details>
              <div className="form-actions">
                {editingRuleId && <button className="button button-quiet" type="button" onClick={cancelEdit}>Cancel</button>}
                <button className="button button-primary" type="submit">{editingRuleId ? 'Save changes' : 'Add this rule'} <span aria-hidden="true">→</span></button>
              </div>
            </form>

            <section className="rule-list panel" aria-labelledby="rules-heading">
              <div className="list-heading">
                <div>
                  <span className="step-label">YOUR INSTRUCTIONS</span>
                  <h3 id="rules-heading">Rules <span className="count-pill">{project.rules.length}</span></h3>
                </div>
                <span className="list-hint">Drag-free, easy to reorder</span>
              </div>
              {project.rules.length === 0 ? (
                <div className="empty-state">
                  <span aria-hidden="true">✳</span>
                  <strong>Your first rule starts here</strong>
                  <p>Add a rule above, or choose a starter guide.</p>
                </div>
              ) : (
                <ol className="rules">
                  {project.rules.map((rule, index) => (
                    <li className={`rule-item ${editingRuleId === rule.id ? 'rule-editing' : ''}`} key={rule.id}>
                      <span className="rule-number">{String(index + 1).padStart(2, '0')}</span>
                      <div className="rule-summary">
                        <strong>{rule.title}</strong>
                        <p>{rule.instruction}</p>
                      </div>
                      <div className="rule-actions">
                        <button type="button" aria-label={`Move ${rule.title} up`} disabled={index === 0} onClick={() => moveRule(index, -1)}>↑</button>
                        <button type="button" aria-label={`Move ${rule.title} down`} disabled={index === project.rules.length - 1} onClick={() => moveRule(index, 1)}>↓</button>
                        <button type="button" aria-label={`Edit ${rule.title}`} onClick={() => editRule(rule)}>Edit</button>
                        <button type="button" aria-label={`Delete ${rule.title}`} onClick={() => deleteRule(rule.id)}>×</button>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>

          <aside className="preview-column">
            <section className="format-panel panel">
              <div className="preview-top">
                <div>
                  <span className="step-label">03 / CHOOSE YOUR DESTINATION</span>
                  <h3>Where will you use it?</h3>
                </div>
              </div>
              <label className="field format-select">
                <span>OUTPUT FORMAT</span>
                <select value={formatId} onChange={(event) => setFormatId(event.target.value)}>
                  {formats.map((format) => <option value={format.id} key={format.id}>{format.name}</option>)}
                </select>
              </label>
              <p className="format-help">{selectedFormat.help}</p>
              {formatId === 'copilot-scoped' && (
                <label className="field scoped-pattern">
                  <span>Apply to file pattern</span>
                  <input
                    type="text"
                    value={copilotApplyTo}
                    onChange={(event) => setCopilotApplyTo(event.target.value)}
                    aria-describedby="copilot-pattern-help"
                    placeholder="**/*.ts"
                  />
                  <small id="copilot-pattern-help">
                    Glob is relative to the workspace root. Example: <code>src/**/*.py</code>.
                    {missingCopilotPattern && ' Enter a pattern to enable copy and download.'}
                  </small>
                </label>
              )}
              <div className="filename"><span className="file-icon">{selectedFormat.renderer === 'chatgpt-custom' ? 'TXT' : 'MD'}</span><code>{getDownloadFilename(project, formatId)}</code></div>
              {['copilot', 'copilot-scoped', 'copilot-prompt', 'agents-md', 'claude-code', 'cursor', 'windsurf', 'gemini-cli'].includes(formatId) && <p className="format-path">Save to <code>{selectedFormat.path}</code></p>}
            </section>

            <section className="preview-panel panel">
              <div className="preview-toolbar">
                <div><span className="live-dot" />LIVE PREVIEW</div>
                <button className="copy-button" type="button" disabled={exportDisabled} onClick={copyMarkdown}>{copied ? 'Copied ✓' : 'Copy text'}</button>
              </div>
              <div className={`length-indicator ${overCharacterLimit ? 'length-over' : ''}`} aria-live="polite">
                <span>
                  {selectedFormat.maxCharacters === undefined
                    ? `${outputCharacters.toLocaleString()} characters · no published hard cap`
                    : `${outputCharacters.toLocaleString()} / ${selectedFormat.maxCharacters.toLocaleString()} characters · ${selectedFormat.limitLabel}`}
                </span>
                {overCharacterLimit && <strong>Shorten by {Math.max(0, outputCharacters - (selectedFormat.maxCharacters ?? outputCharacters)).toLocaleString()} characters to copy or download.</strong>}
              </div>
              <pre className="markdown-preview">{markdown || 'Your instruction preview will appear here.'}</pre>
              <div className="preview-footer">
                <span>{project.rules.length} {project.rules.length === 1 ? 'rule' : 'rules'} · {selectedFormat.renderer === 'chatgpt-custom' ? 'Plain text' : 'Markdown'}</span>
                <button className="button button-primary button-wide" type="button" disabled={exportDisabled} onClick={exportMarkdown}>{overCharacterLimit ? 'Shorten to download' : missingCopilotPattern ? 'Enter a file pattern' : 'Download file'} <span aria-hidden="true">↓</span></button>
              </div>
            </section>

            <div className="privacy-note">
              <span aria-hidden="true">◈</span>
              <p><strong>Your work stays on this device.</strong> No account, no uploads. Export a project backup to move it to another browser.</p>
            </div>
            <div className="project-tools">
              <button type="button" onClick={openProjectPicker}>Restore project from backup</button>
              <input ref={importRef} className="visually-hidden" type="file" accept="application/json,.json" onChange={(event) => void importProject(event.target.files?.[0])} />
              <button type="button" className="reset-button" onClick={() => {
                if (hasProjectEdits(project)) {
                  setConfirmStartBlank(true)
                } else {
                  startBlank()
                }
              }}>Start blank</button>
            </div>
            <p className="import-help">Restore or move a project using its <code>.json</code> backup from “Export project”. Instruction <code>.md</code> files are for your AI tool and can’t be imported here.</p>
            {importMessage && <p aria-live="polite" className={`import-message ${importMessage.startsWith('Imported ') ? 'import-success' : 'import-error'}`}>{importMessage}</p>}
          </aside>
        </section>

        <section className="seo-guide" aria-labelledby="guide-heading">
          <div className="seo-guide-intro">
            <span className="step-label">A SIMPLE WAY TO GET STARTED</span>
            <h2 id="guide-heading">What is an AI instruction generator?</h2>
            <p>
              An AI instruction generator helps you write the guidance you want an AI assistant to follow.
              AgentForge gives you editable starter examples, lets you add your own rules, and creates a
              destination-specific output you can copy or use with a supported AI assistant.
            </p>
          </div>
          <div className="seo-faq">
            <h3>Common questions</h3>
            <details>
              <summary>How do I write useful instructions for an AI assistant?</summary>
              <p>Describe the task, your preferences, and any important limits in plain language. Keep each rule specific, add examples when they clarify what you mean, and review the exported file in its destination tool.</p>
            </details>
            <details>
              <summary>Which AI tools can I use the exported instructions with?</summary>
              <p>AgentForge provides repository-wide and file-pattern-scoped GitHub Copilot instructions, an <code>AGENTS.md</code> for compatible coding agents, <code>CLAUDE.md</code> for Claude Code, project rules for Cursor and Windsurf, and <code>GEMINI.md</code> for Gemini CLI. The VS Code prompt-file export is for the legacy Local harness only, not the Copilot harness. For ChatGPT Projects and Gemini Gems, copy the generated text into the product’s instruction field. Portable Markdown can be adapted for other tools.</p>
            </details>
            <details>
              <summary>Are my instructions uploaded or saved to an account?</summary>
              <p>No account is required. Your current project is saved in this browser’s local storage; it is not uploaded to AgentForge. Export a JSON project backup to move it to another browser or device.</p>
            </details>
            <details>
              <summary>Does an instruction file guarantee that an AI will follow every rule?</summary>
              <p>No. Instruction support and behavior vary between AI products and models. Review the destination tool’s guidance and test your instructions with the tasks you care about.</p>
            </details>
          </div>
        </section>
      </main>
      <footer className="footer">
        <span>AGENTFORGE <span className="brand-period">·</span> A calmer way to write agent instructions</span>
        <span>Instructions are suggestions for your AI tool, not a guarantee of its behavior.</span>
      </footer>
      {pendingTemplateId && (
        <div className="dialog-backdrop" onClick={() => setPendingTemplateId(null)}>
          <section
            aria-labelledby="replace-template-title"
            aria-describedby="replace-template-description"
            aria-modal="true"
            className="confirm-dialog"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <span className="dialog-icon" aria-hidden="true">↻</span>
            <p className="step-label">CHANGE STARTER GUIDE</p>
            <h2 id="replace-template-title">Replace your current rules?</h2>
            <p id="replace-template-description">
              You’ve edited this project. Choosing a new guide will replace its rules and project name. You can export a backup first if you want to keep them.
            </p>
            <div className="dialog-actions">
              <button className="button button-quiet" onClick={() => setPendingTemplateId(null)} ref={cancelTemplateRef} type="button">Keep editing</button>
              <button className="button button-primary" onClick={() => applyTemplate(pendingTemplateId)} type="button">Replace guide</button>
            </div>
          </section>
        </div>
      )}
      {confirmStartBlank && (
        <div className="dialog-backdrop" onClick={() => setConfirmStartBlank(false)}>
          <section
            aria-labelledby="start-blank-title"
            aria-describedby="start-blank-description"
            aria-modal="true"
            className="confirm-dialog"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <span className="dialog-icon" aria-hidden="true">↻</span>
            <p className="step-label">START A NEW PROJECT</p>
            <h2 id="start-blank-title">Clear this project?</h2>
            <p id="start-blank-description">
              Your current project has changes. Starting blank will remove its rules and project name from this browser. Export a project backup first if you want to keep them.
            </p>
            <div className="dialog-actions">
              <button className="button button-quiet" onClick={() => setConfirmStartBlank(false)} ref={cancelStartBlankRef} type="button">Keep editing</button>
              <button className="button button-primary" onClick={startBlank} type="button">Start blank</button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

export default App
