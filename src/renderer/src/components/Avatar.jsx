// Avatar rond : affiche l'image si fournie, sinon une initiale sur fond coloré.
// onClick (optionnel) rend l'avatar cliquable (ex. agrandir l'image).
export default function Avatar({ src, name = '', size = 36, accent = 'accent', onClick }) {
  const dim = { width: size, height: size }
  const ring =
    accent === 'accent'
      ? 'bg-lira-accent/15 text-lira-accent'
      : 'bg-lira-accent2/15 text-lira-accent2'
  const clickable = onClick ? 'cursor-pointer transition-transform hover:scale-105' : ''

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        style={dim}
        onClick={onClick}
        className={`flex-shrink-0 rounded-full object-cover ${clickable}`}
      />
    )
  }

  const initial = (name.trim()[0] || '?').toUpperCase()
  return (
    <div
      style={{ ...dim, fontSize: size * 0.42 }}
      className={`flex flex-shrink-0 items-center justify-center rounded-full font-semibold ${ring}`}
    >
      {initial}
    </div>
  )
}
