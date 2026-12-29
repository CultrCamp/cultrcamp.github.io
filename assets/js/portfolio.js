document.querySelectorAll('[data-project-open]').forEach(button => {
  const dialog = document.getElementById(button.dataset.projectOpen);
  if (!dialog) return;

  button.addEventListener('click', () => {
    if (dialog.open) return;
    dialog.showModal();
    document.documentElement.classList.add('project-modal-open');
  });

  dialog.querySelector('[data-project-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('project-modal-open');
    button.focus({ preventScroll: true });
  });

  // Close only when both the press and release happen on the backdrop.
  const outside = event => {
    const rect = dialog.getBoundingClientRect();
    return event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom;
  };
  let pressedOutside = false;
  dialog.addEventListener('pointerdown', event => { pressedOutside = event.target === dialog && outside(event); });
  dialog.addEventListener('click', event => {
    if (pressedOutside && event.target === dialog && outside(event)) dialog.close();
    pressedOutside = false;
  });
});
