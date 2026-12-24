for (const button of document.querySelectorAll('[data-copy]')) {
  button.addEventListener('click', async () => {
    const status = button.closest('.install').querySelector('.copy-status');
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      status.textContent = 'Copied';
      document.dispatchEvent(new Event('install-copied'));
    } catch {
      status.textContent = 'Select the command to copy it.';
    }
  });
}
