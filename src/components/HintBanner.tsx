import React, { useState, useEffect, useContext } from 'react';
import { LanguageContext } from '../contexts/LanguageContext';
import { translations } from '../translations';
import { XIcon } from './icons/XIcon';

export const HintBanner: React.FC = () => {
    const [isVisible, setIsVisible] = useState(false);
    const { language } = useContext(LanguageContext);
    const t = translations.hintBanner;

    useEffect(() => {
        const hintDismissed = localStorage.getItem('hintDismissed');
        if (!hintDismissed) {
            setIsVisible(true);
        }
    }, []);

    const handleDismiss = () => {
        setIsVisible(false);
        localStorage.setItem('hintDismissed', 'true');
    };

    if (!isVisible) {
        return null;
    }

    return (
        <div className="bg-[#111827] border border-amber-500/40 rounded-xl p-4 relative flex items-start gap-3">
            <div className="flex-shrink-0">
                <div className="w-9 h-9 bg-amber-500/15 border border-amber-400/50 rounded-lg flex items-center justify-center text-amber-300 font-bold text-xs">
                    TIP
                </div>
            </div>
            <div className="flex-grow pr-6">
                <h3 className="text-sm font-bold text-amber-300">{t.title[language]}</h3>
                <p className="text-xs text-slate-300 mt-1">{t.p1[language]} {t.p2[language]}</p>
            </div>
            <button onClick={handleDismiss} className="absolute top-3 right-3 p-1 text-slate-400 hover:text-white transition-colors" aria-label="Dismiss hint">
                <XIcon className="w-4 h-4" />
            </button>
        </div>
    );
};
