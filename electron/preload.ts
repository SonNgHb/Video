import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electron', {
    importVideo: () => ipcRenderer.invoke('import-video'),
    getVideos: () => ipcRenderer.invoke('get-videos'),
    renameVideo: (id: string, title: string) =>
        ipcRenderer.invoke('rename-video', { id, title }),
    deleteVideo: (id: string, deleteFile: boolean) =>
        ipcRenderer.invoke('delete-video', { id, deleteFile }),
    saveRecordedVideo: (buffer: ArrayBuffer, filename: string, orderCode?: string) =>
        ipcRenderer.invoke('save-recorded-video', { buffer, filename, orderCode }),
    openDataFolder: () => ipcRenderer.invoke('open-data-folder'),
    version: process.versions.electron,
})
