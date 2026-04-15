// ── Command Handler — Phase 3 ─────────────────────────────────────────────
// Parses voice/text input and maps to system commands
// Voice output (speak) is used ONLY here in Phase 3

import { speak } from './speech.js'

const SITES = {
    google: 'google.com',
    youtube: 'youtube.com',
    github: 'github.com',
    gmail: 'mail.google.com',
    maps: 'maps.google.com',
    netflix: 'netflix.com',
    twitter: 'twitter.com',
    instagram: 'instagram.com',
    linkedin: 'linkedin.com',
    whatsapp: 'web.whatsapp.com',
    chatgpt: 'chatgpt.com',
    reddit: 'reddit.com',
}

const APPS = [
    'chrome', 'firefox', 'vscode', 'notepad', 'explorer',
    'spotify', 'discord', 'terminal', 'calculator', 'paint'
]

const FOLDERS = ['downloads', 'desktop', 'documents', 'pictures', 'music', 'venom']

// ── Parse command from voice input ─────────────────────────────────────────
export function parseCommand(text) {
    const t = text.toLowerCase().trim()

    // ── WAKE / SLEEP ─────────────────────────────────────────────
    if (/^(wake up|hey venom|venom wake)/.test(t))
        return { type: 'wake', payload: null, reply: 'VENOM online. Ready.' }

    if (/^(sleep|venom sleep|go to sleep)/.test(t))
        return { type: 'hide', payload: null, reply: 'Going dark. Goodbye.' }

    if (/^(exit|quit|shut down venom|goodbye venom)/.test(t))
        return { type: 'quit', payload: null, reply: 'Shutting down VENOM. Goodbye.' }

    // ── OPEN WEBSITE ─────────────────────────────────────────────
    const siteMatch = t.match(/(?:open|go to|launch|browse)\s+([a-z]+)/)
    if (siteMatch) {
        const name = siteMatch[1]
        if (SITES[name])
            return { type: 'open-url', payload: SITES[name], reply: `Opening ${name}.` }
        if (APPS.includes(name))
            return { type: 'open-app', payload: name, reply: `Launching ${name}.` }
    }

    // ── OPEN APP ─────────────────────────────────────────────────
    for (const app of APPS) {
        if (t.includes(app))
            return { type: 'open-app', payload: app, reply: `Launching ${app}.` }
    }

    // ── OPEN FOLDER ──────────────────────────────────────────────
    const folderMatch = t.match(/open\s+(downloads|desktop|documents|pictures|music|venom)/)
    if (folderMatch)
        return { type: 'open-folder', payload: folderMatch[1], reply: `Opening ${folderMatch[1]} folder.` }

    // ── VOLUME ───────────────────────────────────────────────────
    if (/volume up|increase volume|louder/.test(t))
        return { type: 'volume-up', payload: null, reply: 'Volume increased.' }
    if (/volume down|decrease volume|quieter|lower volume/.test(t))
        return { type: 'volume-down', payload: null, reply: 'Volume decreased.' }
    if (/mute|silence/.test(t))
        return { type: 'volume-mute', payload: null, reply: 'Muted.' }

    // ── SYSTEM ───────────────────────────────────────────────────
    if (/shut down|shutdown|power off/.test(t) && !t.includes('venom'))
        return { type: 'shutdown', payload: null, reply: 'Initiating shutdown in 10 seconds.' }
    if (/cancel shutdown|abort shutdown/.test(t))
        return { type: 'cancel-shutdown', payload: null, reply: 'Shutdown cancelled.' }
    if (/restart|reboot/.test(t))
        return { type: 'restart', payload: null, reply: 'Restarting in 10 seconds.' }
    if (/sleep mode|hibernate|put to sleep/.test(t))
        return { type: 'sleep', payload: null, reply: 'Entering sleep mode.' }
    if (/lock|lock screen/.test(t))
        return { type: 'lock', payload: null, reply: 'Screen locked.' }

    // ── Not a command — let Ollama handle it ─────────────────────
    return null
}

// ── Execute command via Electron IPC ──────────────────────────────────────
export async function executeCommand(cmd, addMsg, showPopup, hidePopup) {
    if (!cmd) return false

    // Special Venom meta commands
    if (cmd.type === 'wake') {
        speak(cmd.reply)
        showPopup?.()
        addMsg('venom', cmd.reply)
        return true
    }
    if (cmd.type === 'hide') {
        speak(cmd.reply)
        addMsg('venom', cmd.reply)
        setTimeout(() => hidePopup?.(), 1500)
        return true
    }

    // System commands via Electron IPC
    addMsg('venom', cmd.reply)
    speak(cmd.reply)

    try {
        const result = await window.venom.runCommand(cmd.type, cmd.payload)
        if (!result.ok) addMsg('venom', `ERROR: ${result.msg}`)
    } catch (err) {
        addMsg('venom', `ERROR: ${err.message}`)
    }
    return true
}