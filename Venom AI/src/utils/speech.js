export function speak(text) {
  if (!window.speechSynthesis) return
  window.speechSynthesis.cancel()
  const clean = text.replace(/[#*`_~]/g, '').slice(0, 300)
  const utter  = new SpeechSynthesisUtterance(clean)
  const voices = window.speechSynthesis.getVoices()
  const pick   = voices.find(v =>
    v.name.includes('Microsoft David') ||
    v.name.includes('Microsoft Mark')  ||
    v.name.includes('David')           ||
    v.name.includes('Mark')
  ) || voices.find(v => v.lang.startsWith('en'))
  if (pick) utter.voice = pick
  utter.rate   = 0.9
  utter.pitch  = 0.6
  utter.volume = 1.0
  window.speechSynthesis.speak(utter)
}

export function stopSpeaking() {
  window.speechSynthesis?.cancel()
}