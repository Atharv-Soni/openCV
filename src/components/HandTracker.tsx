import React, { useEffect, useRef } from 'react';
import { Hands, Results } from '@mediapipe/hands';
import { Camera } from '@mediapipe/camera_utils';

interface HandTrackerProps {
  onResults: (results: Results) => void;
  active: boolean;
}

const HandTracker: React.FC<HandTrackerProps> = ({ onResults, active }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const handsRef = useRef<Hands | null>(null);
  const cameraRef = useRef<Camera | null>(null);

  useEffect(() => {
    if (!videoRef.current) return;

    const hands = new Hands({
      locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
      },
    });

    hands.setOptions({
      maxNumHands: 2,
      modelComplexity: 1,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    hands.onResults((results) => {
      onResults(results);
    });

    handsRef.current = hands;

    const camera = new Camera(videoRef.current, {
      onFrame: async () => {
        if (active && videoRef.current) {
          await hands.send({ image: videoRef.current });
        }
      },
      width: 640,
      height: 480,
    });

    if (active) {
      camera.start();
    }
    cameraRef.current = camera;

    return () => {
      camera.stop();
      hands.close();
    };
  }, [active]);

  return (
    <video
      ref={videoRef}
      className="hidden"
      autoPlay
      playsInline
      id="hand-tracker-video"
    />
  );
};

export default HandTracker;
