(() => {
  const languages = {
  "as":["অসমীয়া","asm_Beng"],
  "bn":["বাংলা","ben_Beng"],
  "brx":["बड़ो","brx_Deva"],
  "doi":["डोगरी","doi_Deva"],
  "gu":["ગુજરાતી","guj_Gujr"],
  "hi":["हिन्दी","hin_Deva"],
  "kn":["ಕನ್ನಡ","kan_Knda"],
  "ks":["کٲشُر","kas_Arab"],
  "kok":["कोंकणी","gom_Deva"],
  "mai":["मैथिली","mai_Deva"],
  "ml":["മലയാളം","mal_Mlym"],
  "mni":["ꯃꯤꯇꯩꯂꯣꯟ","mni_Mtei"],
  "mr":["मराठी","mar_Deva"],
  "ne":["नेपाली","npi_Deva"],
  "or":["ଓଡ଼ିଆ","ory_Orya"],
  "pa":["ਪੰਜਾਬੀ","pan_Guru"],
  "sa":["संस्कृतम्","san_Deva"],
  "sat":["ᱥᱟᱱᱛᱟᱲᱤ","sat_Olck"],
  "sd":["سنڌي","snd_Arab"],
  "ta":["தமிழ்","tam_Taml"],
  "te":["తెలుగు","tel_Telu"],
  "ur":["اردو","urd_Arab"]
}

  const picker = document.getElementById('language')
  window.addEventListener('load', () => {
    const fonts = document.createElement('link')
    fonts.rel = 'stylesheet'
    fonts.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+Meetei+Mayek&family=Noto+Sans+Ol+Chiki&display=swap'
    document.head.append(fonts)
  })
  const names = new Intl.DisplayNames(['en'], {type:'language'})
  for (const [code, [label]] of Object.entries(languages)) {
    const english = names.of(code)
    const option = new Option(`${label} · ${english}`, code)
    option.lang = code
    option.dir = 'auto'
    picker.add(option)
  }
  const url = new URL(location.href)
  let saved
  try { saved = localStorage.getItem('atlas-language') } catch {}
  const requested = url.searchParams.get('lang') || saved
  const lang = Object.hasOwn(languages, requested) ? requested : 'en'
  picker.value = lang
  picker.onchange = () => {
    url.searchParams.set('lang', picker.value)
    location.assign(url)
  }
  try { localStorage.setItem('atlas-language', lang) } catch {}
  if (lang === 'en') return

  async function dictionary(file) {
    const response = await fetch(`i18n/${file}.json`)
    if (!response.ok) throw Error(response.status)
    return response.json()
  }
  async function apply() {
    const archive = location.pathname.match(/edition-(\d{4}-\d{2}-\d{2})\.html$/)
    const [words, savedEdition] = await Promise.all([dictionary(lang),archive && dictionary(archive[1])])
    if (savedEdition) Object.assign(words, savedEdition[lang])
    const t = key => Object.hasOwn(words, key) ? words[key] : key
    function translate(text) {
      return text.split(/([·↗↓♡:—|]|\s\/\s)/u).map(part => {
        const key = part.trim()
        return key ? part.replace(key, () => t(key)) : part
      }).join('')
    }
    function localize(root) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      while (walker.nextNode()) {
        const node = walker.currentNode
        if (!node.parentElement.closest('script,style,svg,#language')) node.data = translate(node.data)
      }
      for (const attr of ['placeholder','aria-label']) {
        for (const el of root.querySelectorAll(`[${attr}]`)) el.setAttribute(attr, t(el.getAttribute(attr)))
      }
    }
    document.documentElement.lang = lang
    document.documentElement.dir = languages[lang][1].endsWith('_Arab') ? 'rtl' : 'ltr'
    document.title = translate(document.title)
    localize(document.body)
    document.querySelectorAll('a[href]').forEach(a => {
      if (a.origin === location.origin && !a.pathname.endsWith('.xml')) {
        const dest = new URL(a.href)
        dest.searchParams.set('lang',lang)
        a.href = dest
      }
    })
    document.getElementById('translation').textContent = t('Machine translation')
    window.atlas = {localize, t}
  }
  apply().catch(() => {
    document.getElementById('translation').textContent = 'Translation unavailable. Showing English.'
  })
})()
