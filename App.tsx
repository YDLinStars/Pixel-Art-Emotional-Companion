
import React, { useState, useRef } from 'react';
import Scene3D from './components/Scene3D';
import { getEmotionalFeedback, generate3DFromImage, MoodType, Voxel } from './services/gemini';

const App: React.FC = () => {
  const [mood, setMood] = useState<MoodType>('neutral');
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [feedback, setFeedback] = useState<string>("Here with you.");
  const [customVoxels, setCustomVoxels] = useState<Voxel[] | null>(null);
  const [isNight, setIsNight] = useState(false);
  const [activeTab, setActiveTab] = useState('home');
  const [stats, setStats] = useState({
    interactions: { pet: 3, feed: 1, play: 1 },
    progress: 75,
    energy: 60
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleInteraction = (type: 'pet' | 'feed' | 'play' | 'goodnight') => {
    if (type === 'goodnight') {
      const newNightState = !isNight;
      setIsNight(newNightState);
      setMood(newNightState ? 'tired' : 'neutral');
      setFeedback(newNightState ? "Rest well, friend." : "Good morning! Time for some fun.");
      return;
    }
    
    setStats(prev => ({
      ...prev,
      interactions: {
        ...prev.interactions,
        [type]: (prev.interactions as any)[type] + 1
      },
      progress: Math.min(100, prev.progress + 2)
    }));

    if (type === 'pet') {
      setFeedback("Mmm... that feels nice.");
      setMood('happy');
    } else if (type === 'feed') {
      setFeedback("Thank you for the treat!");
      setMood('happy');
    } else if (type === 'play') {
      setFeedback("Let's have some fun!");
      setMood('excited');
    }
  };

  const handleSubmitMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || isTyping) return;

    setIsTyping(true);
    const text = inputText;
    setInputText('');

    try {
      const result = await getEmotionalFeedback(text);
      setFeedback(result.text);
      setMood(result.mood);
    } catch (error) {
      console.error("Failed to get emotional feedback", error);
    } finally {
      setIsTyping(false);
    }
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsGenerating(true);
    setFeedback("Observing your image... 🎨");

    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64Data = e.target?.result?.toString().split(',')[1];
      if (base64Data) {
        try {
          const voxels = await generate3DFromImage(base64Data, file.type);
          setCustomVoxels(voxels);
          setFeedback("I've created something new! ✨");
          setMood('excited');
        } catch (error) {
          console.error("3D Generation failed", error);
          setFeedback("I couldn't quite see that. Try another? 😿");
        } finally {
          setIsGenerating(false);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className={`fixed inset-0 transition-colors duration-1000 overflow-hidden flex flex-col font-sans select-none ${isNight ? 'bg-[#0a0a14]' : 'bg-[#e0d8cc]'}`}>
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        accept="image/*" 
        onChange={handleImageUpload}
      />

      {/* 3D Background Layer */}
      <div className="absolute inset-0 z-0">
        <Scene3D mood={mood} customVoxels={customVoxels} isLoading={isGenerating} isNight={isNight} />
      </div>

      {/* Overlay UI Container */}
      <div className="relative z-10 flex-1 flex flex-col pointer-events-none">
        
        {/* Top Progress Bar - Pill Shape */}
        <div className="flex justify-center mt-12">
          <div className="bg-[#1a1c2c]/40 backdrop-blur-md rounded-full px-1 py-1 pr-4 flex items-center gap-2 border border-white/20 shadow-lg min-w-[140px]">
            <div className="bg-white/10 w-8 h-8 rounded-full flex items-center justify-center text-rose-500 text-lg shadow-inner">❤️</div>
            <div className="flex-1 h-2.5 bg-slate-800/50 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-rose-400 via-orange-300 to-yellow-200 transition-all duration-1000 shadow-[0_0_10px_rgba(251,113,133,0.5)]"
                style={{ width: `${stats.progress}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Center interaction area */}
        <div className="flex-1 relative flex items-center justify-center">
          
          {/* Action Buttons with Halo Glows */}
          <div className="relative w-full h-[320px] max-w-[340px]">
            <ActionButton 
              label="Pet" icon="✋" 
              pos="top-0 left-0" 
              onClick={() => handleInteraction('pet')} 
            />
            <ActionButton 
              label="Feed" icon="🥣" 
              pos="top-0 right-0" 
              onClick={() => handleInteraction('feed')} 
            />
            <ActionButton 
              label="Play" icon="🎾" 
              pos="bottom-0 left-0" 
              onClick={() => handleInteraction('play')} 
            />
            <ActionButton 
              label={isNight ? "Wake up" : "Goodnight"} icon={isNight ? "☀️" : "🌙"} 
              pos="bottom-0 right-0" 
              onClick={() => handleInteraction('goodnight')} 
            />

            {/* Speech Bubble - Strictly centered below the model */}
            <div className="absolute top-[60%] left-0 w-full flex justify-center animate-float pointer-events-none z-10">
              <div className="bg-[#fffdf0]/95 backdrop-blur shadow-xl rounded-2xl p-3 px-5 border border-amber-100/50 relative max-w-[200px] pointer-events-auto text-center">
                 <p className="text-sm font-medium text-amber-900 leading-tight">
                  {isGenerating ? "Working magic..." : feedback}
                 </p>
                 {/* Tail pointing up */}
                 <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-[#fffdf0]/95 border-l border-t border-amber-100/50 rotate-45"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Message Input Area */}
        <div className="w-full px-4 mb-6 pointer-events-auto">
          <form onSubmit={handleSubmitMessage} className="relative">
            <input 
              type="text" 
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={isTyping ? "Listening..." : "Type a message..."}
              disabled={isTyping}
              className="w-full bg-[#fcf9f2]/95 backdrop-blur-xl border border-white/60 rounded-full py-4 px-8 pr-16 shadow-2xl focus:outline-none focus:ring-4 focus:ring-amber-200/30 transition-all text-slate-700 placeholder:text-slate-400 text-base"
            />
            <button 
              type="submit"
              className="absolute right-2.5 top-2.5 w-11 h-11 bg-gradient-to-tr from-amber-600 to-orange-500 rounded-full flex items-center justify-center text-white shadow-lg active:scale-95 transition-transform"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 translate-x-0.5">
                <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
              </svg>
            </button>
          </form>
        </div>

        {/* Bottom Panel Wrapper */}
        <div className="px-4 pb-20 pointer-events-auto">
          {activeTab === 'home' ? (
            <div className="bg-[#fffcf5]/85 backdrop-blur-2xl rounded-[32px] p-6 shadow-2xl border border-white/60 flex gap-6">
              {/* Daily Interactions Column */}
              <div className="flex-1 flex flex-col">
                <p className="text-[11px] font-bold uppercase text-slate-400 mb-4 tracking-wider">Daily Interactions</p>
                <div className="flex justify-between items-center px-2">
                  <StatIcon icon="🔥" val={stats.interactions.pet} labelColor="text-orange-500" />
                  <StatIcon icon="💚" val={stats.interactions.feed} labelColor="text-emerald-500" />
                  <StatIcon icon="🐱" val={stats.interactions.play} labelColor="text-amber-500" />
                </div>
              </div>
              <div className="w-[1px] bg-slate-200/50"></div>
              {/* Cat Stats Column */}
              <div className="flex-1 flex flex-col">
                <p className="text-[11px] font-bold uppercase text-slate-400 mb-4 tracking-wider">Cat Stats</p>
                <div className="space-y-4">
                  <ProgressRow label="Progress" val={stats.progress} barColor="bg-[#f5b871]" />
                  <ProgressRow label="Energy" val={stats.energy} barColor="bg-[#8cc89c]" />
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#fffcf5]/85 backdrop-blur-2xl rounded-[32px] p-6 shadow-2xl border border-white/60 flex flex-col items-center justify-center min-h-[140px]">
                <p className="text-slate-500 font-bold capitalize">{activeTab} section coming soon!</p>
                <button 
                  onClick={() => setActiveTab('home')}
                  className="mt-2 text-amber-600 font-bold text-sm underline"
                >
                  Back to Home
                </button>
            </div>
          )}
        </div>

      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 h-20 bg-white/95 backdrop-blur-xl flex justify-around items-center px-4 pb-4 border-t border-slate-100 z-20 shadow-[0_-10px_20px_rgba(0,0,0,0.02)]">
        <NavIcon icon="🏠" active={activeTab === 'home'} onClick={() => setActiveTab('home')} />
        <NavIcon icon="👥" active={activeTab === 'community'} onClick={() => setActiveTab('community')} />
        <button 
          onClick={() => {
            setActiveTab('home');
            fileInputRef.current?.click();
          }}
          className={`flex flex-col items-center justify-center w-14 h-14 rounded-2xl transition-all group pointer-events-auto ${isGenerating ? 'animate-pulse bg-amber-500/20' : 'bg-amber-500/10 hover:bg-amber-500/20'}`}
        >
          <span className="text-2xl group-hover:scale-125 transition-transform">✨</span>
        </button>
        <NavIcon icon="🔔" active={activeTab === 'notifications'} onClick={() => setActiveTab('notifications')} />
        <NavIcon icon="⚙️" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
      </nav>

      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
        .animate-float {
          animation: float 5s ease-in-out infinite;
        }
        .halo-glow {
          box-shadow: 0 0 30px rgba(255, 243, 176, 0.4), inset 0 0 10px rgba(255, 255, 255, 0.5);
        }
      `}</style>
    </div>
  );
};

const ActionButton: React.FC<{ label: string; icon: string; pos: string; onClick: () => void }> = ({ label, icon, pos, onClick }) => (
  <div className={`absolute ${pos} flex flex-col items-center pointer-events-auto`}>
    <button 
      onClick={onClick}
      className="w-16 h-16 bg-[#fffdf0]/90 backdrop-blur-md halo-glow rounded-full border border-amber-100 flex items-center justify-center text-3xl shadow-xl hover:scale-110 active:scale-90 transition-all cursor-pointer"
    >
      {icon}
    </button>
    <span className="text-xs font-bold text-amber-900/70 mt-2 tracking-wide">{label}</span>
  </div>
);

const StatIcon: React.FC<{ icon: string; val: number; labelColor: string }> = ({ icon, val, labelColor }) => (
  <div className="flex flex-col items-center gap-1">
    <span className="text-xl filter drop-shadow-sm">{icon}</span>
    <span className={`text-xs font-black ${labelColor}`}>{val}</span>
  </div>
);

const ProgressRow: React.FC<{ label: string; val: number; barColor: string }> = ({ label, val, barColor }) => (
  <div className="flex flex-col gap-1.5 w-full">
    <div className="flex justify-between items-center">
      <span className="text-[10px] font-bold text-slate-500 uppercase">{label}</span>
    </div>
    <div className="w-full h-2 bg-slate-200/50 rounded-full overflow-hidden shadow-inner border border-white/20">
      <div 
        className={`h-full ${barColor} transition-all duration-1000 shadow-sm`} 
        style={{ width: `${val}%` }}
      ></div>
    </div>
  </div>
);

const NavIcon: React.FC<{ icon: string; active?: boolean; onClick: () => void }> = ({ icon, active, onClick }) => (
  <button 
    onClick={onClick}
    className={`flex flex-col items-center justify-center w-14 h-14 rounded-2xl transition-all pointer-events-auto ${active ? 'scale-110' : 'opacity-40 grayscale hover:opacity-70'}`}
  >
    <span className={`text-2xl ${active ? 'filter drop-shadow-[0_4px_8px_rgba(180,83,9,0.2)]' : ''}`}>
      {icon}
    </span>
  </button>
);

export default App;
