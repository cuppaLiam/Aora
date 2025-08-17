"use client";

import { useState, useEffect, useRef, useCallback } from 'react';
import { calculateScores, generateEndingMessage } from './scoring';

interface Message {
  id: string;
  speaker: 'user' | 'ai';
  content: string;
  comfortScore?: number;
  interestScore?: number;
  timestamp: Date;
}

interface ConversationState {
  isConnected: boolean;
  isAITalking: boolean;
  audioStream: MediaStream | null;
  messages: Message[];
  sessionId: string | null;
  error: string | null;
}

interface UseRealtimeConversationProps {
  scenarioId: string;
  systemPrompt: string;
  characterName: string;
}

export function useRealtimeConversation({ 
  scenarioId, 
  systemPrompt, 
  characterName 
}: UseRealtimeConversationProps) {
  const [state, setState] = useState<ConversationState>({
    isConnected: false,
    isAITalking: false,
    audioStream: null,
    messages: [],
    sessionId: null,
    error: null
  });

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dataChannelRef = useRef<RTCDataChannel | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const conversationStartTime = useRef<Date | null>(null);
  const turnCounter = useRef(0);

  const updateState = useCallback((updates: Partial<ConversationState>) => {
    setState(prev => ({ ...prev, ...updates }));
  }, []);

  // Create database session
  const createSession = useCallback(async () => {
    try {
      const response = await fetch('/api/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ scenarioId }),
      });

      if (!response.ok) {
        throw new Error('Failed to create session');
      }

      const newSession = await response.json();
      updateState({ sessionId: newSession.id });
      return newSession.id;
    } catch (error) {
      console.error('Failed to create session:', error);
      updateState({ error: 'Failed to create conversation session' });
      return null;
    }
  }, [scenarioId, updateState]);

  // Store message in database
  const storeMessage = useCallback(async (
    content: string, 
    speaker: 'user' | 'ai', 
    comfortScore?: number, 
    interestScore?: number
  ) => {
    if (!state.sessionId) return null;

    try {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionId: state.sessionId,
          speaker,
          content,
          comfortScore,
          interestScore
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to store message');
      }

      const newMessage = await response.json();

      const messageWithDate: Message = {
        id: newMessage.id,
        speaker: newMessage.speaker as 'user' | 'ai',
        content: newMessage.content,
        comfortScore: newMessage.comfortScore || undefined,
        interestScore: newMessage.interestScore || undefined,
        timestamp: new Date(newMessage.timestamp) || new Date()
      };

      updateState({ 
        messages: [...state.messages, messageWithDate] 
      });

      return messageWithDate;
    } catch (error) {
      console.error('Failed to store message:', error);
      return null;
    }
  }, [state.sessionId, state.messages, updateState]);

  // Calculate scores after AI message and check for ending
  const processAIMessage = useCallback(async (content: string) => {
    if (!conversationStartTime.current) return;

    const duration = (Date.now() - conversationStartTime.current.getTime()) / (1000 * 60);
    
    const conversationContext = {
      messages: state.messages.map(m => ({
        speaker: m.speaker,
        content: m.content,
        timestamp: m.timestamp
      })),
      conversationDuration: duration,
      currentTurn: turnCounter.current
    };

    const scores = calculateScores(conversationContext);
    
    // Store AI message with scores
    await storeMessage(content, 'ai', scores.comfort, scores.interest);

    // Check if conversation should end
    if (scores.shouldEndConversation && scores.endReason) {
      const endingMessage = generateEndingMessage(scores.endReason, characterName);
      
      // Send ending message through WebRTC data channel
      if (dataChannelRef.current && dataChannelRef.current.readyState === 'open') {
        dataChannelRef.current.send(JSON.stringify({
          type: 'conversation.item.create',
          item: {
            type: 'message',
            role: 'assistant',
            content: [{
              type: 'input_text',
              text: endingMessage
            }]
          }
        }));
      }
      
      // End conversation after a brief delay
      setTimeout(() => {
        endConversation();
      }, 3000);
    }
  }, [state.messages, storeMessage, characterName]);

  // Setup WebRTC connection to OpenAI Realtime API
  const setupRealtimeConnection = async () => {
    try {
      console.log('🚀 Starting WebRTC realtime connection setup...');
      
      // Get user media first
      console.log('🎤 Requesting user media...');
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: { 
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true 
        } 
      });
      console.log('✅ Got user media stream:', stream);
      updateState({ audioStream: stream });

      // Get ephemeral key from our API
      console.log('🔑 Fetching ephemeral key from API...');
      const response = await fetch('/api/realtime-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to get ephemeral key: ${response.status} ${response.statusText}`);
      }

      const sessionData = await response.json();
      console.log('✅ Got ephemeral session:', { 
        id: sessionData.id, 
        expires_at: sessionData.client_secret?.expires_at 
      });

      const ephemeralKey = sessionData.client_secret.value;

      // Create RTCPeerConnection
      console.log('🔗 Creating RTCPeerConnection...');
      const pc = new RTCPeerConnection();
      pcRef.current = pc;

      // Set up audio element for output
      const audioEl = document.createElement('audio');
      audioEl.autoplay = true;
      audioEl.controls = false;
      audioEl.style.display = 'none';
      audioEl.muted = false;
      audioEl.volume = 1.0;
      document.body.appendChild(audioEl);

      // Handle remote audio
      pc.ontrack = (event) => {
        console.log('🔊 Received remote audio track:', event.track.kind, event.streams.length);
        if (event.track.kind === 'audio') {
          audioEl.srcObject = event.streams[0];
          audioEl.play().then(() => {
            console.log('✅ Audio playback started successfully');
            updateState({ isAITalking: true });
          }).catch(err => {
            console.error('❌ Audio playback failed:', err);
          });
        }
      };

      // Add local audio stream
      stream.getAudioTracks().forEach(track => {
        console.log('🎙️ Adding local audio track to peer connection:', track.enabled, track.readyState);
        pc.addTrack(track, stream);
        
        // Ensure track is enabled and not muted
        track.enabled = true;
        console.log('✅ Local audio track configured:', {
          enabled: track.enabled,
          muted: track.muted,
          readyState: track.readyState,
          label: track.label
        });
      });

      // Set up data channel for commands
      const dataChannel = pc.createDataChannel('oai-events');
      dataChannelRef.current = dataChannel;

      dataChannel.onopen = () => {
        console.log('📡 Data channel opened');
        updateState({ isConnected: true, error: null });
        
        // Configure session via data channel
        const sessionConfig = {
          type: 'session.update',
          session: {
            modalities: ['text', 'audio'],
            instructions: systemPrompt,
            voice: 'alloy',
            input_audio_format: 'pcm16',
            output_audio_format: 'pcm16',
            turn_detection: {
              type: 'server_vad',
              threshold: 0.3,
              prefix_padding_ms: 300,
              silence_duration_ms: 500
            },
            input_audio_transcription: {
              model: 'whisper-1'
            }
          }
        };
        
        console.log('📤 Sending session config via data channel:', sessionConfig);
        dataChannel.send(JSON.stringify(sessionConfig));
        
        // Start the conversation with a greeting
        setTimeout(() => {
          const startMessage = {
            type: 'conversation.item.create',
            item: {
              type: 'message',
              role: 'user',
              content: [{
                type: 'input_text',
                text: 'Hello! I\'m ready to practice conversation. Please introduce yourself and start our chat.'
              }]
            }
          };
          console.log('💬 Sending conversation starter:', startMessage);
          dataChannel.send(JSON.stringify(startMessage));
          
          // Request a response
          const responseRequest = {
            type: 'response.create'
          };
          console.log('🗣️ Requesting AI response');
          dataChannel.send(JSON.stringify(responseRequest));
        }, 1000);
      };

      dataChannel.onmessage = (event) => {
        try {
          console.log('📥 Data channel message received:', event.data);
          const data = JSON.parse(event.data);
          console.log('📨 Parsed message type:', data.type, 'Full data:', data);
          
          // Handle different message types
          switch (data.type) {
            case 'error':
              console.error('❌ OpenAI Error received:', data.error);
              updateState({ error: `OpenAI Error: ${data.error.message || 'Unknown error'}` });
              break;
              
            case 'session.created':
              console.log('✅ Session created successfully:', data);
              break;
              
            case 'session.updated':
              console.log('✅ Session updated successfully:', data);
              break;
              
            case 'response.audio.delta':
              console.log('🔊 Received audio response');
              updateState({ isAITalking: true });
              break;
              
            case 'response.audio.done':
              console.log('🔇 Audio response completed');
              updateState({ isAITalking: false });
              break;
              
            case 'input_audio_buffer.speech_started':
              console.log('🎤 User started speaking');
              updateState({ isAITalking: false });
              break;
              
            case 'input_audio_buffer.speech_stopped':
              console.log('🔇 User stopped speaking');
              break;
              
            case 'conversation.item.input_audio_transcription.completed':
              console.log('📝 Audio transcribed:', data.transcript);
              break;
              
            case 'conversation.item.input_audio_transcription.failed':
              console.error('❌ Audio transcription failed:', data.error);
              break;
              
            default:
              console.log('ℹ️ Unhandled message type:', data.type, 'Data:', data);
              break;
          }
        } catch (error) {
          console.error('💥 Error processing data channel message:', error, 'Raw data:', event.data);
        }
      };

      dataChannel.onerror = (error) => {
        console.error('🚫 Data channel error:', error);
        updateState({ error: 'Data channel error occurred' });
      };

      // Create offer and set local description
      console.log('📋 Creating SDP offer...');
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      // Send offer to OpenAI WebRTC endpoint
      console.log('📤 Sending offer to OpenAI...');
      const answerResponse = await fetch(`https://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview-2024-12-17`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${ephemeralKey}`,
          'Content-Type': 'application/sdp',
        },
        body: offer.sdp,
      });

      if (!answerResponse.ok) {
        throw new Error(`WebRTC offer failed: ${answerResponse.status}`);
      }

      const answerSdp = await answerResponse.text();
      console.log('📥 Received SDP answer from OpenAI');

      // Set remote description
      await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp });
      console.log('✅ WebRTC connection established');

    } catch (error) {
      console.error('💥 WebRTC setup failed:', error);
      updateState({ 
        error: error instanceof Error ? error.message : 'Failed to setup WebRTC connection',
        isConnected: false 
      });
    }
  };

  // Setup audio recording to send to OpenAI
  // const setupAudioRecording = (stream: MediaStream, ws: WebSocket) => {
  //   // TODO: Implement audio recording later
  //   console.log('Audio recording setup - temporarily disabled');
  // };

  // Play AI audio chunks
  const playAudioChunk = (audioData: string) => {
    try {
      updateState({ isAITalking: true });
      console.log('Received AI audio chunk, length:', audioData.length);
      
      // For now, just log that we received audio
      // TODO: Implement proper audio playback
      
    } catch (error) {
      console.error('Failed to play audio chunk:', error);
    }
  };

  // Start conversation
  const startConversation = useCallback(async () => {
    try {
      const sessionId = await createSession();
      if (!sessionId) return;

      conversationStartTime.current = new Date();
      turnCounter.current = 0;
      
      await setupRealtimeConnection();
    } catch (error) {
      console.error('Failed to start conversation:', error);
      updateState({ error: 'Failed to start conversation' });
    }
  }, [createSession, updateState]);

  // End conversation
  const endConversation = useCallback(async () => {
    try {
      // Update session status
      if (state.sessionId) {
        await fetch(`/api/sessions/${state.sessionId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ status: 'completed' }),
        });
      }

      // Clean up WebRTC
      if (pcRef.current) {
        pcRef.current.close();
        pcRef.current = null;
      }
      
      if (dataChannelRef.current) {
        dataChannelRef.current.close();
        dataChannelRef.current = null;
      }

      // Clean up audio context
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }

      // Clean up media recorder
      if (mediaRecorderRef.current) {
        mediaRecorderRef.current.stop();
        mediaRecorderRef.current = null;
      }

      // Clean up audio stream
      if (state.audioStream) {
        state.audioStream.getTracks().forEach(track => track.stop());
      }

      updateState({
        isConnected: false,
        isAITalking: false,
        audioStream: null,
        error: null
      });

      conversationStartTime.current = null;
      turnCounter.current = 0;

    } catch (error) {
      console.error('Failed to end conversation:', error);
    }
  }, [state.sessionId, state.audioStream, updateState]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      endConversation();
    };
  }, [endConversation]);

  return {
    isConnected: state.isConnected,
    isAITalking: state.isAITalking,
    audioStream: state.audioStream,
    messages: state.messages,
    error: state.error,
    startConversation,
    endConversation
  };
}