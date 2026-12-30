// Boards that were already open when Inkulator was installed or updated get connected at once, so nobody has to reload.
const HOSTS = chrome.runtime.getManifest().host_permissions;
chrome.runtime.onInstalled.addListener(async () => {
  for (const tab of await chrome.tabs.query({ url: HOSTS })) if (!tab.discarded) await chrome.scripting.executeScript({ target: { tabId: tab.id }, world: 'MAIN', files: ['boards.js'] }).catch(() => {});
});
