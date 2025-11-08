import React from 'react';
import { MarkdownContent } from './MarkdownContent';
import { ChatIcon } from './icons/ChatIcon';
import { SaveIcon } from './icons/SaveIcon';

interface PlantAnalysisProps {
  analysis: string;
  onAskFollowUp: () => void;
  onSavePlant: () => void;
  isSaved: boolean;
}

export const PlantAnalysis: React.FC<PlantAnalysisProps> = ({ analysis, onAskFollowUp, onSavePlant, isSaved }) => {
  const getPlantName = () => {
    const match = analysis.match(/\*\*Common Name\(s\):\*\*([^\n]*)/);
    return match ? match[1].trim().split(',')[0] : 'Unknown Plant';
  };

  return (
    <div className="bg-gray-800 rounded-lg p-6 w-full max-w-2xl mx-auto shadow-lg text-white">
      <div className="flex justify-between items-start mb-4">
        <h2 className="text-2xl font-bold text-green-400">{getPlantName()} Analysis</h2>
        <div className="flex gap-2">
          <button
            onClick={onAskFollowUp}
            className="flex items-center gap-2 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded-full text-green-300 font-semibold transition-colors text-sm"
            title="Ask follow-up questions"
          >
            <ChatIcon className="w-5 h-5" />
            <span>Chat</span>
          </button>
          <button
            onClick={onSavePlant}
            disabled={isSaved}
            className="flex items-center gap-2 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded-full text-green-300 font-semibold transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            title={isSaved ? "Already saved" : "Save this analysis"}
          >
            <SaveIcon className="w-5 h-5" />
            <span>{isSaved ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      </div>
      <div className="bg-black/20 p-4 rounded-md">
        <MarkdownContent content={analysis} />
      </div>
    </div>
  );
};
