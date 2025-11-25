export enum FocusState {
  IDLE = 'IDLE',
  FOCUSED = 'FOCUSED',
  DISTRACTED = 'DISTRACTED',
  ABSENT = 'ABSENT'
}

export interface AnalysisResult {
  isFocused: boolean;
  state: FocusState;
  phoneDetected: boolean;
  message: string;
  confidence: number;
}

export interface SessionStats {
  totalStudyTime: number; // in seconds
  distractionCount: number;
  phoneDetectionCount: number;
  lastFocusCheck: Date | null;
}

export interface AnalysisLog {
  id: string;
  timestamp: Date;
  result: AnalysisResult;
}