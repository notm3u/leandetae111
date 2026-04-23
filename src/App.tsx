/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useCallback } from 'react';
import { 
  Search, 
  MapPin, 
  Globe, 
  Phone, 
  Mail, 
  Copy, 
  Check, 
  Loader2, 
  AlertCircle,
  Briefcase,
  TrendingUp,
  MessageSquare,
  ExternalLink,
  ChevronRight,
  Filter,
  X,
  RefreshCcw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from "@google/genai";
import { Lead } from './types';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export default function App() {
  const [location, setLocation] = useState('New York, NY');
  const [category, setCategory] = useState('HVAC Services');
  const [loading, setLoading] = useState(false);
  const [isGeneratingMessage, setIsGeneratingMessage] = useState(false);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [generatedMessage, setGeneratedMessage] = useState('');
  const [copying, setCopying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const findLeads = useCallback(async () => {
    if (!location || !category) return;
    setLoading(true);
    setError(null);
    setSelectedLead(null);
    setGeneratedMessage('');
    setLeads([]); // Clear existing leads for fresh search
    
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `STRICT SEARCH: Find 10 local businesses in ${location} within the ${category} category that DO NOT have a website listed on Google Maps.
        
        Requirements:
        1. Must have a valid phone number.
        2. Must have a physical address.
        3. notes: Explain why a website would help this specific business category (e.g. "HVAC needs emergency booking").
        4. googleMapsUrl: Provide the link to their Google Maps profile.
        5. phoneVerified: Boolean based on the quality of search results.
        
        Return exactly 10 if possible.`,
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                phone: { type: Type.STRING },
                address: { type: Type.STRING },
                hasWebsite: { type: Type.BOOLEAN },
                notes: { type: Type.STRING },
                googleMapsUrl: { type: Type.STRING },
                phoneVerified: { type: Type.BOOLEAN }
              },
              required: ["name", "phone", "hasWebsite", "googleMapsUrl", "phoneVerified"]
            }
          }
        }
      });

      const data = JSON.parse(response.text || '[]');
      const leadsWithIds = data.map((item: any, index: number) => ({
        ...item,
        id: `${Date.now()}-${index}`,
        category,
        location
      }));
      setLeads(leadsWithIds);
    } catch (err) {
      console.error(err);
      setError("Search failed. This might be due to API limits or location sensitivity. Try a broader category.");
    } finally {
      setLoading(false);
    }
  }, [location, category]);

  const generateOutreach = useCallback(async () => {
    if (!selectedLead) return;
    setIsGeneratingMessage(true);
    setGeneratedMessage('');
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Write a short, professional, and convincing outreach message (email or SMS style) to the business "${selectedLead.name}".
        
        CONTEXT:
        - I am a professional website developer from Kosovo.
        - I build high-quality, modern, and clean websites quickly.
        - My price range is extremely affordable: $300 - $700.
        - I noticed they don't have a website (or it's outdated).
        - Value Prop: A professional website will help them get more local leads in ${selectedLead.location}.
        
        TONE:
        - Professional yet friendly.
        - Not spammy.
        - Direct and clear about the price.
        
        MESSAGE TARGET: ${selectedLead.phone ? 'This might be sent as a text message or read over the phone.' : 'This is an email.'}`,
      });

      setGeneratedMessage(response.text || '');
    } catch (err) {
      console.error(err);
      setError("Failed to generate message.");
    } finally {
      setIsGeneratingMessage(false);
    }
  }, [selectedLead]);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedMessage);
    setCopying(true);
    setTimeout(() => setCopying(false), 2000);
  };

  return (
    <div className="h-screen bg-slate-50 text-slate-900 flex flex-col font-sans overflow-hidden selection:bg-indigo-100 italic-none">
      {/* Top Header */}
      <header className="h-16 border-b border-slate-200 bg-white flex items-center justify-between px-8 shrink-0 z-10 shadow-sm shadow-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 flex items-center justify-center rounded-sm">
            <TrendingUp size={18} className="text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-800">LeadGen<span className="text-indigo-600">Pro</span></h1>
          <span className="ml-4 px-2 py-0.5 text-[10px] uppercase font-bold bg-slate-100 text-slate-500 rounded border border-slate-200 tracking-widest">Internal Agent V1.1</span>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-semibold">Dardan - Lead Dev</p>
            <p className="text-[10px] text-slate-400">Kosovo Division • $300-$700 Tier</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-slate-200 border-2 border-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-xs uppercase">
            DS
          </div>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden relative">
        {/* Sidebar Controls */}
        <aside className="w-72 border-r border-slate-200 bg-white p-6 flex flex-col gap-6 overflow-y-auto">
          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">Search Parameters</h2>
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase text-slate-500 pl-1">USA Target Location</label>
                <div className="relative">
                  <MapPin size={14} className="absolute left-3 top-2.5 text-slate-400" />
                  <input 
                    type="text" 
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Austin, TX"
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm focus:ring-1 focus:ring-indigo-500 outline-none transition-all placeholder:text-slate-300"
                  />
                </div>
              </div>
              
              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase text-slate-500 pl-1">Business Category</label>
                <div className="relative">
                  <Briefcase size={14} className="absolute left-3 top-2.5 text-slate-400" />
                  <input 
                    type="text" 
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="e.g. Local Bakeries"
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm focus:ring-1 focus:ring-indigo-500 outline-none transition-all placeholder:text-slate-300"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 px-1">
                <input type="checkbox" checked readOnly id="no-site" className="accent-indigo-600 h-4 w-4" />
                <label htmlFor="no-site" className="text-xs text-slate-600 font-medium">Verify No Website Link</label>
              </div>

              <div className="pt-2 space-y-2">
                <button 
                  onClick={findLeads}
                  disabled={loading}
                  className="w-full bg-indigo-600 text-white py-3 rounded font-bold text-sm hover:bg-indigo-700 active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-100 disabled:opacity-50"
                >
                  {loading ? <RefreshCcw className="animate-spin" size={16} /> : <Search size={16} />}
                  {loading ? 'Scanning Maps...' : 'Find New Leads'}
                </button>
                {leads.length > 0 && (
                  <button 
                    onClick={() => setLeads([])}
                    className="w-full text-slate-400 text-[10px] font-bold uppercase hover:text-red-500 transition-colors"
                  >
                    Clear Results
                  </button>
                )}
              </div>
            </div>
          </section>

          <section className="mt-auto pt-6 border-t border-slate-100">
            <div className="p-4 bg-slate-900 rounded-lg shadow-inner">
              <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Active Pipeline</h3>
              <div className="mt-3 flex justify-between items-end">
                <span className="text-3xl font-black text-white">{leads.length}</span>
                <span className="text-[10px] text-slate-400 pb-1 uppercase">Stored Leads</span>
              </div>
              <div className="mt-2 h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, (leads.length / 10) * 100)}%` }}
                  className="h-full bg-emerald-500"
                ></motion.div>
              </div>
            </div>
          </section>
        </aside>

        {/* Main Content Area */}
        <section className="flex-1 p-6 overflow-hidden flex flex-col gap-6">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded p-3 flex items-start gap-3 text-red-700 text-xs font-medium">
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              {error}
            </div>
          )}

          {/* Leads Container */}
          <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h2 className="font-bold text-slate-700 flex items-center gap-2">
                Leads Found <span className="text-slate-400 text-xs font-normal">(Top 10 Targets)</span>
              </h2>
              {leads.length > 0 && (
                <span className="text-xs bg-green-50 text-green-700 px-2 py-1 rounded-full font-medium flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                  {leads.length} Target Leads
                </span>
              )}
            </div>
            
            <div className="flex-1 overflow-auto">
              {!leads.length && !loading ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-12">
                  <div className="bg-slate-50 p-6 rounded-3xl mb-4 border border-slate-100">
                    <MapPin size={40} className="text-slate-200" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Pipeline Empty</h3>
                  <p className="text-xs text-slate-300 mt-2 max-w-[280px]">Use the sidebar to target a US location and find 10 fresh leads for your web dev business.</p>
                </div>
              ) : leads.length > 0 ? (
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 text-[10px] uppercase tracking-widest text-slate-500 font-bold border-b border-slate-200 sticky top-0 z-[5]">
                    <tr>
                      <th className="px-6 py-3">Business Name</th>
                      <th className="px-6 py-3">Location</th>
                      <th className="px-6 py-3">Phone</th>
                      <th className="px-6 py-3 text-center">Verified</th>
                      <th className="px-6 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-sm">
                    {leads.map((lead) => (
                      <tr 
                        key={lead.id} 
                        className={`hover:bg-slate-50 transition-colors group cursor-pointer ${selectedLead?.id === lead.id ? 'bg-indigo-50/40' : ''}`}
                        onClick={() => {
                          setSelectedLead(lead);
                          setGeneratedMessage('');
                        }}
                      >
                        <td className="px-6 py-4 font-bold text-slate-800">{lead.name}</td>
                        <td className="px-6 py-4 text-slate-500 text-xs truncate max-w-[200px]">{lead.address || lead.location}</td>
                        <td className="px-6 py-4 text-slate-500 font-mono text-xs">{lead.phone || 'N/A'}</td>
                        <td className="px-6 py-4 text-center">
                          {lead.phoneVerified ? (
                            <Check size={16} className="mx-auto text-emerald-500" />
                          ) : (
                            <AlertCircle size={16} className="mx-auto text-amber-500 opacity-50" />
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <button 
                            className={`px-3 py-1 rounded text-xs font-black transition-all uppercase tracking-tighter ${
                              selectedLead?.id === lead.id 
                                ? 'bg-indigo-600 text-white' 
                                : 'text-indigo-600 border border-indigo-100 hover:bg-slate-100'
                            }`}
                          >
                            Profile
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-12 gap-4">
                  <Loader2 className="animate-spin text-indigo-600" size={32} />
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest animate-pulse">Running Google Search Strategy...</span>
                </div>
              )}
            </div>
          </div>

          {/* Quick Preview Area */}
          <div className="h-24 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col shrink-0">
            <div className="px-6 py-2 border-b border-slate-100 flex items-center justify-between bg-slate-50/30">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Live Clipboard Sync</h3>
              <div className="flex gap-2">
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-tighter flex items-center gap-1">
                  <Check size={10} /> Fast Delivery Mode
                </span>
              </div>
            </div>
            <div className="flex-1 p-3 flex gap-4 overflow-hidden items-center">
              <div className="flex-1 bg-slate-50 border border-slate-100 rounded px-3 py-2 text-xs font-mono text-slate-400 overflow-hidden truncate">
                {generatedMessage || "Generate outreach in the side panel to prepare your copy..."}
              </div>
              <button 
                onClick={copyToClipboard}
                disabled={!generatedMessage}
                className="h-full px-6 bg-slate-900 text-white rounded text-xs font-bold hover:bg-black disabled:opacity-30 disabled:cursor-not-allowed shrink-0 transition-all flex items-center gap-2"
              >
                {copying ? <Check size={14} /> : <Copy size={14} />}
                {copying ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        </section>

        {/* Lead Detail Side Panel */}
        <AnimatePresence>
          {selectedLead && (
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="absolute top-0 right-0 h-full w-[480px] bg-white border-l border-slate-200 shadow-2xl z-20 flex flex-col"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/10">
                <div>
                  <h2 className="text-xl font-black text-slate-800 tracking-tight leading-tight">{selectedLead.name}</h2>
                  <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest mt-0.5 flex items-center gap-1">
                    <Briefcase size={10} /> Lead Profile Report
                  </p>
                </div>
                <button 
                  onClick={() => setSelectedLead(null)}
                  className="p-2 hover:bg-red-50 hover:text-red-500 rounded-full transition-all text-slate-400"
                >
                  <X size={20} /> 
                </button>
              </div>

              <div className="flex-1 p-8 overflow-y-auto space-y-10">
                {/* Status Badges */}
                <div className="flex flex-wrap gap-2">
                  <span className="bg-red-50 text-red-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border border-red-100">
                    No Website
                  </span>
                  {selectedLead.phoneVerified && (
                    <span className="bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border border-emerald-100 flex items-center gap-1">
                      <Check size={10} /> Verified Phone
                    </span>
                  )}
                  <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border border-slate-200">
                    {category}
                  </span>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-1 gap-6">
                  <div className="space-y-4">
                    <div className="pb-4 border-b border-slate-50">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Google Maps Data</label>
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-indigo-50 rounded text-indigo-600 shrink-0">
                          <MapPin size={18} />
                        </div>
                        <div className="text-sm text-slate-700 pt-1">
                          <p className="font-medium leading-relaxed">{selectedLead.address || "Address not detected"}</p>
                          {selectedLead.googleMapsUrl ? (
                            <a 
                              href={selectedLead.googleMapsUrl} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 mt-2 px-3 py-1 bg-white border border-slate-200 rounded text-xs font-bold text-indigo-600 hover:bg-slate-50 transition-colors shadow-sm"
                            >
                              <ExternalLink size={12} /> View on Maps
                            </a>
                          ) : (
                            <span className="text-[10px] text-slate-400 font-bold uppercase mt-2 block">Map link unavailable</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="pb-4 border-b border-slate-50">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Direct Contact</label>
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-emerald-50 rounded text-emerald-600">
                          <Phone size={18} />
                        </div>
                        <span className="text-sm font-mono font-bold text-slate-700 tracking-tight">
                          {selectedLead.phone || "No phone number available"}
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">AI Strategy Assistant</label>
                      <div className="p-4 bg-amber-50/50 rounded-xl border border-amber-100 flex items-start gap-3">
                        <AlertCircle size={18} className="text-amber-500 shrink-0 mt-0.5" />
                        <p className="text-xs text-slate-600 leading-relaxed italic font-medium">
                          {selectedLead.notes || "This business is missing out on critical local traffic without a professional website. Focus on mobile-friendly delivery."}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Message Result */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Outreach Draft</label>
                    {generatedMessage && (
                      <button onClick={copyToClipboard} className="text-[10px] font-bold text-indigo-600 flex items-center gap-1 hover:underline">
                        <Copy size={10} /> Quick Copy
                      </button>
                    )}
                  </div>
                  <div className="bg-slate-900 rounded-2xl p-6 min-h-[220px] relative shadow-xl shadow-slate-200">
                    {isGeneratingMessage ? (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-slate-400">
                        <div className="w-10 h-10 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] animate-pulse">Building Pitch...</span>
                      </div>
                    ) : generatedMessage ? (
                      <div className="text-xs font-mono text-indigo-100/90 whitespace-pre-wrap leading-relaxed">
                        {generatedMessage}
                      </div>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-slate-500 text-[11px] text-center px-10 gap-2">
                        <MessageSquare size={32} className="opacity-10" />
                        <p>Generate a customized outreach message emphasizing your $300-$700 professional tier.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Panel Footer */}
              <div className="p-6 border-t border-slate-100 bg-slate-50 grid grid-cols-2 gap-4">
                <button 
                  onClick={generateOutreach}
                  disabled={isGeneratingMessage}
                  className="bg-indigo-600 text-white py-4 rounded-xl font-bold text-sm hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all flex items-center justify-center gap-2 disabled:opacity-50 active:scale-95"
                >
                  <RefreshCcw size={16} className={isGeneratingMessage ? 'animate-spin' : ''} /> 
                  {generatedMessage ? 'Regenerate' : 'Create Script'}
                </button>
                <button 
                  onClick={() => setSelectedLead(null)}
                  className="bg-slate-200 text-slate-700 py-4 rounded-xl font-bold text-sm hover:bg-slate-300 transition-all active:scale-95"
                >
                  Close Profile
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Status Bar */}
      <footer className="h-8 bg-white border-t border-slate-200 px-6 flex items-center justify-between text-[10px] text-slate-400 font-bold shrink-0">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Search Engine Live</span>
          <span className="opacity-50">|</span>
          <span className="flex items-center gap-1"><Globe size={10} /> Pipeline Capacity: 10 Slots</span>
        </div>
        <div className="uppercase tracking-[0.15em] flex items-center gap-2">
          LeadGen Pro <span className="text-indigo-400">Enterprise</span> 
          <span className="bg-indigo-50 text-indigo-400 px-1.5 rounded text-[8px] border border-indigo-100 italic">Dardan Auth</span>
        </div>
      </footer>
    </div>
  );
}
