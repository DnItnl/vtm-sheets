import MarkdownIt, { type Token } from 'markdown-it'

const parser = new MarkdownIt({ html: false, breaks: true })

export type Run = {
  text: string
  bold?: boolean
  italic?: boolean
  strike?: boolean
  code?: boolean
  href?: string
}
export type Block = {
  kind: 'text' | 'heading' | 'code' | 'rule' | 'table'
  runs: Run[]
  depth: number
  quote: boolean
  level: number
  marker?: string
  task?: { line: number; checked: boolean }
  table?: Run[][][]
}

function safeLink(token: Token, attr: string) {
  const href = token.attrGet(attr)
  return typeof href === 'string' && /^(https?:\/\/|mailto:)/i.test(href) ? href : undefined
}

// Both renderers consume text and explicit styles. Never insert imported HTML.
function inline(tokens: Token[]) {
  const runs: Run[] = []
  let bold = 0,
    italic = 0,
    strike = 0
  let href: string | undefined
  for (const token of tokens) {
    switch (token.type) {
      case 'strong_open':
        bold++
        break
      case 'strong_close':
        bold--
        break
      case 'em_open':
        italic++
        break
      case 'em_close':
        italic--
        break
      case 's_open':
        strike++
        break
      case 's_close':
        strike--
        break
      case 'link_open':
        href = safeLink(token, 'href')
        break
      case 'link_close':
        href = undefined
        break
      default: {
        const image = token.type === 'image'
        const text = token.type.endsWith('break') ? '\n' : token.content || (image ? '↗' : '')
        if (text)
          runs.push({
            text,
            bold: bold > 0,
            italic: italic > 0,
            strike: strike > 0,
            code: token.type === 'code_inline',
            href: image ? safeLink(token, 'src') : href,
          })
      }
    }
  }
  return runs
}

const taskPrefix = /^([\s>]*(?:[-+*]|\d+[.)])\s+\[)([ xX])\](?=\s|$)/

export function toggleTask(source: string, line: number) {
  const parts = source.split(/(\r\n?|\n)/)
  const i = line * 2
  if (parts[i] === undefined) return source
  parts[i] = parts[i].replace(
    taskPrefix,
    (_, prefix, flag) => prefix + (flag === ' ' ? 'x' : ' ') + ']',
  )
  return parts.join('')
}

export function parseNotes(source: string): Block[] {
  const lines = source.split(/\r\n?|\n/)
  const blocks: Block[] = []
  const lists: { next?: number }[] = []
  let quote = 0,
    level = 0
  let marker: string | undefined
  let table: Run[][][] | undefined
  for (const token of parser.parse(source, {})) {
    const base = { quote: quote > 0, depth: lists.length, level, marker }
    switch (token.type) {
      case 'blockquote_open':
        quote++
        break
      case 'blockquote_close':
        quote--
        break
      case 'heading_open':
        level = Number(token.tag.slice(1))
        break
      case 'heading_close':
        level = 0
        break
      case 'bullet_list_open':
        lists.push({})
        break
      case 'ordered_list_open':
        lists.push({ next: Number(token.attrGet('start') ?? 1) })
        break
      case 'bullet_list_close':
      case 'ordered_list_close':
        lists.pop()
        break
      case 'list_item_open': {
        const list = lists[lists.length - 1]
        marker = list.next === undefined ? '•' : list.next++ + '.'
        break
      }
      case 'list_item_close':
        marker = undefined
        break
      case 'table_open':
        table = []
        break
      case 'tr_open':
        table?.push([])
        break
      case 'table_close':
        blocks.push({ ...base, kind: 'table', runs: [], table })
        table = undefined
        marker = undefined
        break
      case 'fence':
      case 'code_block':
        blocks.push({ ...base, kind: 'code', runs: [{ text: token.content.replace(/\n$/, '') }] })
        marker = undefined
        break
      case 'hr':
        blocks.push({ ...base, kind: 'rule', runs: [] })
        marker = undefined
        break
      case 'inline': {
        const runs = inline(token.children ?? [])
        if (table) {
          table[table.length - 1].push(runs)
          break
        }
        const block: Block = { ...base, kind: level ? 'heading' : 'text', runs }
        const line = token.map?.[0]
        if (marker && line !== undefined && taskPrefix.test(lines[line])) {
          const match = /^\[([ xX])\][ \t]*/.exec(runs[0]?.text ?? '')
          if (match) {
            block.task = { line, checked: match[1] !== ' ' }
            runs[0].text = runs[0].text.slice(match[0].length)
          }
        }
        blocks.push(block)
        marker = undefined
      }
    }
  }
  return blocks
}
