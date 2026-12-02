/* Muse for Chrome and Edge: clicking the toolbar button opens Muse in the side panel, next to the page you are working on. */
const panelOnClick = () => { try { chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {}); } catch (e) {} };
chrome.runtime.onInstalled.addListener(panelOnClick);
chrome.runtime.onStartup.addListener(panelOnClick);
panelOnClick();
