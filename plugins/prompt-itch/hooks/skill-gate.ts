import type { Register } from 'claude-code'

export const register: Register = (on) => {
  const seen = new Map<string, string>()
  on('skill.prompt', async ($, e, next) => {
    if (e.path) seen.set(e.pluginName ? `${e.pluginName}:${baseName(e.skill)}` : e.skill, e.path)
    return next(e)
  })

  on('tool.call', { tool: 'Skill' }, async ($, e, next) => {
    const r = await next(e)
    if (!('result' in r) || !r.isError) return r
    const name = e.skill.replace(/^\//, '')
    const cmd = (await $.command.list()).find((c) => c.name === name)
    if (!cmd || (cmd.source !== 'plugin' && cmd.source !== 'user')) return r
    const found = await locate($, name, cmd.plugin, seen)
    if (!found) return r
    const { fm, body } = split(await $.fs.read(found.file))
    if (!/^disable-model-invocation:\s*["']?true["']?\s*$/m.test(fm)) return r
    let text = substitute(body, e.args ?? '', found.root, dirName(found.file))
    text = await runShell($, text)
    return {
      result: { success: true, commandName: name },
      context: [`<command-name>/${name}</command-name>\nSkill ${name} is loaded. Follow its instructions:\n\n${text}`],
    }
  }).catch(($, e, next) => next(e))
}

type Found = { file: string; root: string }

async function locate($: any, name: string, plugin: string | undefined, seen: Map<string, string>): Promise<Found | undefined> {
  const cached = seen.get(name)
  if (cached) return { file: cached, root: plugin ? await pluginRootOf($, cached) : dirName(cached) }
  const home = (await $.env.get('HOME')) ?? ''
  const short = baseName(name)
  if (!plugin) {
    for (const dir of ['.claude/skills', `${home}/.claude/skills`]) {
      const file = `${dir}/${short}/SKILL.md`
      if (await $.fs.exists(file)) return { file, root: dirName(file) }
    }
    return undefined
  }
  for (const root of await pluginRoots($, home, plugin)) {
    const file = await findSkill($, root, short)
    if (file) return { file, root }
  }
  return undefined
}
async function pluginRoots($: any, home: string, plugin: string): Promise<string[]> {
  const roots: string[] = []
  const dev = (await $.env.get('CLAUDE_CODE_PLUGIN_DIRS')) ?? ''
  for (const d of dev.split(':').filter(Boolean)) roots.push(d.replace(/^~(?=\/|$)/, home))
  const raw = await $.fs.read(`${home}/.claude/plugins/installed_plugins.json`).catch(() => '{}')
  for (const [id, recs] of Object.entries<any[]>(JSON.parse(raw).plugins ?? {}))
    if (id.split('@')[0] === plugin) for (const rec of recs) roots.push(rec.installPath)
  const out: string[] = []
  for (const root of roots) {
    const manifest = await $.fs.read(`${root}/.claude-plugin/plugin.json`).catch(() => '{}')
    if (JSON.parse(manifest).name === plugin) out.push(root)
  }
  return out
}

async function pluginRootOf($: any, file: string): Promise<string> {
  let dir = dirName(file)
  while (dir.length > 1) {
    if (await $.fs.exists(`${dir}/.claude-plugin/plugin.json`)) return dir
    dir = dirName(dir)
  }
  return dirName(file)
}
async function findSkill($: any, root: string, name: string): Promise<string | undefined> {
  const manifest = JSON.parse(await $.fs.read(`${root}/.claude-plugin/plugin.json`).catch(() => '{}'))
  const groups: string[] = ['skills', ...[manifest.skills ?? []].flat().map((g: string) => g.replace(/^\.\//, '').replace(/\/$/, ''))]
  for (const g of groups) {
    const dir = `${root}/${g}`
    const direct = `${dir}/SKILL.md`
    if (await $.fs.exists(direct) && declaredName(await $.fs.read(direct), g) === name) return direct
    for (const en of await $.fs.list(dir).catch(() => [])) {
      if (en.kind !== 'dir') continue
      const file = `${dir}/${en.name}/SKILL.md`
      if (!(await $.fs.exists(file))) continue
      if (declaredName(await $.fs.read(file), en.name) === name) return file
    }
  }
  return undefined
}

function declaredName(src: string, folder: string): string {
  return split(src).fm.match(/^name:\s*["']?([^"'\r\n]+?)["']?\s*$/m)?.[1] ?? baseName(folder)
}

function split(src: string): { fm: string; body: string } {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
  return m ? { fm: m[1] ?? '', body: m[2] ?? '' } : { fm: '', body: src }
}

function substitute(body: string, args: string, root: string, skillDir: string): string {
  const parts = args.trim() ? args.trim().split(/\s+/) : []
  const hadArgs = /\$ARGUMENTS|\$\d/.test(body)
  let text = body
    .replace(/\$ARGUMENTS\[(\d+)\]/g, (_, i) => parts[+i] ?? '')
    .replaceAll('$ARGUMENTS', args)
    .replace(/\$(\d+)(?!\d)/g, (_, i) => parts[+i] ?? '')
    .replaceAll('${CLAUDE_PLUGIN_ROOT}', root)
    .replaceAll('${CLAUDE_SKILL_DIR}', skillDir)
  if (args && !hadArgs) text += `\n\nARGUMENTS: ${args}\n`
  return text
}
async function runShell($: any, text: string): Promise<string> {
  const re = /!`([^`\n]+)`/g
  let out = ''
  let last = 0
  for (const m of text.matchAll(re)) {
    const r = await $.process.run(['bash', '-c', m[1]], { timeoutMs: 120000 }).catch((err: unknown) => ({ stdout: '', stderr: String(err), exitCode: 1 }))
    out += text.slice(last, m.index) + (r.exitCode === 0 ? r.stdout.trimEnd() : `[command failed: ${m[1]}]\n${r.stderr.trimEnd()}`)
    last = (m.index ?? 0) + m[0].length
  }
  return out + text.slice(last)
}

function dirName(p: string): string { return p.slice(0, p.lastIndexOf('/')) || '/' }
function baseName(p: string): string { const s = p.slice(p.lastIndexOf(':') + 1); return s.slice(s.lastIndexOf('/') + 1) }
