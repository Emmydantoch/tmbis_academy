import { useEffect, useState } from 'react';
import api from '../api/axios';

export default function StudyStudio() {
  const [mode, setMode] = useState('summary');
  const [topic, setTopic] = useState('');
  const [subtopic, setSubtopic] = useState('');
  const [text, setText] = useState('');
  const [materials, setMaterials] = useState([]);
  const [materialId, setMaterialId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState('');
  const [flashcards, setFlashcards] = useState([]);
  const [flipIndex, setFlipIndex] = useState(null);
  const [visual, setVisual] = useState(null);
  const [generatedContent, setGeneratedContent] = useState('');
  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState('');
  const [speechRate, setSpeechRate] = useState(1);
  const [speechState, setSpeechState] = useState('idle');
  const modeLabels = {
    summary: 'Summary',
    flashcards: 'Flashcards',
    visual: 'Concept Map',
    lesson_notes: 'Lesson Notes',
    objectives: 'Objectives',
    examples: 'Examples',
    exercises: 'Exercises',
    quizzes: 'Quizzes',
    assignments: 'Assignments',
  };

  useEffect(() => {
    if (!('speechSynthesis' in window)) return undefined;

    const loadVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices();
      setVoices(availableVoices);
      setSelectedVoice((currentVoice) => currentVoice || availableVoices[0]?.voiceURI || '');
    };

    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);

    return () => {
      window.speechSynthesis.cancel();
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
    };
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('library/materials/');
        setMaterials(res.data || []);
      } catch (err) {
        console.error(err);
      }
    };
    load();
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError('');
    setSummary('');
    setFlashcards([]);
    setFlipIndex(null);
    setVisual(null);
    setGeneratedContent('');

    const resourceMode = ['lesson_notes', 'objectives', 'examples', 'exercises', 'quizzes', 'assignments'].includes(mode);
    if (resourceMode && !topic.trim()) {
      setError('Enter a topic before generating resource-person content.');
      return;
    }

    if (!text.trim() && !materialId && !resourceMode) {
      setError('Paste study text or select a library material.');
      return;
    }

    setLoading(true);
    try {
      const payload = { mode, topic: topic.trim(), subtopic: subtopic.trim() };
      if (text.trim()) payload.text = text.trim();
      if (materialId) payload.material_id = Number(materialId);

      const res = await api.post('library/studio/generate/', payload);

      if (res.data.mode === 'flashcards') {
        setFlashcards(res.data.flashcards || []);
      } else if (res.data.mode === 'visual') {
        setVisual(res.data.visual || null);
      } else if (resourceMode) {
        setGeneratedContent(res.data.content || '');
      } else {
        setSummary(res.data.summary || '');
      }
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.detail ||
        'Generation failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const stopSpeaking = () => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    setSpeechState('idle');
  };

  const speakText = (content) => {
    if (!content?.trim()) {
      setError('Add some study text before listening.');
      return;
    }

    if (!('speechSynthesis' in window)) {
      setError('Text-to-speech is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(content.trim());
    const voice = voices.find((availableVoice) => availableVoice.voiceURI === selectedVoice);
    if (voice) utterance.voice = voice;
    utterance.rate = speechRate;
    utterance.onstart = () => setSpeechState('speaking');
    utterance.onpause = () => setSpeechState('paused');
    utterance.onresume = () => setSpeechState('speaking');
    utterance.onend = () => setSpeechState('idle');
    utterance.onerror = () => setSpeechState('idle');
    window.speechSynthesis.speak(utterance);
  };

  const toggleSpeech = (content) => {
    if (!('speechSynthesis' in window)) {
      speakText(content);
      return;
    }

    if (speechState === 'speaking') {
      window.speechSynthesis.pause();
    } else if (speechState === 'paused') {
      window.speechSynthesis.resume();
    } else {
      speakText(content);
    }
  };

  const speechLabel = speechState === 'speaking'
    ? 'Pause reading'
    : speechState === 'paused'
      ? 'Resume reading'
      : 'Listen to notes';

  return (
    <div className="p-4 sm:p-6 md:p-10 max-w-7xl mx-auto">
      <div className="bg-surface-container rounded-3xl p-6 sm:p-10 mb-8 sm:mb-10 border border-outline-variant">
        <h2 className="text-2xl sm:text-4xl font-bold text-primary mb-2 sm:mb-3">Study Studio</h2>
        <p className="text-on-surface-variant text-base sm:text-lg max-w-2xl">
          Turn notes and library materials into clear summaries or practice flashcards.
        </p>
      </div>

      <form onSubmit={handleGenerate} className="space-y-6 mb-12">
        {/* Mode */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
          {[
            ['summary', 'Summary'],
            ['flashcards', 'Flashcards'],
            ['visual', 'Concept Map'],
            ['lesson_notes', 'Lesson Notes'],
            ['objectives', 'Objectives'],
            ['examples', 'Examples'],
            ['exercises', 'Exercises'],
            ['quizzes', 'Quizzes'],
            ['assignments', 'Assignments'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
              className={`px-4 py-3 rounded-2xl text-sm font-medium ${
                mode === value
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container border border-outline-variant'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block text-sm text-on-surface">
            Topic
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Database Systems"
              className="mt-2 w-full bg-surface-container-lowest border border-outline-variant rounded-2xl px-4 py-3 text-on-surface focus:border-primary outline-none"
            />
          </label>
          <label className="block text-sm text-on-surface">
            Sub-topic
            <input
              value={subtopic}
              onChange={(e) => setSubtopic(e.target.value)}
              placeholder="e.g. Normalization"
              className="mt-2 w-full bg-surface-container-lowest border border-outline-variant rounded-2xl px-4 py-3 text-on-surface focus:border-primary outline-none"
            />
          </label>
        </div>

        {/* Material picker */}
        <div>
          <label className="block text-sm text-on-surface mb-2">
            From E-Library (optional)
          </label>
          <select
            value={materialId}
            onChange={(e) => setMaterialId(e.target.value)}
            className="w-full max-w-xl bg-surface-container-lowest border border-outline-variant rounded-2xl px-4 py-3 text-on-surface focus:border-primary outline-none"
          >
            <option value="">— Paste text only —</option>
            {materials.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
          <p className="text-xs text-on-surface-variant mt-2">
            Optional reference material. Topic and sub-topic guide resource-person generation.
          </p>
        </div>

        {/* Text input */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
            <label htmlFor="study-material" className="block text-sm text-on-surface">
              Paste study material
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => toggleSpeech(text)}
                disabled={!text.trim() && speechState === 'idle'}
                aria-label={speechLabel}
                className="inline-flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-sm font-medium text-primary hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-base">
                  {speechState === 'speaking' ? 'pause' : speechState === 'paused' ? 'play_arrow' : 'volume_up'}
                </span>
                {speechLabel}
              </button>
              {speechState !== 'idle' && (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  className="inline-flex items-center gap-2 rounded-xl border border-outline-variant bg-surface-container px-3 py-2 text-sm text-on-surface hover:border-primary"
                >
                  <span className="material-symbols-outlined text-base">stop</span>
                  Stop
                </button>
              )}
            </div>
          </div>
          <textarea
            id="study-material"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={10}
            placeholder="Paste lecture notes, chapter text, or key points here..."
            className="w-full bg-surface-container-lowest border border-outline-variant rounded-2xl px-5 py-4 text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary outline-none"
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {voices.length > 0 && (
              <label className="flex flex-wrap items-center gap-2 text-xs text-on-surface-variant max-w-full">
                Voice
                <select
                  value={selectedVoice}
                  onChange={(e) => setSelectedVoice(e.target.value)}
                  className="w-full sm:w-auto sm:max-w-[220px] rounded-lg border border-outline-variant bg-surface-container-lowest px-2 py-1.5 text-on-surface outline-none focus:border-primary"
                >
                  {voices.map((voice) => (
                    <option key={voice.voiceURI} value={voice.voiceURI}>
                      {voice.name} ({voice.lang})
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="flex items-center gap-2 text-xs text-on-surface-variant">
              Speed
              <select
                value={speechRate}
                onChange={(e) => setSpeechRate(Number(e.target.value))}
                className="rounded-lg border border-outline-variant bg-surface-container-lowest px-2 py-1.5 text-on-surface outline-none focus:border-primary"
              >
                <option value="0.75">0.75x</option>
                <option value="1">1x</option>
                <option value="1.25">1.25x</option>
                <option value="1.5">1.5x</option>
              </select>
            </label>
            <span className="text-xs text-on-surface-variant">
              Listen to your notes while reviewing or revising.
            </span>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-error/10 border border-error/30 px-4 py-3 text-sm text-error">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="px-8 py-4 bg-primary text-on-primary font-bold rounded-2xl hover:brightness-110 disabled:opacity-70 flex items-center gap-2"
        >
          {loading ? (
            <>
              <span className="material-symbols-outlined animate-spin">progress_activity</span>
              Generating...
            </>
          ) : (
            <>
              <span className="material-symbols-outlined">auto_awesome</span>
              Generate {modeLabels[mode]}
            </>
          )}
        </button>
      </form>

      {/* Summary result */}
      {summary && (
        <div className="bg-surface-container rounded-3xl border border-outline-variant p-8 mb-10">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="text-xl font-bold text-primary">Summary</h3>
            <button
              type="button"
              onClick={() => toggleSpeech(summary)}
              className="inline-flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-sm font-medium text-primary hover:bg-primary/20"
            >
              <span className="material-symbols-outlined text-base">volume_up</span>
              Read summary
            </button>
          </div>
          <div className="text-on-surface whitespace-pre-wrap leading-relaxed">
            {summary}
          </div>
        </div>
      )}

      {generatedContent && (
        <div className="bg-surface-container rounded-3xl border border-outline-variant p-8 mb-10">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <p className="text-xs uppercase tracking-widest text-primary mb-1">Generated resource content</p>
              <h3 className="text-xl font-bold text-primary">
                {topic}{subtopic ? `: ${subtopic}` : ''}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => toggleSpeech(generatedContent)}
              className="inline-flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-sm font-medium text-primary hover:bg-primary/20"
            >
              <span className="material-symbols-outlined text-base">volume_up</span>
              Read content
            </button>
          </div>
          <div className="text-on-surface whitespace-pre-wrap leading-relaxed">
            {generatedContent}
          </div>
        </div>
      )}

      {visual && (
        <section className="mb-10" aria-labelledby="concept-map-title">
          <div className="bg-surface-container rounded-3xl border border-outline-variant p-6 md:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
              <div>
                <p className="text-xs uppercase tracking-widest text-primary mb-2">
                  Visual study guide
                </p>
                <h3 id="concept-map-title" className="text-2xl font-bold text-primary">
                  {visual.title || 'Concept map'}
                </h3>
              </div>
              <div className="rounded-2xl bg-primary/10 border border-primary/20 px-5 py-3 text-center">
                <p className="text-xs uppercase tracking-widest text-on-surface-variant mb-1">
                  Central topic
                </p>
                <p className="font-bold text-primary">
                  {visual.central_topic || 'Key ideas'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {(visual.nodes || []).map((node, index) => (
                <article
                  key={node.id || index}
                  className="relative bg-surface-container-lowest border border-outline-variant rounded-2xl p-5 min-h-[150px]"
                >
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary text-on-primary text-sm font-bold mb-4">
                    {index + 1}
                  </span>
                  <h4 className="font-bold text-on-surface mb-2">{node.label}</h4>
                  <p className="text-sm text-on-surface-variant leading-relaxed">{node.detail}</p>
                </article>
              ))}
            </div>

            {(visual.relationships || []).length > 0 && (
              <div className="mt-8 pt-6 border-t border-outline-variant">
                <h4 className="text-sm uppercase tracking-widest text-primary mb-4">
                  How the ideas connect
                </h4>
                <div className="flex flex-wrap gap-3">
                  {visual.relationships.map((relationship, index) => {
                    const from = visual.nodes?.find((node) => node.id === relationship.from);
                    const to = visual.nodes?.find((node) => node.id === relationship.to);
                    if (!from || !to) return null;
                    return (
                      <div
                        key={`${relationship.from}-${relationship.to}-${index}`}
                        className="flex items-center gap-2 rounded-xl bg-surface-container-lowest border border-outline-variant px-3 py-2 text-sm"
                      >
                        <span className="font-medium text-on-surface">{from.label}</span>
                        <span className="material-symbols-outlined text-primary text-base">arrow_forward</span>
                        <span className="text-primary">{relationship.label || 'connects to'}</span>
                        <span className="material-symbols-outlined text-primary text-base">arrow_forward</span>
                        <span className="font-medium text-on-surface">{to.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Flashcards result */}
      {flashcards.length > 0 && (
        <div>
          <h3 className="text-xl font-bold text-primary mb-6">
            Flashcards ({flashcards.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {flashcards.map((card, index) => (
              <button
                key={index}
                type="button"
                onClick={() =>
                  setFlipIndex(flipIndex === index ? null : index)
                }
                className="text-left bg-surface-container border border-outline-variant rounded-2xl p-6 min-h-[140px] hover:border-primary transition-all"
              >
                <p className="text-xs uppercase tracking-widest text-primary mb-3">
                  {flipIndex === index ? 'Answer' : 'Question'} · click to flip
                </p>
                <p className="text-on-surface font-medium leading-relaxed">
                  {flipIndex === index ? card.answer : card.question}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}