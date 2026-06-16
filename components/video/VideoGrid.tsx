'use client'

import { Video } from '@/lib/videoUtils'
import VideoCard from './VideoCard'

interface Props {
  videos: Video[]
  search: string
  onPlay: (video: Video) => void
  onRename: (video: Video) => void
  onDelete: (video: Video) => void
}

export default function VideoGrid({ videos, search, onPlay, onRename, onDelete }: Props) {
  if (videos.length === 0) {
    return (
      <div
        style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', minHeight: 320, color: '#374151', gap: 16,
        }}
      >
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="1.5">
          <rect x="2" y="2" width="20" height="20" rx="3" />
          <path d="M10 8l6 4-6 4V8z" />
        </svg>
        <div style={{ fontSize: 18, fontWeight: 600, color: '#4b5563' }}>
          {search ? 'Không tìm thấy video nào' : 'Chưa có video nào'}
        </div>
        <div style={{ fontSize: 13, color: '#374151' }}>
          {search ? 'Thử tìm kiếm khác' : 'Import hoặc quay video để bắt đầu'}
        </div>
      </div>
    )
  }

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
        gap: 20,
      }}
    >
      {videos.map(video => (
        <VideoCard
          key={video.id}
          video={video}
          onClick={() => onPlay(video)}
          onRename={() => onRename(video)}
          onDelete={() => onDelete(video)}
        />
      ))}
    </div>
  )
}
