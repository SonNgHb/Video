'use client'

interface Props {
  search: string
  onSearchChange: (value: string) => void
}

export default function AppHeader({ search, onSearchChange }: Props) {
  return (
    <header
      style={{
        padding: '16px 32px',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        background: 'rgba(8,8,15,0.8)',
        backdropFilter: 'blur(20px)',
        position: 'sticky', top: 0, zIndex: 20,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}
    >
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div
          style={{
            width: 38, height: 38, borderRadius: 12,
            background: 'linear-gradient(135deg,#7c3aed,#a855f7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 4px 16px rgba(124,58,237,0.4)',
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
            <path d="M18 3a3 3 0 00-3 3v12a3 3 0 003 3 3 3 0 003-3 3 3 0 00-3-3H6a3 3 0 00-3 3 3 3 0 003 3 3 3 0 003-3V6a3 3 0 00-3-3 3 3 0 00-3 3 3 3 0 003 3h12a3 3 0 003-3 3 3 0 00-3-3z" />
          </svg>
        </div>
        <span style={{ fontSize: 20, fontWeight: 800, letterSpacing: -0.5 }}>Video Vault</span>
      </div>

      {/* Search bar */}
      <div
        style={{
          display: 'flex', alignItems: 'center', gap: 10,
          background: 'rgba(255,255,255,0.06)',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: 10, padding: '8px 14px', width: 260,
        }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" />
        </svg>
        <input
          id="search-videos"
          placeholder="Tìm theo tên hoặc code..."
          value={search}
          onChange={e => onSearchChange(e.target.value)}
          style={{
            background: 'none', border: 'none', outline: 'none',
            color: '#fff', fontSize: 13, width: '100%',
          }}
        />
      </div>
    </header>
  )
}
