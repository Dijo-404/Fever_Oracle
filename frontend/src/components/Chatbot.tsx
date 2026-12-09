import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
// import { ScrollArea } from "@/components/ui/scroll-area";
import { Check, Loader2, Send } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface Message {
  id: string;
  text: string;
  sender: "bot" | "user";
  timestamp: Date;
  question?: any;
  analysis?: any;
}

interface ChatbotProps {
  onComplete?: (analysis: any) => void;
}

export const Chatbot = ({ onComplete }: ChatbotProps) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState<string>("start");
  const [sessionData, setSessionData] = useState<Record<string, any>>({});
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    startSession();
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const startSession = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/chatbot/start-session`, {
        method: "POST",
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('fever_oracle_auth') ? JSON.parse(localStorage.getItem('fever_oracle_auth')!).token : ''}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to start session');
      }
      
      const data = await response.json();
      
      setSessionId(data.session_id);
      if (data.next_question) {
        addMessage(data.next_question.question, "bot", data.next_question);
        setCurrentStep(data.next_question.key || "start");
      }
    } catch (err) {
      console.error("Error starting session:", err);
      setError("Failed to start chatbot session");
    } finally {
      setLoading(false);
    }
  };

  const addMessage = (text: string, sender: "bot" | "user", question?: any, analysis?: any) => {
    const message: Message = {
      id: Date.now().toString(),
      text,
      sender,
      timestamp: new Date(),
      question,
      analysis,
    };
    setMessages((prev) => [...prev, message]);
  };

  const handleSend = async () => {
    if (!input.trim() || loading || completed || !sessionId) return;

    const userMessage = input.trim();
    setInput("");
    addMessage(userMessage, "user");

    try {
      setLoading(true);
      setError(null);

      const auth = localStorage.getItem('fever_oracle_auth');
      const token = auth ? JSON.parse(auth).token : '';

      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/chatbot/message`, {
        method: "POST",
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          session_id: sessionId,
          message: userMessage,
          current_step: currentStep,
          session_data: sessionData,
        }),
      });
      
      if (!res.ok) {
        throw new Error('Failed to send message');
      }
      
      const response = await res.json();

      // Update session data
      if (response.session_data) {
        setSessionData(response.session_data);
      }

      // Update current step
      if (response.next_question) {
        setCurrentStep(response.next_question.key || "");
        addMessage(response.message, "bot", response.next_question);
      } else if (response.completed && response.analysis) {
        setCompleted(true);
        addMessage(response.message, "bot", undefined, response.analysis);
        
        // Submit report
        try {
          const auth = localStorage.getItem('fever_oracle_auth');
          const token = auth ? JSON.parse(auth).token : '';
          
          await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/chatbot/submit-report`, {
            method: "POST",
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              session_id: sessionId,
              session_data: sessionData,
              analysis: response.analysis,
            }),
          });
        } catch (err) {
          console.error("Error submitting report:", err);
        }

        if (onComplete) {
          onComplete(response.analysis);
        }
      }
    } catch (err) {
      console.error("Error sending message:", err);
      setError("Failed to send message. Please try again.");
    } finally {
      setLoading(false);
      if (inputRef.current) {
        inputRef.current.focus();
      }
    }
  };

  const handleChoice = (choice: string) => {
    setInput(choice);
    setTimeout(() => handleSend(), 100);
  };

  const handleMultiChoice = (option: string) => {
    const current = sessionData[currentStep] || [];
    const updated = current.includes(option)
      ? current.filter((o: string) => o !== option)
      : [...current, option];
    setSessionData({ ...sessionData, [currentStep]: updated });
  };

  const renderQuestionOptions = (question: any) => {
    if (!question) return null;

    if (question.type === "yes_no") {
      return (
        <div className="flex gap-2 mt-2">
          <Button size="sm" variant="outline" onClick={() => handleChoice("Yes")}>
            Yes
          </Button>
          <Button size="sm" variant="outline" onClick={() => handleChoice("No")}>
            No
          </Button>
        </div>
      );
    }

    if (question.type === "choice" && question.options) {
      return (
        <div className="flex flex-wrap gap-2 mt-2">
          {question.options.map((option: string) => (
            <Button
              key={option}
              size="sm"
              variant="outline"
              onClick={() => handleChoice(option)}
            >
              {option}
            </Button>
          ))}
        </div>
      );
    }

    if (question.type === "multi_choice" && question.options) {
      const selected = sessionData[currentStep] || [];
      return (
        <div className="flex flex-wrap gap-2 mt-2">
          {question.options.map((option: string) => (
            <Button
              key={option}
              size="sm"
              variant={selected.includes(option) ? "default" : "outline"}
              onClick={() => handleMultiChoice(option)}
            >
              {option}
              {selected.includes(option) && <Check className="h-4 w-4" />}
            </Button>
          ))}
          {selected.length > 0 && (
            <Button
              size="sm"
              className="ml-auto"
              onClick={() => {
                setSessionData({ ...sessionData, [currentStep]: selected });
                handleSend();
              }}
            >
              Continue
            </Button>
          )}
        </div>
      );
    }

    return null;
  };

  const renderAnalysis = (analysis: any) => {
    if (!analysis) return null;

    return (
      <div className="mt-3 space-y-2 border-t pt-3 text-sm">
        <div className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground">Suspected fever type</span>
          <Badge variant="outline">{analysis.suspected_fever_type}</Badge>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground">Risk score</span>
          <Badge
            variant={
              analysis.risk_score > 70
                ? "high"
                : analysis.risk_score > 50
                ? "medium"
                : "low"
            }
            className="font-mono"
          >
            {analysis.risk_score}/100
          </Badge>
        </div>
        {analysis.confidence && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Confidence</span>
            <span className="font-mono tabular-nums">{analysis.confidence}%</span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex h-full flex-col rounded-lg border bg-card p-5">
      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="max-h-[480px] flex-1 overflow-y-auto pr-4" ref={scrollRef}>
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-lg p-3 ${
                  message.sender === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                }`}
              >
                <p className="whitespace-pre-wrap text-sm">{message.text}</p>
                {message.question && renderQuestionOptions(message.question)}
                {message.analysis && renderAnalysis(message.analysis)}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="rounded-lg bg-muted p-3">
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              </div>
            </div>
          )}
        </div>
      </div>

      {!completed && (
        <div className="mt-4 flex gap-2">
          <Input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Your answer"
            disabled={loading}
          />
          <Button onClick={handleSend} disabled={loading || !input.trim()} aria-label="Send">
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
      )}

      {completed && (
        <div className="mt-4 flex items-center justify-center gap-2 rounded-lg border p-4">
          <span className="h-2 w-2 rounded-full bg-success" />
          <p className="text-sm text-muted-foreground">
            Assessment complete. Report has been saved.
          </p>
        </div>
      )}
    </div>
  );
};

export default Chatbot;

