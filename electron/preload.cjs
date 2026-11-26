const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('riot', {
  getProfile: (riotId, platform) => ipcRenderer.invoke('riot:profile', riotId, platform),
  getMatches: (puuid, platform, start, count) =>
    ipcRenderer.invoke('riot:matches', puuid, platform, start, count),
});
