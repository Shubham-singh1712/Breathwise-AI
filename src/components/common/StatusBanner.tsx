import React from 'react';
import { Activity, AlertTriangle, Database } from 'lucide-react';

interface StatusBannerProps {
  dataSource: {
    type: 'live' | 'demonstration';
    provider: string;
    details: string;
  };
  onSelectScenario: (scenarioKey: string) => void;
  activeScenario?: string;
}

export function StatusBanner({ dataSource, onSelectScenario, activeScenario }: StatusBannerProps) {
  return null;
}
