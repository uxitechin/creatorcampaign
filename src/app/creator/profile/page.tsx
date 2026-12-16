'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import {
  User,
  Tags,
  Globe,
  DollarSign,
  Save,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Eye,
  Lock,
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

export default function CreatorProfilePage() {
  const { currentUser, creatorProfile, updateCreatorProfile } = useApp();

  const [activeSection, setActiveSection] = useState<'basics' | 'categories' | 'languages' | 'collab'>('basics');

  // Section A: Basic Details
  const [fullName, setFullName] = useState(currentUser.full_name || '');
  const [displayName, setDisplayName] = useState(currentUser.display_name || '');
  const [city, setCity] = useState(currentUser.city || '');
  const [stateName, setStateName] = useState('Andhra Pradesh');
  const [country, setCountry] = useState('India');
  const [bio, setBio] = useState(currentUser.bio || '');

  // Section B: Categories
  const ALL_CATEGORIES = [
    'Lifestyle',
    'Fashion',
    'Beauty',
    'Food',
    'Travel',
    'Education',
    'Technology',
    'Entertainment',
    'Comedy',
    'Fitness',
    'Gaming',
    'Photography',
    'Storytelling',
    'Parenting',
    'Business',
    'Local content',
  ];
  const [selectedCategories, setSelectedCategories] = useState<string[]>(creatorProfile.categories || []);

  // Section C: Languages
  const ALL_LANGUAGES = ['Telugu', 'English', 'Hindi', 'Tamil', 'Kannada', 'Malayalam', 'Bengali', 'Marathi'];
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(creatorProfile.languages || []);

  // Section D: Collab & Pricing Preferences
  const [paidCollab, setPaidCollab] = useState(true);
  const [barterCollab, setBarterCollab] = useState(true);
  const [hybridCollab, setHybridCollab] = useState(true);
  const [openToTravel, setOpenToTravel] = useState(true);
  const [homeShoot, setHomeShoot] = useState(true);
  const [outdoorShoot, setOutdoorShoot] = useState(true);
  const [expectedPriceMin, setExpectedPriceMin] = useState(creatorProfile.expected_price_min || 3000);
  const [expectedPriceMax, setExpectedPriceMax] = useState(creatorProfile.expected_price_max || 6000);
  const [contactPreferences, setContactPreferences] = useState(creatorProfile.contact_preferences || 'In-Platform / WhatsApp');

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const toggleLanguage = (lang: string) => {
    setSelectedLanguages((prev) =>
      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]
    );
  };

  // Section A Save
  const handleSaveBasics = (e: React.FormEvent) => {
    e.preventDefault();
    updateCreatorProfile({
      full_name: fullName,
      display_name: displayName,
      city: city ? `${city}, ${stateName}` : city,
      bio,
    });
    toast.success('Basic profile details saved!');
  };

  // Section B Save
  const handleSaveCategories = (e: React.FormEvent) => {
    e.preventDefault();
    updateCreatorProfile({
      categories: selectedCategories,
    });
    toast.success('Content categories updated!');
  };

  // Section C Save
  const handleSaveLanguages = (e: React.FormEvent) => {
    e.preventDefault();
    updateCreatorProfile({
      languages: selectedLanguages,
    });
    toast.success('Languages updated!');
  };

  // Section D Save
  const handleSaveCollab = (e: React.FormEvent) => {
    e.preventDefault();
    updateCreatorProfile({
      expected_price_min: Number(expectedPriceMin),
      expected_price_max: Number(expectedPriceMax),
      contact_preferences: contactPreferences,
    });
    toast.success('Collaboration & pricing preferences saved!');
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">Profile Management</span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">My Creator Profile</h1>
          <p className="mt-1 text-xs text-slate-500">
            Complete sections progressively whenever you are ready. All information saves independently.
          </p>
        </div>

        <Link
          href="/creator/preview"
          className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors w-fit"
        >
          <Eye className="h-3.5 w-3.5 text-slate-500" /> Preview as Brand
        </Link>
      </div>

      {/* Progress Completion Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="flex items-center gap-2 text-slate-800">
            <Sparkles className="h-4 w-4 text-emerald-600" /> Profile Completion: {creatorProfile.profile_completion_percentage}%
          </span>
          <span className="text-[11px] text-slate-400">
            {creatorProfile.profile_completion_percentage >= 80 ? 'Profile in great shape!' : 'Add more details to increase brand reach'}
          </span>
        </div>
        <div className="mt-2.5 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-emerald-600 rounded-full transition-all duration-500"
            style={{ width: `${creatorProfile.profile_completion_percentage}%` }}
          />
        </div>
      </div>

      {/* 4 Section Navigation Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-semibold">
        {[
          { id: 'basics', label: '1. Basic Details', icon: User, complete: !!currentUser.full_name && !!currentUser.city },
          { id: 'categories', label: '2. Categories', icon: Tags, complete: selectedCategories.length > 0 },
          { id: 'languages', label: '3. Languages', icon: Globe, complete: selectedLanguages.length > 0 },
          { id: 'collab', label: '4. Pricing & Collabs', icon: DollarSign, complete: expectedPriceMin > 0 },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSection(tab.id as any)}
              className={`flex items-center justify-between rounded-xl p-3 border text-left transition-all ${
                isActive
                  ? 'border-emerald-600 bg-emerald-50/50 text-emerald-800 font-bold shadow-2xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2">
                <Icon className={`h-4 w-4 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                <span className="truncate">{tab.label}</span>
              </div>
              {tab.complete && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />}
            </button>
          );
        })}
      </div>

      {/* SECTION A: Basic Details */}
      {activeSection === 'basics' && (
        <form onSubmit={handleSaveBasics} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
            Section A: Basic Profile Information
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Legal Name *</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Creator Display / Stage Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Krishna V | Stories"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Vijayawada / Hyderabad"
                required
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
              <input
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Country</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Short Bio</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell brands what kind of content you produce, your regional audience, and storytelling style..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div className="flex justify-end pt-3 border-t border-slate-100">
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-md shadow-emerald-600/25 hover:bg-emerald-700 transition-colors"
            >
              <Save className="h-4 w-4" /> Save Basic Details
            </button>
          </div>
        </form>
      )}

      {/* SECTION B: Content Categories */}
      {activeSection === 'categories' && (
        <form onSubmit={handleSaveCategories} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
            Section B: Content Categories (Select Multiple)
          </h2>
          <p className="text-xs text-slate-500">
            Brands search creators by these tags. Pick all niches you regularly make content for.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {ALL_CATEGORIES.map((cat) => {
              const selected = selectedCategories.includes(cat);
              return (
                <button
                  type="button"
                  key={cat}
                  onClick={() => toggleCategory(cat)}
                  className={`flex items-center justify-between rounded-xl border p-3 text-xs font-semibold transition-all ${
                    selected
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-bold shadow-2xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>{cat}</span>
                  {selected && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                </button>
              );
            })}
          </div>

          <div className="flex justify-end pt-3 border-t border-slate-100">
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-md shadow-emerald-600/25 hover:bg-emerald-700 transition-colors"
            >
              <Save className="h-4 w-4" /> Save Categories
            </button>
          </div>
        </form>
      )}

      {/* SECTION C: Languages */}
      {activeSection === 'languages' && (
        <form onSubmit={handleSaveLanguages} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
            Section C: Languages Known & Spoken (Select Multiple)
          </h2>
          <p className="text-xs text-slate-500">
            Regional brand campaigns match creators specifically by spoken dialect and language fluency.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {ALL_LANGUAGES.map((lang) => {
              const selected = selectedLanguages.includes(lang);
              return (
                <button
                  type="button"
                  key={lang}
                  onClick={() => toggleLanguage(lang)}
                  className={`flex items-center justify-between rounded-xl border p-3 text-xs font-semibold transition-all ${
                    selected
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-bold shadow-2xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>{lang}</span>
                  {selected && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                </button>
              );
            })}
          </div>

          <div className="flex justify-end pt-3 border-t border-slate-100">
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-md shadow-emerald-600/25 hover:bg-emerald-700 transition-colors"
            >
              <Save className="h-4 w-4" /> Save Languages
            </button>
          </div>
        </form>
      )}

      {/* SECTION D: Pricing & Collab Preferences */}
      {activeSection === 'collab' && (
        <form onSubmit={handleSaveCollab} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
            Section D: Collaboration Preferences & Pricing
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Expected Fee Min (₹)</label>
              <input
                type="number"
                value={expectedPriceMin}
                onChange={(e) => setExpectedPriceMin(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Expected Fee Max (₹)</label>
              <input
                type="number"
                value={expectedPriceMax}
                onChange={(e) => setExpectedPriceMax(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Collaboration Types Accepted</label>
            <div className="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={() => setPaidCollab(!paidCollab)}
                className={`rounded-xl px-3 py-1.5 border font-semibold ${
                  paidCollab ? 'bg-emerald-50 text-emerald-700 border-emerald-300' : 'bg-slate-50 text-slate-500 border-slate-200'
                }`}
              >
                Paid Deals {paidCollab ? '✓' : ''}
              </button>
              <button
                type="button"
                onClick={() => setBarterCollab(!barterCollab)}
                className={`rounded-xl px-3 py-1.5 border font-semibold ${
                  barterCollab ? 'bg-emerald-50 text-emerald-700 border-emerald-300' : 'bg-slate-50 text-slate-500 border-slate-200'
                }`}
              >
                Barter / Gifting {barterCollab ? '✓' : ''}
              </button>
              <button
                type="button"
                onClick={() => setHybridCollab(!hybridCollab)}
                className={`rounded-xl px-3 py-1.5 border font-semibold ${
                  hybridCollab ? 'bg-emerald-50 text-emerald-700 border-emerald-300' : 'bg-slate-50 text-slate-500 border-slate-200'
                }`}
              >
                Hybrid (Gift + Cash) {hybridCollab ? '✓' : ''}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Preferences & Privacy</label>
            <input
              type="text"
              value={contactPreferences}
              onChange={(e) => setContactPreferences(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
            <span className="flex items-center gap-1 text-[11px] text-slate-400 mt-1">
              <Lock className="h-3 w-3 text-slate-400" /> Private contact information is only shared with agencies after you are shortlisted or accepted.
            </span>
          </div>

          <div className="flex justify-end pt-3 border-t border-slate-100">
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-md shadow-emerald-600/25 hover:bg-emerald-700 transition-colors"
            >
              <Save className="h-4 w-4" /> Save Preferences
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
