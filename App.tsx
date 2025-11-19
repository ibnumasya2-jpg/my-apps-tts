import React, { useState } from 'react';
import { Header } from './components/Header';
import { VoiceSelector } from './components/VoiceSelector';
import { VoiceControls } from './components/VoiceControls';
import { TextInput } from './components/TextInput';
import { AudioPlayer } from './components/AudioPlayer';
import { generateSpeech } from './services/geminiService';
import { createMp3Blob } from './utils/audioUtils';
import { AVAILABLE_VOICES } from './constants';
import { VoiceOption, AudioState, VoiceSettings } from './types';
import { SpeakerWaveIcon, ArrowDownTrayIcon, SparklesIcon, AdjustmentsHorizontalIcon, CheckBadgeIcon, ExclamationTriangleIcon } from '@heroicons/react/24/solid';

const App: React.FC = () => {
  const [text, setText] = useState<string>("");
  const [selectedVoice, setSelectedVoice] = useState<VoiceOption>(AVAILABLE_VOICES[0]);
  const [settings, setSettings] = useState<VoiceSettings>({
    speakingRate: 1.0,
    pitch: 0,
    volume: 1.0
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [audioState, setAudioState] = useState<AudioState | null>(null);
  // Capture settings used at the moment of generation for the summary
  const [generatedSettings, setGeneratedSettings] = useState<VoiceSettings | null>(null);
  const [generatedVoice, setGeneratedVoice] = useState<VoiceOption | null>(null);
  const [fileExtension, setFileExtension] = useState<string>('mp3');

  const handleGenerate = async () => {
    if (!text.trim()) {
      setError("Mohon masukkan teks untuk menghasilkan suara.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setAudioState(null);

    try {
      const base64Audio = await generateSpeech(text, selectedVoice.apiVoiceName, settings.pitch);
      
      // Create Blob (MP3 with WAV fallback handled internally)
      const blob = createMp3Blob(base64Audio);
      const url = URL.createObjectURL(blob);
      
      // Detect type for correct extension label
      const ext = blob.type.includes('wav') ? 'wav' : 'mp3';
      setFileExtension(ext);

      setAudioState({
        blob: blob,
        url: url,
        base64: base64Audio
      });
      
      // Save snapshot of settings for the result card
      setGeneratedSettings({...settings});
      setGeneratedVoice(selectedVoice);
      
    } catch (err: any) {
      console.error("Generation failed:", err);
      // Clean up error message for UI
      let msg = err.message || "Gagal menghasilkan suara. Periksa API key Anda dan coba lagi.";
      if (msg.includes("API key not valid")) {
          msg = "Kunci API (API Key) tidak valid. Silakan periksa konfigurasi Anda.";
      }
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = () => {
    if (audioState) {
      const a = document.createElement('a');
      a.href = audioState.url;
      a.download = `${generatedVoice?.name || 'audio'}_${Date.now()}.${fileExtension}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  return (
    <div className="min-h-screen flex flex-col text-slate-800 selection:bg-sky-200 selection:text-sky-900 bg-sky-50/50 font-sans">
      <Header />

      <main className="flex-grow container mx-auto px-4 sm:px-6 py-6 lg:py-8 flex flex-col lg:flex-row gap-6 lg:gap-8 max-w-7xl">
        
        {/* Left Panel: Controls (Voice & Settings) */}
        <div className="w-full lg:w-[360px] flex-shrink-0 space-y-5 order-2 lg:order-1">
          {/* Voice Selection */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm flex flex-col">
            <h2 className="text-sm font-bold mb-3 uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <SparklesIcon className="w-4 h-4 text-sky-500" />
              Pilih Suara
            </h2>
            <VoiceSelector 
              selected={selectedVoice} 
              onSelect={setSelectedVoice} 
            />
          </div>

          {/* Audio Settings */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm">
             <h2 className="text-sm font-bold mb-4 uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <AdjustmentsHorizontalIcon className="w-4 h-4 text-sky-500" />
              Pengaturan Suara
            </h2>
            <VoiceControls 
              settings={settings}
              onChange={setSettings}
              disabled={isLoading}
            />
          </div>
        </div>

        {/* Right Panel: Editor & Result */}
        <div className="w-full flex-grow space-y-6 order-1 lg:order-2">
          
          {/* Input Section */}
          <div className="bg-white rounded-2xl p-1 border border-sky-100 shadow-lg shadow-sky-100/50 flex flex-col">
            <div className="p-4 sm:p-6 pb-2">
                <div className="flex justify-between items-center mb-3">
                <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    <div className="w-1.5 h-6 bg-sky-500 rounded-full"></div>
                    Input Teks
                </h2>
                <div className={`text-xs font-mono px-2.5 py-1 rounded-full border ${text.length > 9000 ? 'bg-red-50 border-red-200 text-red-600' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
                    {text.length} / 10000
                </div>
                </div>
                
                <TextInput 
                value={text} 
                onChange={setText} 
                disabled={isLoading}
                placeholder="Ketik atau tempel teks di sini... AI akan membacakannya dengan intonasi alami."
                />
            </div>
            
            <div className="bg-slate-50/50 p-4 rounded-b-xl border-t border-slate-50 flex flex-col sm:flex-row justify-end gap-3">
              <button
                onClick={handleGenerate}
                disabled={isLoading || !text.trim()}
                className={`
                  flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-base transition-all transform active:scale-95 shadow-lg w-full sm:w-auto
                  ${isLoading || !text.trim() 
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none' 
                    : 'bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white shadow-sky-500/20 hover:shadow-sky-500/40'}
                `}
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Memproses...</span>
                  </>
                ) : (
                  <>
                    <SpeakerWaveIcon className="w-5 h-5" />
                    <span>Hasilkan Audio</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
              <ExclamationTriangleIcon className="w-6 h-6 flex-shrink-0 text-red-500 mt-0.5" />
              <div>
                <span className="font-bold block text-sm uppercase tracking-wide mb-1">Terjadi Kesalahan</span>
                <span className="text-sm leading-relaxed block">{error}</span>
              </div>
            </div>
          )}

          {/* Result Card - Sky Blue Gradient Theme */}
          {audioState && generatedSettings && generatedVoice && (
            <div className="rounded-2xl p-[1px] bg-gradient-to-br from-sky-400 to-blue-500 shadow-xl shadow-sky-200/40 animate-in fade-in slide-in-from-bottom-4 duration-700">
              <div className="bg-white rounded-2xl overflow-hidden">
                
                {/* Header of Result Card */}
                <div className="bg-slate-50/80 p-3 sm:p-4 border-b border-slate-100 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <div className="bg-green-100 p-1 rounded-full">
                            <CheckBadgeIcon className="w-5 h-5 text-green-600" />
                        </div>
                        <span className="font-bold text-slate-800 text-sm sm:text-base">Audio Siap</span>
                    </div>
                    <span className="text-[10px] sm:text-xs font-bold font-mono text-sky-600 uppercase tracking-wider bg-sky-50 border border-sky-100 px-2 py-1 rounded">
                        Format: {fileExtension.toUpperCase()}
                    </span>
                </div>

                <div className="p-4 sm:p-6 space-y-6">
                    {/* Audio Player */}
                    <AudioPlayer 
                        audioUrl={audioState.url} 
                        volume={settings.volume}
                        playbackRate={settings.speakingRate}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                         {/* Settings Summary */}
                        <div className="space-y-3">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Info Detail</h4>
                            <div className="bg-slate-50 rounded-xl border border-slate-100 p-3 space-y-2">
                                <div className="flex justify-between items-center border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                                    <span className="text-xs text-slate-500">Suara</span>
                                    <span className="text-xs font-semibold text-slate-800">{generatedVoice.name}</span>
                                </div>
                                <div className="flex justify-between items-center border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                                    <span className="text-xs text-slate-500">Kecepatan</span>
                                    <span className="text-xs font-semibold text-slate-800">{generatedSettings.speakingRate}x</span>
                                </div>
                                <div className="flex justify-between items-center border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                                    <span className="text-xs text-slate-500">Pitch</span>
                                    <span className="text-xs font-semibold text-slate-800">{generatedSettings.pitch > 0 ? '+' : ''}{generatedSettings.pitch}</span>
                                </div>
                            </div>
                        </div>

                        {/* Action Area */}
                        <div className="flex flex-col justify-end space-y-3">
                             <button 
                                onClick={handleDownload}
                                className="w-full group relative flex items-center justify-center gap-3 bg-slate-900 hover:bg-slate-800 text-white px-6 py-3.5 rounded-xl transition-all overflow-hidden shadow-lg shadow-slate-400/20 transform hover:-translate-y-0.5"
                            >
                                <ArrowDownTrayIcon className="w-5 h-5 text-sky-300 group-hover:text-sky-200 transition-colors" />
                                <span className="font-semibold">Unduh Audio</span>
                            </button>
                            <p className="text-[10px] text-center text-slate-400">
                                *File tersimpan otomatis di perangkat Anda
                            </p>
                        </div>
                    </div>
                </div>

              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
};

export default App;