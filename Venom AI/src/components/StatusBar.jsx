export default function StatusBar({ status, model }) {
    const statusText = {
        idle: 'ACTIVE',
        thinking: 'PROCESSING',
        listening: 'LISTENING',
        speaking: 'SPEAKING',
    }[status] || 'ACTIVE'

    return (
        <div style={s.bar}>
            <span style={s.hint}>CTRL+ALT+V TOGGLE · MIC FOR VOICE</span>
            <span style={s.right}>
                <span style={{ ...s.dot, background: status === 'idle' ? '#777' : '#aaa' }} />
                {statusText} · {model}
            </span>
        </div>
    )
}

const s = {
    bar: {
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '5px 16px 8px', background: '#141414',
        borderTop: '1px solid #333', flexShrink: 0,
        fontFamily: "'Courier New', monospace",
    },
    hint: { fontSize: 9, color: '#666', letterSpacing: 1 },
    right: { fontSize: 9, color: '#777', letterSpacing: 1, display: 'flex', alignItems: 'center', gap: 5 },
    dot: { display: 'inline-block', width: 5, height: 5, borderRadius: '50%', transition: 'background 0.3s' },
}