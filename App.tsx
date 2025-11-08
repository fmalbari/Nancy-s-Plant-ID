import React, { useState, useCallback, useEffect } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { analyzePlantImage } from './services/geminiService';
import { PlantAnalysis } from './components/PlantAnalysis';
import { Chatbot } from './components/Chatbot';
import { LeafIcon } from './components/icons/LeafIcon';
import { SavedPlants, SavedPlant } from './components/SavedPlants';

type View = 'uploader' | 'analysis' | 'chat' | 'saved';

// Custom hook for localStorage
const useLocalStorage = <T,>(key: string, initialValue: T): [T, (value: T | ((val: T) => T)) => void] => {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(error);
      return initialValue;
    }
  });

  const setValue = (value: T | ((val: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(error);
    }
  };

  return [storedValue, setValue];
};


const App: React.FC = () => {
  const [uploadedImage, setUploadedImage] = useState<File | null>(null);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View>('uploader');
  const [chatInitialMessage, setChatInitialMessage] = useState<string | null>(null);
  const [savedPlants, setSavedPlants] = useLocalStorage<SavedPlant[]>('savedPlants', []);
  const [currentPlant, setCurrentPlant] = useState<SavedPlant | null>(null);

  const uploadedImageUrl = uploadedImage ? URL.createObjectURL(uploadedImage) : null;
  
  const handleImageSelect = useCallback(async (file: File) => {
    setUploadedImage(file);
    setIsAnalyzing(true);
    setError(null);
    setAnalysisResult(null);
    setView('uploader'); // Stay on uploader view while analyzing

    try {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onloadend = async () => {
        const base64String = (reader.result as string).split(',')[1];
        const result = await analyzePlantImage(base64String, file.type);
        setAnalysisResult(result);
        setCurrentPlant(null); // It's a new analysis, not one from saved list
        setView('analysis');
      };
      reader.onerror = () => {
        throw new Error("Failed to read file");
      };
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "An unknown error occurred during analysis.");
      setUploadedImage(null); // Clear image on error
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  const clearImage = useCallback(() => {
    setUploadedImage(null);
    setAnalysisResult(null);
    setError(null);
    setView('uploader');
  }, []);

  const handleAskFollowUp = useCallback(() => {
    setChatInitialMessage(analysisResult);
    setView('chat');
  }, [analysisResult]);

  const handleSavePlant = useCallback(() => {
    if (!analysisResult) return;
    const nameMatch = analysisResult.match(/\*\*Common Name\(s\):\*\*([^\n]*)/);
    const name = nameMatch ? nameMatch[1].trim().split(',')[0] : 'Unknown Plant';
    const newPlant: SavedPlant = {
      name,
      analysis: analysisResult,
      savedAt: new Date().toISOString(),
    };
    setSavedPlants([newPlant, ...savedPlants]);
  }, [analysisResult, savedPlants, setSavedPlants]);
  
  const handleMessageHandled = useCallback(() => {
    setChatInitialMessage(null);
  }, []);
  
  const handleDeletePlant = (savedAt: string) => {
    setSavedPlants(savedPlants.filter(p => p.savedAt !== savedAt));
    if (currentPlant?.savedAt === savedAt) {
      setCurrentPlant(null);
      setView('saved');
    }
  };
  
  const handleSelectPlant = (plant: SavedPlant) => {
    setCurrentPlant(plant);
    setAnalysisResult(plant.analysis);
    setView('analysis');
  }

  const isCurrentPlantSaved = analysisResult ? savedPlants.some(p => p.analysis === analysisResult) : false;

  const renderContent = () => {
    switch(view) {
      case 'analysis':
        return analysisResult && (
          <PlantAnalysis 
            analysis={analysisResult} 
            onAskFollowUp={handleAskFollowUp}
            onSavePlant={handleSavePlant}
            isSaved={isCurrentPlantSaved}
          />
        );
      case 'chat':
        return <Chatbot initialMessage={chatInitialMessage} onMessageHandled={handleMessageHandled} />;
      case 'saved':
        return <SavedPlants savedPlants={savedPlants} onDeletePlant={handleDeletePlant} onSelectPlant={handleSelectPlant} />;
      case 'uploader':
      default:
        return (
          <div className="flex flex-col items-center gap-6 w-full">
            <ImageUploader 
              onImageSelect={handleImageSelect} 
              isAnalyzing={isAnalyzing}
              uploadedImage={uploadedImageUrl}
              clearImage={clearImage}
            />
            {error && <p className="text-red-400 mt-4 text-center">{error}</p>}
          </div>
        );
    }
  };
  
  useEffect(() => {
    return () => {
      if (uploadedImageUrl) {
        URL.revokeObjectURL(uploadedImageUrl);
      }
    };
  }, [uploadedImageUrl]);

  return (
    <div className="bg-gray-900 text-white min-h-screen font-sans">
      <header className="py-4 bg-black/20 shadow-md sticky top-0 z-20">
        <div className="container mx-auto px-4 flex justify-between items-center">
          <button onClick={() => { setView('uploader'); setCurrentPlant(null); setUploadedImage(null); }} className="flex items-center gap-3">
            <LeafIcon className="w-8 h-8 text-green-400" />
            <h1 className="text-2xl font-bold text-gray-100">Plant ID</h1>
          </button>
          <nav>
            <ul className="flex items-center gap-4">
               <li>
                <button
                  onClick={() => { setView('uploader'); setCurrentPlant(null); setAnalysisResult(null); setUploadedImage(null); }}
                  className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors ${view === 'uploader' && !isAnalyzing ? 'bg-green-600 text-white' : 'text-gray-300 hover:bg-gray-700'}`}
                >
                  New Scan
                </button>
              </li>
              <li>
                <button
                  onClick={() => setView('saved')}
                  className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors relative ${view === 'saved' || (view === 'analysis' && currentPlant) ? 'bg-green-600 text-white' : 'text-gray-300 hover:bg-gray-700'}`}
                >
                  My Garden
                  {savedPlants.length > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                      {savedPlants.length}
                    </span>
                  )}
                </button>
              </li>
            </ul>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="flex justify-center">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default App;
