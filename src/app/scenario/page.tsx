"use client";

import { useRouter } from "next/navigation";
import ScenarioCard from "@/components/ScenarioCard";
import scenarioData from "@/data/scenarios.json";

export default function ScenarioPage() {
  const router = useRouter();

  const handleBeginConversation = () => {
    // Store scenario ID in localStorage for the chat session
    localStorage.setItem("currentScenarioId", scenarioData.id);
    router.push("/chat");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <ScenarioCard 
        scenario={scenarioData} 
        onBeginConversation={handleBeginConversation}
      />
    </div>
  );
}