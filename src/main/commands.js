// Ne pas réactiver de commandes obsolètes lors de l'import d'un ancien profil.
export function cleanSettings(settings) {
  delete settings.license
  delete settings.licensed
  settings.commands = Array.isArray(settings.commands)
    ? settings.commands.filter(command => command?.action && command.action.type !== 'script')
    : []
  return settings
}

// Limite les raccourcis à une touche avec modificateurs, sans séquences de frappe.
export function isShortcut(value) {
  return typeof value === 'string' && /^[+^%]{0,3}(?:[^\s+^%~(){}[\]]|\{(?:F\d{1,2}|ENTER|ESC|SPACE|TAB|BACKSPACE|DELETE|UP|DOWN|LEFT|RIGHT|HOME|END|PGUP|PGDN|INSERT|[+^%~(){}[\]])\})$/iu.test(value)
}

// Ne pas contourner le retrait des scripts via les associations de fichiers Windows.
export function canOpenPath(value) {
  return typeof value === 'string' && /\.(exe|pdf|txt|md|png|jpe?g|gif|webp|mp3|wav|flac|mp4|mkv|avi|docx|xlsx|pptx|odt|ods)$/i.test(value)
}
