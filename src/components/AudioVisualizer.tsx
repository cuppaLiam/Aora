"use client";

import { motion } from "framer-motion";

interface AudioVisualizerProps {
  isPlaying: boolean;
  audioStream?: MediaStream;
}

export default function AudioVisualizer({ 
  isPlaying, 
  audioStream 
}: AudioVisualizerProps) {
  
  // Simple color based on speaking state
  const getVisualizerColor = () => {
    if (!isPlaying) return "bg-gray-600";
    if (audioStream) return "bg-green-500"; // User speaking (has mic stream)
    return "bg-blue-500"; // AI speaking
  };


  return (
    <div className="flex items-center justify-center">
      <motion.div
        className="relative flex items-center justify-center"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ 
          scale: isPlaying ? 1 : 0.8, 
          opacity: isPlaying ? 1 : 0.5 
        }}
        transition={{ 
          duration: 0.6, 
          ease: "easeOut" 
        }}
      >
        {/* Main circle */}
        <motion.div
          className={`w-[200px] h-[200px] md:w-[300px] md:h-[300px] rounded-full ${getVisualizerColor()}`}
          animate={{
            scale: isPlaying ? [1, 1.1, 1] : 1,
          }}
          transition={{
            duration: 2,
            repeat: isPlaying ? Infinity : 0,
            ease: "easeInOut",
          }}
          style={{
            filter: isPlaying 
              ? `drop-shadow(0 0 30px rgba(139, 92, 246, 0.3))` 
              : "none"
          }}
        />
        
        {/* Outer ring animation */}
        <motion.div
          className={`absolute inset-0 rounded-full border-2 border-current opacity-30 ${
            isPlaying ? 'border-white' : 'border-gray-400'
          }`}
          animate={{
            scale: isPlaying ? [1, 1.2, 1] : 1,
            opacity: isPlaying ? [0.3, 0.1, 0.3] : 0.1,
          }}
          transition={{
            duration: 3,
            repeat: isPlaying ? Infinity : 0,
            ease: "easeInOut",
          }}
        />
        
        {/* Inner pulse */}
        <motion.div
          className={`absolute inset-8 rounded-full ${getVisualizerColor()} opacity-40`}
          animate={{
            scale: isPlaying ? [0.8, 1, 0.8] : 0.8,
            opacity: isPlaying ? [0.4, 0.2, 0.4] : 0.2,
          }}
          transition={{
            duration: 1.5,
            repeat: isPlaying ? Infinity : 0,
            ease: "easeInOut",
          }}
        />

        {/* Status indicator dot */}
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.div
            className={`w-4 h-4 rounded-full ${
              isPlaying 
                ? audioStream 
                  ? 'bg-green-300' 
                  : 'bg-blue-300'
                : 'bg-gray-300'
            }`}
            animate={{
              scale: isPlaying ? [1, 1.5, 1] : 1,
            }}
            transition={{
              duration: 1,
              repeat: isPlaying ? Infinity : 0,
              ease: "easeInOut",
            }}
          />
        </div>
      </motion.div>
    </div>
  );
}