// Dia/noite antes da primeira pintura, para a tela não piscar.
(() => {
  let salvo = null;
  try { salvo = localStorage.getItem('tema'); } catch { /* sem armazenamento */ }
  document.documentElement.dataset.tema = salvo || (matchMedia('(prefers-color-scheme: dark)').matches ? 'noite' : 'dia');
})();
