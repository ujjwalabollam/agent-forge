import { useEffect, useRef, useState } from 'react'
import './App.css'
import type { Rule } from './Rule';
function App() {
  const [formData, setFormData] = useState({
    title: '', doNot: '', pattern: '', antiPattern: ''
  });
  const [rules, setRules] = useState<Rule[]>([]);
  const [copied, setCopied] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [pendingDeleteRuleId, setPendingDeleteRuleId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const markdown = generateMarkdown(rules);

  function SaveRule(e:any){
    e.preventDefault();
    const rule = {
      id: editingRuleId !== null ? editingRuleId : (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`),
      title: formData.title,
      doNot: formData.doNot,
      pattern: formData.pattern,
      antiPattern: formData.antiPattern
    };
    if(editingRuleId !== null){
      setRules(prev => (
        prev.map(r => r.id === editingRuleId ? {...r, ...rule} : r))
      )
      setEditingRuleId(null);
    } else {    
      setRules([...rules, rule]);
    }
    setFormData({ title: '', doNot: '', pattern: '', antiPattern: '' });
  }

  function generateMarkdown(rules: Rule[]): string {
    return rules.map((rule, index) => 
      `## Rule ${index+1}: ${rule.title}
**DO NOT** ${rule.doNot}

**Correct:**
\`\`\`
${rule.pattern}
\`\`\`

**Anti-pattern:**
\`\`\`
${rule.antiPattern}
\`\`\`

---`
    ).join('\n\n');
  }

  async function copyToClipboard(text: string){
    try{
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMsg("Copy failed, try after few seconds");
      setTimeout(() => setErrorMsg(""), 2000);
    }
  }

  function editRule(id:string){
    const rule = rules.find(rule => rule.id === id);
    if (rule) {
      setFormData({
        title: rule.title,
        doNot: rule.doNot,
        pattern: rule.pattern,
        antiPattern: rule.antiPattern
      });
      setEditingRuleId(rule.id);
    }
  }

  function discardEdit(){
    setFormData({ title: '', doNot: '', pattern: '', antiPattern: '' });
    setEditingRuleId(null);
  }

  function toggleMenu(id: string){
    setOpenMenuId(prev => (prev === id ? null : id));
  }

  function closeMenu(){
    setOpenMenuId(null);
  }

  function opendeletePopup(id: string){
    setPendingDeleteRuleId(id);
  }
  function deleteRule(id: string){
    if(!id) return;
    setRules(prev => prev.filter(rule => rule.id !== id));
  }

  useEffect(() => {
    function handleClickOutside() {
      setOpenMenuId(null);
    }
    function handleKeyDown(e: KeyboardEvent) {
      if(e.key === 'Escape'){
        setOpenMenuId(null);
        setPendingDeleteRuleId(null);
      }
    }
    document.addEventListener('click', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('click', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    }
  }, []);

  function downloadMarkdown(){
    if(!markdown.trim()) return;
    const blob = new Blob([markdown], {type: 'text/markdown;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href= url;
    link.download = 'agent.md';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }


  return (
    <div className='h-screen w-full flex flex-col bg-black text-white'>
        <nav className="flex justify-between items-center p-4">
          <h1 className="text-xl font-bold">AgentForge</h1>
          <button onClick={downloadMarkdown} disabled={!rules.length} className="bg-amber-600 text-white py-1 px-4 rounded cursor-pointer hover:bg-amber-700">
            Export
          </button>
        </nav>
          <div className='p-4 mx-auto flex flex-col items-center'>
            <h4 className='text-lg'>Build AI coding agent instructions visually</h4>
          </div>
          <div className='flex flex-1 m-6'>
            <aside className='w-1/3 bg-gray-900 p-6 rounded'>
                <div>
                    <form onSubmit={(e) => SaveRule(e)}>
                      <div>
                        <label>Rule Title</label>
                        <input type='text' value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})}/>
                      </div>
                       <div>
                        <label>Do Not Pattern</label>
                        <input type='text' value={formData.doNot} onChange={(e) => setFormData({...formData, doNot: e.target.value})}/>
                      </div>
                       <div>
                        <label>Correct Pattern</label>
                        <textarea value={formData.pattern} onChange={(e) => setFormData({...formData, pattern: e.target.value})}></textarea>
                      </div>
                       <div>
                        <label>Anti Pattern</label>
                        <textarea value={formData.antiPattern} onChange={(e) => setFormData({...formData, antiPattern: e.target.value})}></textarea>
                      </div>
                      <button type='submit' className="w-full bg-amber-600 text-white py-1 px-4 rounded cursor-pointer hover:bg-amber-700 mt-4">{editingRuleId ? 'Update Rule' : 'Save Rule'}</button>
                      {editingRuleId ? <button type="button" onClick={() => {discardEdit()}} className="w-full bg-amber-600 text-white py-1 px-4 rounded cursor-pointer hover:bg-amber-700 mt-4">Discard changes</button> : ''}
                    </form>
                  </div>
            </aside>
            <main className='flex-1 p-3 bg-gray-200 text-black'>
              <div className='flex justify-between my-3'>
                <h4 className='text-lg'>Live Markdown</h4>
                <div>
                  <button className="bg-amber-600 text-white py-1 px-4 rounded cursor-pointer hover:bg-amber-700" onClick={() => copyToClipboard(markdown)}>{copied ? 'Copied' : 'Copy'}</button>
                  {errorMsg ? <div className='text-red-600 text-sm text-center'>{errorMsg}</div> : ''}
                </div>
              </div>
              <div className='rules'>
                {rules.map((rule, index) => 
                  <div className='bg-gray-100 p-4 m-4 main relative' key={rule.id}>
                    {/* <button className='edit bg-amber-600 text-white px-2 py-1 rounded' onClick={() => editRule(rule.id)}>Edit</button> */}
                    <button type="button"
                      onClick={(e) => { e.stopPropagation(); toggleMenu(rule.id); }}
                      className="actions rounded hover:bg-gray-300"
                      aria-label="Open actions">⋮</button>
                      {openMenuId === rule.id && (
                        <div className="absolute right-0 mt-2 w-32 bg-white border rounded shadow z-10" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => { editRule(rule.id); closeMenu(); }}
                            className="block w-full text-left px-3 py-2 hover:bg-gray-100"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => { opendeletePopup(rule.id); closeMenu(); }}
                            className="block w-full text-left px-3 py-2 hover:bg-gray-100 text-red-600"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    <pre>
                    {
`## Rule ${index+1}: ${rule.title}

**DO NOT** ${rule.doNot}

**Correct:**
\`\`\`
${rule.pattern}
\`\`\`

**Anti-pattern:**
\`\`\`
${rule.antiPattern}
\`\`\`

---
                    `}
                    </pre>
                  </div>
                )}
              </div>
            </main>
          </div>
          {pendingDeleteRuleId && (() => {
            const ruleToDelete = rules.find(r => r.id === pendingDeleteRuleId);
            return (
              <div>
                <div className="fixed inset-0 bg-black/50 z-40" onClick={() => setPendingDeleteRuleId(null)}></div>
                <div className='overlay'>
                  <div className='bg-white text-black p-4'>
                    <div className='text-xs text-gray-800'>This cannot be undone</div>
                    <div>Do you want to delete rule <b>{ruleToDelete?.title}</b>?</div>
                    <div className='flex gap-3 justify-center'>
                      <button className="bg-amber-600 text-white py-1 px-4 rounded cursor-pointer hover:bg-amber-700 mt-4" onClick={() => { deleteRule(pendingDeleteRuleId); setPendingDeleteRuleId(null); }}>Delete</button>
                      <button type="button" className="bg-black text-white py-1 px-4 rounded cursor-pointer hover:bg-gray-700 mt-4" onClick={() => setPendingDeleteRuleId(null)}>Cancel</button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
    </div>
  )
}

export default App
