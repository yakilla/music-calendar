import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { App } from './App'
import { TABS } from './tabs'

describe('вкладки', () => {
  it('идут в порядке из ТЗ', () => {
    expect(TABS.map((tab) => tab.title)).toEqual(['Календарь', 'Ученики', 'Настройки'])
  })

  it('первым открывается календарь', () => {
    expect(renderToStaticMarkup(<App />)).toContain('<h1>Календарь</h1>')
  })

  it.each(TABS)('вкладка «$title» показывает свой экран и выделена одна', ({ id, title }) => {
    const html = renderToStaticMarkup(<App initialTab={id} />)
    expect(html).toContain(`<h1>${title}</h1>`)
    expect(html.match(/<h1>/g)).toHaveLength(1)
    expect(html.match(/aria-current="page"/g)).toHaveLength(1)
  })
})
