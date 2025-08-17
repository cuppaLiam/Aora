"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import AudioVisualizer from "@/components/AudioVisualizer";
import { Button } from "@/components/ui/button";
import { useRealtimeConversation } from "@/lib/openai-realtime";
import scenarioData from "@/data/scenarios.json";

export default function ChatPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [scenarioId, setScenarioId] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [connectionAttempted, setConnectionAttempted] = useState(false);

  // Get scenario ID from URL params or localStorage
  useEffect(() => {
    const urlScenarioId = searchParams.get('scenarioId');
    const storedScenarioId = localStorage.getItem("currentScenarioId");
    
    if (urlScenarioId) {
      setScenarioId(urlScenarioId);
      localStorage.setItem("currentScenarioId", urlScenarioId);
    } else if (storedScenarioId) {
      setScenarioId(storedScenarioId);
    } else {
      // No scenario ID found, redirect to scenario selection
      router.push("/scenario");
      return;
    }
    
    setIsInitializing(false);
  }, [router, searchParams]);

  const {
    isConnected,
    isAITalking,
    audioStream,
    messages,
    error,
    startConversation,
    endConversation
  } = useRealtimeConversation({
    scenarioId: scenarioId || "",
    systemPrompt: scenarioData.systemPrompt,
    characterName: scenarioData.characterName
  });

  const requestAudioPermissionAndStart = useCallback(async () => {
    if (connectionAttempted) {
      console.log('⚠️ Connection already attempted, skipping...');
      return;
    }
    
    setConnectionAttempted(true);
    
    try {
      console.log('🎤 Requesting microphone permission...');
      // Request microphone permission first
      await navigator.mediaDevices.getUserMedia({ audio: true });
      setPermissionError(null);
      
      console.log('▶️ Starting conversation...');
      // Start the conversation
      await startConversation();
    } catch (permError) {
      console.error('Audio permission error:', permError);
      setConnectionAttempted(false); // Reset on error so user can retry
      
      if (permError instanceof Error) {
        if (permError.name === 'NotAllowedError') {
          setPermissionError('Microphone access is required for voice chat. Please allow microphone access and refresh the page.');
        } else if (permError.name === 'NotFoundError') {
          setPermissionError('No microphone found. Please connect a microphone and refresh the page.');
        } else {
          setPermissionError('Unable to access microphone. Please check your audio settings.');
        }
      } else {
        setPermissionError('Unable to start voice chat. Please try again.');
      }
    }
  }, [startConversation, connectionAttempted]);

  // Request audio permissions and start conversation
  useEffect(() => {
    console.log('🔍 useEffect check:', {
      scenarioId,
      isConnected,
      error,
      isInitializing,
      connectionAttempted,
      shouldStart: scenarioId && !isConnected && !error && !isInitializing && !connectionAttempted
    });
    
    if (scenarioId && !isConnected && !error && !isInitializing && !connectionAttempted) {
      console.log('🎯 Starting conversation attempt...');
      requestAudioPermissionAndStart();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenarioId, isInitializing, connectionAttempted]); // Removed isConnected and error to prevent loops

  const handleEndConversation = async () => {
    try {
      await endConversation();
      // Clear stored scenario ID
      localStorage.removeItem("currentScenarioId");
      router.push("/feedback");
    } catch (error) {
      console.error('Error ending conversation:', error);
      router.push("/feedback");
    }
  };

  // Determine status text
  const getStatusText = () => {
    if (permissionError) return "Microphone access required";
    if (isInitializing) return "Initializing...";
    if (error) return "Connection error";
    if (!isConnected) return "Connecting...";
    if (isAITalking) return "Speaking...";
    return "Listening...";
  };

  // Show permission error state
  if (permissionError) {
    return (
      <div className="fixed inset-0 bg-[#0F0F0F] flex flex-col items-center justify-center px-4">
        <div className="text-center space-y-6 max-w-md">
          <div className="w-16 h-16 mx-auto rounded-full bg-red-500/20 flex items-center justify-center">
            <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          
          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-white">Microphone Access Needed</h2>
            <p className="text-gray-400 text-sm leading-relaxed">
              {permissionError}
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button 
              onClick={() => {
                setConnectionAttempted(false);
                setPermissionError(null);
                requestAudioPermissionAndStart();
              }}
              className="bg-[#3B82F6] hover:bg-[#2563EB] text-white"
              size="sm"
            >
              Try Again
            </Button>
            <Button 
              onClick={() => router.push("/scenario")}
              variant="outline"
              size="sm"
              className="border-gray-600 text-gray-300 hover:bg-gray-800"
            >
              Go Back
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Show connection error state
  if (error) {
    return (
      <div className="fixed inset-0 bg-[#0F0F0F] flex flex-col items-center justify-center px-4">
        <div className="text-center space-y-6 max-w-md">
          <div className="w-16 h-16 mx-auto rounded-full bg-red-500/20 flex items-center justify-center">
            <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8V4l3 3H9l3-3v4M6 18h12a2 2 0 002-2v-5a2 2 0 00-2-2H6a2 2 0 00-2 2v5a2 2 0 002 2z" />
            </svg>
          </div>
          
          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-white">Connection Error</h2>
            <p className="text-gray-400 text-sm leading-relaxed">
              {error}
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button 
              onClick={() => {
                setConnectionAttempted(false);
                requestAudioPermissionAndStart();
              }}
              className="bg-[#3B82F6] hover:bg-[#2563EB] text-white"
              size="sm"
            >
              Retry Connection
            </Button>
            <Button 
              onClick={() => router.push("/scenario")}
              variant="outline"
              size="sm"
              className="border-gray-600 text-gray-300 hover:bg-gray-800"
            >
              Go Back
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Main chat interface
  return (
    <div className="fixed inset-0 bg-[#0F0F0F] flex flex-col">
      {/* Header with End Conversation button */}
      <div className="absolute top-4 right-4 z-10">
        <Button
          onClick={handleEndConversation}
          variant="ghost"
          size="sm"
          className="text-white/60 hover:text-white hover:bg-white/10 transition-colors"
        >
          End Conversation
        </Button>
      </div>

      {/* Main content area - centered visualizer */}
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-sm md:max-w-md lg:max-w-lg">
          <AudioVisualizer 
            isPlaying={isConnected && !isInitializing}
            audioStream={!isAITalking ? audioStream || undefined : undefined}
          />
        </div>
      </div>

      {/* Bottom status area */}
      <div className="pb-8 pt-4">
        <div className="text-center space-y-2">
          {/* Main status text */}
          <p className="text-white/80 text-sm font-medium">
            {getStatusText()}
          </p>
          
          {/* DEBUG: Connection Status */}
          <div className="bg-gray-800/50 p-3 rounded-lg text-xs text-left max-w-md mx-auto">
            <div className="text-white/60 font-mono space-y-1">
              <div>🔗 Connected: <span className={isConnected ? "text-green-400" : "text-red-400"}>{isConnected ? "YES" : "NO"}</span></div>
              <div>🎤 Audio Stream: <span className={audioStream ? "text-green-400" : "text-red-400"}>{audioStream ? "ACTIVE" : "NONE"}</span></div>
              <div>🤖 AI Talking: <span className={isAITalking ? "text-blue-400" : "text-gray-400"}>{isAITalking ? "YES" : "NO"}</span></div>
              <div>📋 Scenario ID: <span className="text-yellow-400">{scenarioId || "NONE"}</span></div>
              <div>⚡ Initializing: <span className={isInitializing ? "text-orange-400" : "text-gray-400"}>{isInitializing ? "YES" : "NO"}</span></div>
              <div>🔄 Connection Attempted: <span className={connectionAttempted ? "text-yellow-400" : "text-gray-400"}>{connectionAttempted ? "YES" : "NO"}</span></div>
              <div>💬 Messages: <span className="text-purple-400">{messages.length}</span></div>
              {error && (
                <div className="text-red-400 mt-2">
                  ❌ Error: {error}
                </div>
              )}
              {permissionError && (
                <div className="text-red-400 mt-2">
                  🚫 Permission: {permissionError}
                </div>
              )}
            </div>
          </div>
          
          {/* Additional info */}
          {isConnected && messages.length > 0 && (
            <p className="text-white/40 text-xs">
              {messages.length} message{messages.length === 1 ? '' : 's'} exchanged
            </p>
          )}
          
          {/* Character info for context */}
          {isConnected && (
            <p className="text-white/30 text-xs mt-3">
              Chatting with {scenarioData.characterName}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}