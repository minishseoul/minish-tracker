function updateTabTheme() {
  const tab = document.querySelector('.view-tab.active')?.dataset.view || 'tracker'
  document.body.dataset.activeTab = tab
}
document.querySelectorAll('.view-tab').forEach(button => button.addEventListener('click', () => {
  // The existing app owns view selection; run after its click handler.
  queueMicrotask(() => {
    updateTabTheme()
    if (window.matchMedia('(max-width: 760px)').matches) window.scrollTo(0, 0)
  })
}))
updateTabTheme()
