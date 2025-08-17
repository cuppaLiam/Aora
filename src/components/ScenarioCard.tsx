import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";

interface ScenarioCardProps {
  scenario: {
    id: string;
    title: string;
    characterName: string;
    characterDescription: string;
    setting: string;
    characterImageUrl?: string;
    summary: string;
  };
  onBeginConversation: () => void;
}

export default function ScenarioCard({ scenario, onBeginConversation }: ScenarioCardProps) {
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="space-y-4">
        {scenario.characterImageUrl ? (
          <div className="w-32 h-32 mx-auto rounded-full overflow-hidden bg-muted">
            <Image
              src={scenario.characterImageUrl}
              alt={scenario.characterName}
              width={128}
              height={128}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="w-32 h-32 mx-auto rounded-full bg-gradient-to-br from-purple-400 to-blue-500 flex items-center justify-center">
            <span className="text-2xl font-bold text-white">
              {scenario.characterName.charAt(0)}
            </span>
          </div>
        )}
        
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold">{scenario.title}</h2>
          <h3 className="text-lg font-semibold text-muted-foreground">
            {scenario.characterName}
          </h3>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4 text-center">
        <p className="text-muted-foreground">
          {scenario.characterDescription}
        </p>
        
        <div className="border-t pt-4">
          <p className="text-sm font-medium text-muted-foreground mb-2">
            Setting
          </p>
          <p className="text-sm">
            {scenario.setting}
          </p>
        </div>
        
        <div className="border-t pt-4">
          <p className="text-sm">
            {scenario.summary}
          </p>
        </div>
      </CardContent>
      
      <CardFooter>
        <Button 
          onClick={onBeginConversation}
          className="w-full bg-[#3B82F6] hover:bg-[#2563EB] text-white"
          size="lg"
        >
          Begin Conversation
        </Button>
      </CardFooter>
    </Card>
  );
}