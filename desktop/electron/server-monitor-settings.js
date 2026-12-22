document.getElementById('settings').addEventListener('submit', async (event) => {
  event.preventDefault();
  const result = await window.monitorSettings.save({
    kind: document.getElementById('kind').value,
    url: document.getElementById('url').value,
    key: document.getElementById('key').value,
  });
  document.getElementById('error').textContent = result.error || '';
});
