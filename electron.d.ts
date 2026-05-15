export {}

declare global {
  interface Window {
    electron: {
      importVideo: () => Promise<any>
      getVideos: () => Promise<any[]>
      deleteVideo: (id: string, deleteFile: boolean) => Promise<{ success: boolean; error?: string }>
      saveRecordedVideo: (buffer: ArrayBuffer, filename: string, orderCode?: string) => Promise<any>
      openDataFolder: () => Promise<string>
      version: string
    }
  }
}
