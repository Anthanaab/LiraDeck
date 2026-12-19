// Recherche web via Tavily (API pensée pour les LLM : résultats propres + une
// réponse synthétique). Niveau gratuit généreux. Clé sur tavily.com.

export async function tavilySearch(query, { apiKey, maxResults = 5 } = {}) {
  if (!apiKey) throw new Error('Clé API Tavily manquante.')
  if (!query || !query.trim()) throw new Error('Requête vide.')
  const res = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      max_results: Math.min(Math.max(Number(maxResults) || 5, 1), 10),
      search_depth: 'basic',
      include_answer: true
    })
  })
  if (!res.ok) {
    throw new Error(`Erreur ${res.status} : ${await res.text().catch(() => res.statusText)}`)
  }
  const json = await res.json()
  return {
    answer: json.answer || '',
    results: (json.results || []).map((r) => ({
      title: r.title,
      url: r.url,
      content: (r.content || '').slice(0, 600)
    }))
  }
}
