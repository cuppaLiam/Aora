interface ConversationContext {
  messages: Array<{
    speaker: 'user' | 'ai';
    content: string;
    timestamp: Date;
  }>;
  conversationDuration: number; // in minutes
  currentTurn: number;
}

interface ScoreResult {
  comfort: number; // 1-10
  interest: number; // 1-10
  shouldEndConversation: boolean;
  endReason?: 'low_comfort' | 'low_interest' | 'natural_ending';
}

/**
 * Calculate comfort and interest scores based on conversation context
 * Comfort: How comfortable/safe the user seems to feel (1-10)
 * Interest: How engaged/interested both parties seem (1-10)
 */
export function calculateScores(context: ConversationContext): ScoreResult {
  const { messages, conversationDuration, currentTurn } = context;
  
  // Get recent messages for analysis
  const recentMessages = messages.slice(-6); // Last 6 messages
  const userMessages = recentMessages.filter(m => m.speaker === 'user');
  const aiMessages = recentMessages.filter(m => m.speaker === 'ai');
  
  // Calculate base comfort score
  let comfort = calculateComfortScore(userMessages, aiMessages);
  
  // Calculate base interest score with exponential decay over time
  let interest = calculateInterestScore(userMessages, aiMessages, conversationDuration, currentTurn);
  
  // Determine if conversation should end
  const shouldEnd = shouldEndConversation(comfort, interest, conversationDuration);
  
  return {
    comfort: Math.max(1, Math.min(10, Math.round(comfort))),
    interest: Math.max(1, Math.min(10, Math.round(interest))),
    shouldEndConversation: shouldEnd.shouldEnd,
    endReason: shouldEnd.reason
  };
}

function calculateComfortScore(userMessages: any[], aiMessages: any[]): number {
  let comfortScore = 7; // Start with neutral comfort
  
  if (userMessages.length === 0) return comfortScore;
  
  const lastUserMessage = userMessages[userMessages.length - 1]?.content.toLowerCase() || '';
  
  // Positive comfort indicators
  const positiveIndicators = [
    'thanks', 'thank you', 'great', 'awesome', 'cool', 'nice', 
    'interesting', 'fun', 'enjoy', 'like', 'love', 'good', 'yes'
  ];
  
  // Negative comfort indicators
  const negativeIndicators = [
    'uncomfortable', 'weird', 'strange', 'stop', 'no', 'don\'t',
    'awkward', 'inappropriate', 'concerned', 'worried', 'confused'
  ];
  
  // Check for positive indicators
  positiveIndicators.forEach(indicator => {
    if (lastUserMessage.includes(indicator)) {
      comfortScore += 0.5;
    }
  });
  
  // Check for negative indicators (stronger impact)
  negativeIndicators.forEach(indicator => {
    if (lastUserMessage.includes(indicator)) {
      comfortScore -= 1.5;
    }
  });
  
  // Message length analysis (very short responses may indicate discomfort)
  const avgUserMessageLength = userMessages.reduce((sum, msg) => sum + msg.content.length, 0) / userMessages.length;
  if (avgUserMessageLength < 10) {
    comfortScore -= 1;
  } else if (avgUserMessageLength > 50) {
    comfortScore += 0.5;
  }
  
  // Conversation flow analysis
  if (userMessages.length >= 2) {
    const previousUserMessage = userMessages[userMessages.length - 2]?.content.toLowerCase() || '';
    const isRepetitive = previousUserMessage === lastUserMessage;
    if (isRepetitive) {
      comfortScore -= 1;
    }
  }
  
  return comfortScore;
}

function calculateInterestScore(userMessages: any[], aiMessages: any[], duration: number, turn: number): number {
  let interestScore = 8; // Start with high interest
  
  // Apply exponential decay over time
  const timeDecayFactor = Math.exp(-duration / 15); // Decay over 15 minutes
  const turnDecayFactor = Math.exp(-turn / 20); // Decay after 20 turns
  
  interestScore *= (timeDecayFactor + turnDecayFactor) / 2;
  
  if (userMessages.length === 0) return interestScore;
  
  const lastUserMessage = userMessages[userMessages.length - 1]?.content.toLowerCase() || '';
  
  // High interest indicators
  const highInterestIndicators = [
    'tell me more', 'really?', 'wow', 'fascinating', 'interesting',
    'how', 'why', 'what', 'where', 'when', '?'
  ];
  
  // Low interest indicators
  const lowInterestIndicators = [
    'ok', 'sure', 'yeah', 'uh huh', 'mhmm', 'i see', 'bye', 'gotta go',
    'need to leave', 'time to go'
  ];
  
  // Boost for questions and engagement
  highInterestIndicators.forEach(indicator => {
    if (lastUserMessage.includes(indicator)) {
      interestScore += 1;
    }
  });
  
  // Reduce for disengagement
  lowInterestIndicators.forEach(indicator => {
    if (lastUserMessage.includes(indicator)) {
      interestScore -= 1.5;
    }
  });
  
  // Message frequency analysis
  if (userMessages.length >= 2) {
    const timeBetweenMessages = userMessages[userMessages.length - 1].timestamp.getTime() - 
                                userMessages[userMessages.length - 2].timestamp.getTime();
    const minutesBetween = timeBetweenMessages / (1000 * 60);
    
    if (minutesBetween > 2) {
      interestScore -= 1; // Long pauses suggest disinterest
    }
  }
  
  // Conversation depth analysis
  const averageMessageLength = userMessages.reduce((sum, msg) => sum + msg.content.length, 0) / userMessages.length;
  if (averageMessageLength > 30) {
    interestScore += 0.5; // Longer messages suggest engagement
  }
  
  return Math.max(1, interestScore);
}

function shouldEndConversation(comfort: number, interest: number, duration: number): { 
  shouldEnd: boolean; 
  reason?: 'low_comfort' | 'low_interest' | 'natural_ending' 
} {
  // End immediately if comfort is too low
  if (comfort < 3) {
    return { shouldEnd: true, reason: 'low_comfort' };
  }
  
  // Calculate interest threshold with exponential decay
  const baseInterestThreshold = 5;
  const timeDecayFactor = Math.exp(-duration / 10); // Threshold decreases over 10 minutes
  const currentInterestThreshold = baseInterestThreshold * timeDecayFactor + 2; // Minimum threshold of 2
  
  if (interest < currentInterestThreshold) {
    return { shouldEnd: true, reason: 'low_interest' };
  }
  
  // Natural ending after extended conversation with declining interest
  if (duration > 10 && interest < 6) {
    return { shouldEnd: true, reason: 'natural_ending' };
  }
  
  return { shouldEnd: false };
}

/**
 * Generate a natural conversation ending based on the reason
 */
export function generateEndingMessage(reason: string, characterName: string): string {
  const endings = {
    low_comfort: [
      `I hope you're feeling okay. Take care!`,
      `I want to make sure you're comfortable. Have a good day!`,
      `Let me know if there's anything else I can help with later.`
    ],
    low_interest: [
      `Well, it was nice chatting with you!`,
      `I should probably get back to work. Thanks for stopping by!`,
      `Enjoy the rest of your day!`
    ],
    natural_ending: [
      `It's been really great talking with you! Come back anytime.`,
      `I've really enjoyed our conversation. Hope to see you again soon!`,
      `Thanks for the lovely chat! Take care!`
    ]
  };
  
  const messageOptions = endings[reason as keyof typeof endings] || endings.natural_ending;
  const randomMessage = messageOptions[Math.floor(Math.random() * messageOptions.length)];
  
  return randomMessage;
}