
import React, { useState, useMemo, useEffect } from 'react';
import { SearchIcon, CloseIcon, BoxIcon } from './Icons';

interface SearchItem {
    id: string;
    itemNo: string;
}

interface HeaderProps {
    allItems: SearchItem[];
    onSearch: (itemNo: string) => void;
    searchTerm: string;
    setSearchTerm: React.Dispatch<React.SetStateAction<string>>;
    onClear: () => void;
}

const Header: React.FC<HeaderProps> = ({ allItems, onSearch, searchTerm, setSearchTerm, onClear }) => {
    const [suggestions, setSuggestions] = useState<SearchItem[]>([]);
    const [isSuggestionsVisible, setIsSuggestionsVisible] = useState(false);
    
    const uniqueItems = useMemo(() => {
        const seen = new Set<string>();
        return allItems.filter(item => {
            const duplicate = seen.has(item.itemNo);
            seen.add(item.itemNo);
            return !duplicate;
        });
    }, [allItems]);

    useEffect(() => {
        if (searchTerm.trim() === '') {
            setSuggestions([]);
            return;
        }
        const filtered = uniqueItems
            .filter(item => item.itemNo.toLowerCase().includes(searchTerm.toLowerCase()))
            .slice(0, 5); // Limit suggestions
        setSuggestions(filtered);
    }, [searchTerm, uniqueItems]);

    const handleSuggestionClick = (item: SearchItem) => {
        setSearchTerm(item.itemNo);
        setSuggestions([]);
        setIsSuggestionsVisible(false);
        onSearch(item.itemNo);
    };
    
    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSearch(searchTerm);
        setIsSuggestionsVisible(false);
    }
    
    const handleClearClick = () => {
        setSearchTerm('');
        setSuggestions([]);
        onClear();
    }

    return (
        <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg shadow-sm">
            <div className="container mx-auto flex h-20 items-center justify-between gap-4 px-4 md:px-8">
                <div className="flex items-center gap-2">
                     <BoxIcon className="h-8 w-8 text-blue-600"/>
                    <h1 className="text-xl md:text-2xl font-bold text-gray-800 tracking-tight">Smart Inventory</h1>
                </div>
                <div className="relative flex-1 max-w-md" onBlur={() => setTimeout(() => setIsSuggestionsVisible(false), 100)}>
                    <form onSubmit={handleSearchSubmit}>
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                            <SearchIcon className="h-5 w-5 text-gray-400" />
                        </div>
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onFocus={() => setIsSuggestionsVisible(true)}
                            placeholder="Search by Item ID..."
                            className="w-full rounded-full border border-gray-300 bg-gray-100 py-2 pl-10 pr-10 text-gray-900 placeholder-gray-500 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                         {searchTerm && (
                            <button
                                type="button"
                                onClick={handleClearClick}
                                className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-500 hover:text-gray-800"
                            >
                                <CloseIcon className="h-5 w-5" />
                            </button>
                        )}
                    </form>
                    {isSuggestionsVisible && suggestions.length > 0 && (
                        <ul className="absolute mt-1 w-full rounded-md border border-gray-200 bg-white shadow-lg max-h-60 overflow-auto">
                            {suggestions.map(item => (
                                <li key={item.id}>
                                    <button
                                        onClick={() => handleSuggestionClick(item)}
                                        className="w-full px-4 py-2 text-left text-gray-700 hover:bg-gray-100"
                                    >
                                        {item.itemNo}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </header>
    );
};

export default Header;