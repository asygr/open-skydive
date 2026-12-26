// The main window owns the sheet. Never steal focus from another application.
const messages = {
  en: {
    title: 'Open Skydive v', update: 'Update and restart', later: 'Later', view: 'View release',
    install: 'Download and verify the update, then restart Open Skydive. Save your work first.',
    manual: 'This installation requires a manual update. Open the release page to download it.',
    deferred: 'Open Skydive is busy. Finish updating from Settings when you’re ready.',
    failed: 'Update failed. Check for updates again in Settings.',
  },
  zh: {
    title: '发现新版本 Open Skydive v', update: '更新并重启', later: '稍后', view: '查看新版本',
    install: '请先保存当前工作。下载并校验完成后，Open Skydive 将自动重启。',
    manual: '当前安装方式需要手动更新。可前往发布页下载安装包。',
    deferred: '应用正在使用中。请稍后在设置中完成更新。',
    failed: '更新失败，请在设置中重新检查更新。',
  },
  pt: {
    title: 'Nova versão do Open Skydive v', update: 'Atualizar e reiniciar', later: 'Mais tarde', view: 'Ver versão',
    install: 'Salve seu trabalho. O Open Skydive será reiniciado após baixar e verificar a atualização.',
    manual: 'Esta instalação exige uma atualização manual. Acesse a página de versões para baixar o instalador.',
    deferred: 'O Open Skydive está ocupado. Conclua a atualização nas configurações quando puder.',
    failed: 'Falha na atualização. Verifique se há atualizações nas configurações.',
  },
  es: {
    title: 'Nueva versión de Open Skydive v', update: 'Actualizar y reiniciar', later: 'Más tarde', view: 'Ver versión',
    install: 'Guarda tu trabajo. Open Skydive se reiniciará después de descargar y verificar la actualización.',
    manual: 'Esta instalación requiere una actualización manual. Visita la página de versiones para descargarla.',
    deferred: 'Open Skydive está ocupado. Termina la actualización en Ajustes cuando puedas.',
    failed: 'Error de actualización. Vuelve a buscar actualizaciones en Ajustes.',
  },
}

export function createUpdatePrompt({ status, language, available, show, apply }) {
  let pending = null
  let shown = ''
  let stopped = false

  function schedule(delay = 0) {
    const next = status()
    if (stopped || pending || !next.automaticOffer || shown === next.latestVersion) return
    pending = setTimeout(() => {
      pending = null
      void present().catch(() => {}) // The window may have closed while the sheet was open.
    }, delay)
    pending.unref?.()
  }

  let presenting = false
  async function present() {
    const next = status()
    if (stopped || presenting || !next.automaticOffer || shown === next.latestVersion) return
    if (!available()) return schedule(5000)
    presenting = true
    const lang = language()
    const copy = Object.hasOwn(messages, lang) ? messages[lang] : messages.en
    try {
      const { response } = await show({
        type: 'info',
        message: copy.title + next.latestVersion,
        detail: next.canDownload ? copy.install : copy.manual,
        buttons: [next.canDownload ? copy.update : copy.view, copy.later],
        defaultId: 0,
        cancelId: 1,
      })
      const current = status()
      if (stopped || !current.automaticOffer || current.offerId !== next.offerId) return
      shown = next.latestVersion
      if (response !== 0) return
      let result
      try {
        result = await apply()
      } catch {
        if (!stopped) await show({ type: 'warning', message: copy.failed })
        return
      }
      if (!stopped && result?.action === 'deferred') await show({ type: 'info', message: copy.deferred })
    } finally {
      presenting = false
      schedule(5000)
    }
  }

  return {
    schedule,
    dispose() {
      stopped = true
      clearTimeout(pending)
    },
  }
}
