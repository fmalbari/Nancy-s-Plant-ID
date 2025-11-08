import React from 'react';
import { TrashIcon } from './icons/TrashIcon';
import { LeafIcon } from './icons/LeafIcon';

export interface SavedPlant {
  name: string;
  analysis: string;
  savedAt: string;
}

interface SavedPlantsProps {
  savedPlants: SavedPlant[];
  onSelectPlant: (plant: SavedPlant) => void;
  onDeletePlant: (savedAt: string) => void;
}

export const SavedPlants: React.FC<SavedPlantsProps> = ({ savedPlants, onSelectPlant, onDeletePlant }) => {
  if (savedPlants.length === 0) {
    return (
      <div className="text-center p-8 bg-gray-800 rounded-lg max-w-md mx-auto">
        <LeafIcon className="w-16 h-16 mx-auto text-gray-600" />
        <h3 className="mt-4 text-xl font-semibold text-gray-300">No Saved Plants Yet</h3>
        <p className="mt-2 text-gray-500">Analyze a plant photo to save its details here for future reference.</p>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-lg p-4 w-full max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold text-green-400 mb-4 px-2">My Garden</h2>
      <ul className="space-y-2">
        {savedPlants.sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()).map((plant) => (
          <li key={plant.savedAt} className="flex items-center justify-between p-3 rounded-md hover:bg-gray-700/50 transition-colors group">
            <button onClick={() => onSelectPlant(plant)} className="flex items-center gap-4 text-left flex-grow">
              <div className="w-10 h-10 bg-green-900/50 rounded-full flex items-center justify-center flex-shrink-0">
                <LeafIcon className="w-6 h-6 text-green-400" />
              </div>
              <div>
                <p className="font-semibold text-gray-100">{plant.name}</p>
                <p className="text-sm text-gray-400">Saved on {new Date(plant.savedAt).toLocaleDateString()}</p>
              </div>
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onDeletePlant(plant.savedAt); }}
              className="p-2 rounded-full hover:bg-red-500/20 text-gray-500 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 flex-shrink-0"
              aria-label={`Delete ${plant.name}`}
            >
              <TrashIcon className="w-5 h-5" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};
