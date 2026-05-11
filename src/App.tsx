import React, { useState, useCallback, useMemo } from 'react';
import ParticleSystem from './components/ParticleSystem';
import HandTracker from './components/HandTracker';
import { Results, NormalizedLandmarkList } from '@mediapipe/hands';
import { Settings, Sparkles, Heart, CircleDot, Rocket, Palette, Camera as CameraIcon, CameraOff } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type Template = 'hearts' | 'flowers' | 'saturn' | 'fireworks';

export default function App() {
  const [template, setTemplate] = useState<Template>('fireworks');
  const [color, setColor] = useState('#00e5ff');
  const [isCameraActive, setIsCameraActive] = useState(true);
  const [gestureState, setGestureState] = useState({
    expansion: 0.2,
    tension: 0.1,
    closing: 0,
    hand1Pos: null as { x: number; y: number; z: number } | null,
    hand2Pos: null as { x: number; y: number; z: number } | null,
  });

  const [uiVisible, setUiVisible] = useState(true);

  // Helper to calculate distance
  const getDist = (p1: any, p2: any) => {
    return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2) + Math.pow(p1.z - p2.z, 2));
  };

  const handleHandResults = useCallback((results: Results) => {
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      let totalClosing = 0;
      let totalTension = 0;
      let hand1Pos = null;
      let hand2Pos = null;

      results.multiHandLandmarks.forEach((landmarks: NormalizedLandmarkList, index: number) => {
        // Calculate closing: distance of fingertips (8, 12, 16, 20) to palm base (0)
        const fingertips = [8, 12, 16, 20];
        const dists = fingertips.map(f => getDist(landmarks[f], landmarks[0]));
        const avgDist = dists.reduce((a, b) => a + b, 0) / dists.length;
        // If average distance is small, hand is closed. Normal open is around 0.3-0.5
        const closingVal = Math.max(0, Math.min(1, 1 - (avgDist / 0.4)));
        totalClosing += closingVal;

        // Tension: distance between thumb tip (4) and index tip (8)
        const tensionVal = getDist(landmarks[4], landmarks[8]);
        totalTension += tensionVal;

        // Hand position (normalized screen space - converted to 3D space roughly)
        // MediaPipe X is 0-1 (left to right), Y is 0-1 (top to bottom)
        const pos = {
          x: (landmarks[0].x - 0.5) * 10,  // Scale to Three.js coordinates
          y: -(landmarks[0].y - 0.5) * 8,
          z: -landmarks[0].z * 15
        };

        if (index === 0) hand1Pos = pos;
        if (index === 1) hand2Pos = pos;
      });

      // Expansion based on distance between hands if 2 hands, otherwise hand openness
      let expansion = 0.2;
      if (results.multiHandLandmarks.length === 2) {
        const h1 = results.multiHandLandmarks[0][0];
        const h2 = results.multiHandLandmarks[1][0];
        expansion = Math.min(1.5, getDist(h1, h2) * 2.5);
      } else {
        expansion = 0.2 + (totalTension / results.multiHandLandmarks.length) * 4;
      }

      setGestureState({
        expansion,
        tension: (totalTension / results.multiHandLandmarks.length) * 3,
        closing: totalClosing / results.multiHandLandmarks.length,
        hand1Pos,
        hand2Pos
      });
    } else {
      // Return to baseline if no hands
      setGestureState(prev => ({
        ...prev,
        hand1Pos: null,
        hand2Pos: null,
        expansion: 0.2,
        tension: prev.tension * 0.95,
        closing: prev.closing * 0.95
      }));
    }
  }, []);

  const templates: { id: Template; label: string; icon: any }[] = [
    { id: 'fireworks', label: 'Fireworks', icon: Rocket },
    { id: 'saturn', label: 'Saturn', icon: CircleDot },
    { id: 'hearts', label: 'Hearts', icon: Heart },
    { id: 'flowers', label: 'Flowers', icon: Sparkles },
  ];

  const colors = [
    '#00e5ff', // Cyan
    '#ff4081', // Pink
    '#7c4dff', // Purple
    '#ffeb3b', // Yellow
    '#69f0ae', // Green
    '#ffffff', // White
  ];

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden font-sans text-white">
      {/* Background Particle System */}
      <ParticleSystem 
        {...gestureState}
        template={template}
        color={color}
      />

      {/* Hand Tracker (Hidden) */}
      <HandTracker onResults={handleHandResults} active={isCameraActive} />

      {/* Top Bar */}
      <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-start pointer-events-none">
        <div className="pointer-events-auto">
          <h1 className="text-2xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-500">
            ETHERHAND
          </h1>
          <p className="text-xs text-gray-400 font-mono">3D PARTICLE ENGINE v1.0</p>
        </div>
        
        <div className="flex gap-4 pointer-events-auto">
           <button 
             onClick={() => setIsCameraActive(!isCameraActive)}
             className="p-3 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-colors backdrop-blur-md"
             id="toggle-camera-btn"
           >
             {isCameraActive ? <CameraIcon size={20} /> : <CameraOff size={20} />}
           </button>
           <button 
             onClick={() => setUiVisible(!uiVisible)}
             className="p-3 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-colors backdrop-blur-md"
             id="toggle-ui-btn"
           >
             <Settings size={20} />
           </button>
        </div>
      </div>

      {/* Gesture Status HUD */}
      {!uiVisible && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            className="absolute bottom-6 left-6 text-[10px] font-mono text-white/40 uppercase tracking-widest pointer-events-none"
          >
            Detecting: {gestureState.hand1Pos ? 'Active' : 'Scanning...'}
          </motion.div>
      )}

      {/* Control Panel */}
      <AnimatePresence>
        {uiVisible && (
          <motion.div
            initial={{ x: 100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 100, opacity: 0 }}
            className="absolute right-0 top-0 h-full w-80 p-6 flex flex-col gap-8 justify-center pointer-events-none"
          >
            <div className="bg-black/40 backdrop-blur-xl border border-white/10 p-6 rounded-3xl pointer-events-auto shadow-2xl space-y-8">
              {/* Template Switcher */}
              <div>
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-4 block">Templates</label>
                <div className="grid grid-cols-2 gap-3" id="template-selector">
                  {templates.map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        onClick={() => setTemplate(t.id)}
                        className={`flex flex-col items-center justify-center p-4 rounded-2xl border transition-all ${
                          template === t.id 
                          ? 'bg-white/10 border-white/30 text-white shadow-inner' 
                          : 'bg-white/5 border-transparent text-gray-500 hover:bg-white/10'
                        }`}
                        id={`template-btn-${t.id}`}
                      >
                        <Icon size={20} className="mb-2" />
                        <span className="text-[10px] font-medium">{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Color Selector */}
              <div>
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-4 block flex items-center gap-2">
                  <Palette size={10} /> Color Palette
                </label>
                <div className="flex flex-wrap gap-3" id="color-selector">
                  {colors.map((c) => (
                    <button
                      key={c}
                      onClick={() => setColor(c)}
                      className={`w-8 h-8 rounded-full border-2 transition-transform ${
                        color === c ? 'scale-125 border-white' : 'border-transparent hover:scale-110'
                      }`}
                      style={{ backgroundColor: c }}
                      id={`color-btn-${c.replace('#', '')}`}
                    />
                  ))}
                </div>
              </div>

              {/* Live telemetry */}
              <div className="pt-4 border-t border-white/5 space-y-3">
                 <div className="flex justify-between items-center text-[10px] font-mono">
                    <span className="text-gray-500">EXPANSION</span>
                    <span className="text-white">{(gestureState.expansion * 100).toFixed(0)}%</span>
                 </div>
                 <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                    <motion.div 
                        className="h-full bg-white/40" 
                        animate={{ width: `${gestureState.expansion * 100}%` }} 
                    />
                 </div>
                 
                 <div className="flex justify-between items-center text-[10px] font-mono">
                    <span className="text-gray-500">TENSION</span>
                    <span className="text-white">{(gestureState.tension * 100).toFixed(0)}%</span>
                 </div>
                 <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                    <motion.div 
                        className="h-full bg-white/40" 
                        animate={{ width: `${gestureState.tension * 100}%` }} 
                    />
                 </div>

                 <div className="flex justify-between items-center text-[10px] font-mono">
                    <span className="text-gray-500">GRIP</span>
                    <span className="text-white">{(gestureState.closing * 100).toFixed(0)}%</span>
                 </div>
                 <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                    <motion.div 
                        className="h-full bg-white/40" 
                        animate={{ width: `${gestureState.closing * 100}%` }} 
                    />
                 </div>
              </div>

              <p className="text-[9px] text-center text-gray-600 leading-relaxed italic">
                Pinch your thumb and index to adjust tension.<br/>
                Move both hands apart to expand geometry.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Guidance Overlay if no hands detected */}
      {!gestureState.hand1Pos && isCameraActive && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
             <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }}
                className="text-center space-y-4"
             >
                <div className="w-16 h-16 rounded-full border border-white/20 flex items-center justify-center mx-auto animate-pulse">
                    <div className="w-8 h-8 rounded-full bg-white/10" />
                </div>
                <p className="text-xs text-white/50 tracking-widest uppercase">Raise your hands to begin</p>
             </motion.div>
          </div>
      )}
    </div>
  );
}
