'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Save,
  HelpCircle,
  FileCheck,
  Eye,
  Calendar,
  DollarSign,
  AlertCircle,
  Layers,
} from 'lucide-react';
import { toast } from 'sonner';
import { PlatformType, CampaignType, ShootType, VisibilityType } from '@/types';

export default function NewCampaignBuilder() {
  const router = useRouter();
  const { createCampaign, publisherProfile } = useApp();
  const [activeStep, setActiveStep] = useState(1);

  // STEP 1: CAMPAIGN BASICS
  const [title, setTitle] = useState('');
  const [brandName, setBrandName] = useState(publisherProfile.organization_name || '');
  const [representedBrand, setRepresentedBrand] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Lifestyle');
  const [campaignType, setCampaignType] = useState<CampaignType>('PAID');
  const [bannerUrl, setBannerUrl] = useState('');

  // STEP 2: PLATFORM & LOCATION
  const [platform, setPlatform] = useState<PlatformType>('INSTAGRAM');
  const [languages, setLanguages] = useState('Telugu, English');
  const [city, setCity] = useState('Hyderabad');
  const [stateName, setStateName] = useState('Telangana');
  const [isRemote, setIsRemote] = useState(true);

  // STEP 3: CREATOR REQUIREMENTS (Mandatory vs Preferred)
  const [minFollowers, setMinFollowers] = useState<number>(10000);
  const [maxFollowers, setMaxFollowers] = useState<number | ''>('');
  const [mandatoryCategories, setMandatoryCategories] = useState('Lifestyle, Storytellers');
  const [preferredExperience, setPreferredExperience] = useState('Prior scripted reel delivery with good Telugu articulation');
  const [minReach, setMinReach] = useState<number>(30000);

  // STEP 4: SHOOT & PRODUCTION REQUIREMENTS
  const [shootTypes, setShootTypes] = useState<ShootType[]>(['HOME_SHOOT', 'FACE_TO_CAMERA']);
  const [customShootReq, setCustomShootReq] = useState('9:16 vertical orientation, crisp lighting, high clarity mic audio.');

  // STEP 5: CONTENT DELIVERABLES
  const [reelsCount, setReelsCount] = useState<number>(1);
  const [storiesCount, setStoriesCount] = useState<number>(1);
  const [postsCount, setPostsCount] = useState<number>(0);
  const [ytVideosCount, setYtVideosCount] = useState<number>(0);
  const [ytShortsCount, setYtShortsCount] = useState<number>(0);
  const [videoDuration, setVideoDuration] = useState<number>(30);
  const [postingGuidelines, setPostingGuidelines] = useState('Post between 6 PM - 9 PM IST for peak engagement.');

  // STEP 6: COMPENSATION
  const [budgetMin, setBudgetMin] = useState<number>(3000);
  const [budgetMax, setBudgetMax] = useState<number>(7500);
  const [productDetails, setProductDetails] = useState('');

  // STEP 7: CAMPAIGN SCHEDULE
  const [startDate, setStartDate] = useState(new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0]);
  const [applicationDeadline, setApplicationDeadline] = useState(
    new Date(Date.now() + 10 * 86400000).toISOString().split('T')[0]
  );
  const [shootDate, setShootDate] = useState(new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]);
  const [submissionDeadline, setSubmissionDeadline] = useState(
    new Date(Date.now() + 18 * 86400000).toISOString().split('T')[0]
  );

  // STEP 8: CONTENT INSTRUCTIONS & SCRIPT
  const [contentInstructions, setContentInstructions] = useState(
    'Highlight citizen benefits. Include mandatory hashtag #TelanganaProgress and tag @officialhandle in caption.'
  );
  const [doAndDonts, setDoAndDonts] = useState('Do: Crisp audio and Telugu dialogue. Don’t: Alter the approved key talking points.');

  // STEP 9: VISIBILITY & INVITATIONS
  const [visibility, setVisibility] = useState<VisibilityType>('PUBLIC');

  const toggleShootType = (type: ShootType) => {
    if (shootTypes.includes(type)) {
      setShootTypes(shootTypes.filter((t) => t !== type));
    } else {
      setShootTypes([...shootTypes, type]);
    }
  };

  const handlePublish = async (status: 'ACTIVE' | 'DRAFT') => {
    if (!title || !description || !brandName) {
      toast.error('Please complete mandatory fields (Title, Brand Name, Description).');
      return;
    }

    await createCampaign({
      title,
      brand_name: representedBrand ? `${representedBrand} (via ${brandName})` : brandName,
      description,
      category,
      campaign_type: campaignType,
      banner_url: bannerUrl || null,
      platform,
      languages: languages.split(',').map((l) => l.trim()).filter(Boolean),
      location: isRemote ? `${city}, ${stateName} (Remote Shoot)` : `${city}, ${stateName} (On-Site Shoot)`,
      is_remote: isRemote,
      min_followers: Number(minFollowers),
      max_followers: maxFollowers ? Number(maxFollowers) : null,
      required_creator_categories: mandatoryCategories.split(',').map((c) => c.trim()).filter(Boolean),
      preferred_experience: preferredExperience,
      shoot_types: shootTypes,
      custom_shoot_requirements: customShootReq,
      reels_count: Number(reelsCount),
      stories_count: Number(storiesCount),
      posts_count: Number(postsCount),
      video_duration_seconds: Number(videoDuration),
      budget_min: Number(budgetMin),
      budget_max: Number(budgetMax),
      product_details: productDetails || null,
      start_date: startDate,
      application_deadline: new Date(applicationDeadline).toISOString(),
      shoot_date: shootDate,
      submission_deadline: new Date(submissionDeadline).toISOString(),
      content_instructions: `${contentInstructions}\n\nDo's & Don'ts:\n${doAndDonts}`,
      visibility,
      status,
    });

    toast.success(status === 'ACTIVE' ? 'Campaign published! Visible to eligible creators.' : 'Campaign saved as draft.');
    router.push('/publisher/campaigns');
  };

  const STEPS = [
    { step: 1, label: 'Basics' },
    { step: 2, label: 'Platform & Location' },
    { step: 3, label: 'Creator Criteria' },
    { step: 4, label: 'Shoot & Production' },
    { step: 5, label: 'Deliverables' },
    { step: 6, label: 'Compensation' },
    { step: 7, label: 'Schedule' },
    { step: 8, label: 'Brief & Instructions' },
    { step: 9, label: 'Visibility' },
    { step: 10, label: 'Review & Publish' },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Guided Campaign Wizard</span>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">Create Promotional Campaign</h1>
        <p className="mt-1 text-xs text-slate-500">
          Complete each section step-by-step. You can save as a draft anytime.
        </p>
      </div>

      {/* 10-Step Progress Horizontal Bar */}
      <div className="grid grid-cols-5 sm:grid-cols-10 gap-1 text-[11px] font-semibold">
        {STEPS.map((s) => (
          <button
            key={s.step}
            type="button"
            onClick={() => setActiveStep(s.step)}
            className={`rounded-xl p-2 text-center border transition-all ${
              activeStep === s.step
                ? 'border-indigo-600 bg-indigo-50 text-indigo-800 font-bold shadow-2xs'
                : activeStep > s.step
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-white text-slate-400'
            }`}
          >
            <div className="text-[10px]">{s.step}</div>
            <div className="truncate hidden sm:block">{s.label}</div>
          </button>
        ))}
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm space-y-6">
        {/* STEP 1: CAMPAIGN BASICS */}
        {activeStep === 1 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              Step 1: Campaign Basics
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Campaign Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Telugu Instagram Creators Required - 100k+ Roster"
                required
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Publisher / Organization Name *</label>
                <input
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Represented Brand / Client (If agency/middleman)
                </label>
                <input
                  type="text"
                  value={representedBrand}
                  onChange={(e) => setRepresentedBrand(e.target.value)}
                  placeholder="e.g. Telangana Tourism or Client Brand"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Campaign Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900"
                >
                  <option value="Lifestyle">Lifestyle</option>
                  <option value="Food">Food & Beverage</option>
                  <option value="Tech">Technology & Gadgets</option>
                  <option value="Travel">Travel & Tourism</option>
                  <option value="Fashion">Fashion & Beauty</option>
                  <option value="Education">Education & Public Affairs</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Collaboration Type *</label>
                <select
                  value={campaignType}
                  onChange={(e) => setCampaignType(e.target.value as CampaignType)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900"
                >
                  <option value="PAID">Paid Collaboration</option>
                  <option value="HYBRID">Hybrid (Gift / Hamper + Cash Fee)</option>
                  <option value="BARTER">Barter / Gifting Only</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Campaign Overview & Description *</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain the background, product context, and core campaign message..."
                required
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* STEP 2: PLATFORM & LOCATION */}
        {activeStep === 2 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              Step 2: Platform & Location Requirements
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Required Social Platform *</label>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value as PlatformType)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900"
                >
                  <option value="INSTAGRAM">Instagram</option>
                  <option value="YOUTUBE">YouTube</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Required Language(s) *</label>
                <input
                  type="text"
                  value={languages}
                  onChange={(e) => setLanguages(e.target.value)}
                  placeholder="e.g. Telugu, English"
                  required
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target City / Region</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Hyderabad / Pan India"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">State / Province</label>
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="e.g. Telangana / Andhra Pradesh"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRemote}
                  onChange={(e) => setIsRemote(e.target.checked)}
                  className="rounded text-indigo-600 h-4 w-4"
                />
                <span>Remote Shoot (Creator can record from home or anywhere without on-site visit)</span>
              </label>
            </div>
          </div>
        )}

        {/* STEP 3: CREATOR REQUIREMENTS (Mandatory vs Preferred) */}
        {activeStep === 3 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              Step 3: Creator Requirements (Mandatory vs. Preferred)
            </h2>

            <div className="rounded-xl bg-amber-50 p-3.5 border border-amber-200 text-[11px] text-amber-900">
              <strong>Requirement Integrity Rule (Req §5 Step 3):</strong> Mandatory criteria will disqualify creators who do not meet them. Preferred criteria guide selection but will not block creators from applying.
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  MANDATORY: Minimum Follower Count *
                </label>
                <input
                  type="number"
                  value={minFollowers}
                  onChange={(e) => setMinFollowers(Number(e.target.value))}
                  required
                  min={0}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  PREFERRED: Maximum Follower Cap (Optional)
                </label>
                <input
                  type="number"
                  value={maxFollowers}
                  onChange={(e) => setMaxFollowers(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="Leave empty for no upper cap"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                MANDATORY: Required Creator Categories
              </label>
              <input
                type="text"
                value={mandatoryCategories}
                onChange={(e) => setMandatoryCategories(e.target.value)}
                placeholder="e.g. Lifestyle, Food, Storytellers"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                PREFERRED: Experience & Stylistic Background
              </label>
              <textarea
                rows={2}
                value={preferredExperience}
                onChange={(e) => setPreferredExperience(e.target.value)}
                placeholder="e.g. Past brand unboxing experience, aesthetic camera framing..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* STEP 4: SHOOT & PRODUCTION REQUIREMENTS */}
        {activeStep === 4 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              Step 4: Shoot & Production Style
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Shoot Formats (Select Multiple)</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {[
                  { id: 'HOME_SHOOT', label: 'Home Shoot' },
                  { id: 'STUDIO_SHOOT', label: 'Studio Shoot' },
                  { id: 'OUTDOOR_SHOOT', label: 'Outdoor Shoot' },
                  { id: 'EVENT_COVERAGE', label: 'Event Coverage' },
                  { id: 'FACE_TO_CAMERA', label: 'Face to Camera' },
                  { id: 'VOICEOVER', label: 'Voiceover' },
                  { id: 'PRODUCT_REVIEW', label: 'Product Review' },
                  { id: 'UNBOXING', label: 'Unboxing' },
                ].map((item) => {
                  const selected = shootTypes.includes(item.id as ShootType);
                  return (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => toggleShootType(item.id as ShootType)}
                      className={`p-2.5 rounded-xl border text-left font-semibold transition-all ${
                        selected
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-800 shadow-2xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {item.label} {selected ? '✓' : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Custom Production Instructions
              </label>
              <textarea
                rows={3}
                value={customShootReq}
                onChange={(e) => setCustomShootReq(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* STEP 5: DELIVERABLES */}
        {activeStep === 5 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              Step 5: Content Deliverables
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Instagram Reels</label>
                <input
                  type="number"
                  value={reelsCount}
                  onChange={(e) => setReelsCount(Number(e.target.value))}
                  min={0}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Stories</label>
                <input
                  type="number"
                  value={storiesCount}
                  onChange={(e) => setStoriesCount(Number(e.target.value))}
                  min={0}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Feed Posts</label>
                <input
                  type="number"
                  value={postsCount}
                  onChange={(e) => setPostsCount(Number(e.target.value))}
                  min={0}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Duration (Sec)</label>
                <input
                  type="number"
                  value={videoDuration}
                  onChange={(e) => setVideoDuration(Number(e.target.value))}
                  min={5}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Posting Guidelines & Timing</label>
              <input
                type="text"
                value={postingGuidelines}
                onChange={(e) => setPostingGuidelines(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* STEP 6: COMPENSATION */}
        {activeStep === 6 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              Step 6: Compensation & Budget
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Minimum Budget (₹) *</label>
                <input
                  type="number"
                  value={budgetMin}
                  onChange={(e) => setBudgetMin(Number(e.target.value))}
                  min={0}
                  required
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Maximum Budget (₹) *</label>
                <input
                  type="number"
                  value={budgetMax}
                  onChange={(e) => setBudgetMax(Number(e.target.value))}
                  min={0}
                  required
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Product / Barter Hamper Details (If barter/hybrid)
              </label>
              <input
                type="text"
                value={productDetails}
                onChange={(e) => setProductDetails(e.target.value)}
                placeholder="e.g. Free gift hamper worth ₹4,500 delivered via courier"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* STEP 7: SCHEDULE */}
        {activeStep === 7 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              Step 7: Schedule & Key Deadlines
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Campaign Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Application Deadline *</label>
                <input
                  type="date"
                  value={applicationDeadline}
                  onChange={(e) => setApplicationDeadline(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Shoot Date</label>
                <input
                  type="date"
                  value={shootDate}
                  onChange={(e) => setShootDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Draft Submission Deadline</label>
                <input
                  type="date"
                  value={submissionDeadline}
                  onChange={(e) => setSubmissionDeadline(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 8: CONTENT INSTRUCTIONS */}
        {activeStep === 8 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              Step 8: Content Instructions & Script Notes
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Campaign Brief & Talking Points
              </label>
              <textarea
                rows={3}
                value={contentInstructions}
                onChange={(e) => setContentInstructions(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Do&apos;s and Don&apos;ts</label>
              <textarea
                rows={2}
                value={doAndDonts}
                onChange={(e) => setDoAndDonts(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* STEP 9: VISIBILITY */}
        {activeStep === 9 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              Step 9: Campaign Visibility
            </h2>

            <div className="space-y-3">
              {[
                {
                  id: 'PUBLIC' as const,
                  title: 'Public (Recommended)',
                  desc: 'Visible to all registered content creators meeting mandatory requirements.',
                },
                {
                  id: 'SELECTED_CATEGORIES' as const,
                  title: 'Category-Based',
                  desc: 'Visible only to creators registered under matching niches.',
                },
                {
                  id: 'INVITE_ONLY' as const,
                  title: 'Invite-Only',
                  desc: 'Hidden from public explore. Accessible only to creators you invite via link or search.',
                },
              ].map((item) => {
                const selected = visibility === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => setVisibility(item.id)}
                    className={`cursor-pointer rounded-2xl border p-4 flex items-start justify-between transition-all ${
                      selected ? 'border-indigo-600 bg-indigo-50/50 shadow-2xs' : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">{item.title}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{item.desc}</div>
                    </div>
                    {selected && <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 10: PREVIEW & PUBLISH */}
        {activeStep === 10 && (
          <div className="space-y-5">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              Step 10: Review Campaign & Publish
            </h2>

            <div className="rounded-2xl bg-slate-50 p-5 border border-slate-200 space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{title || 'Untitled Campaign'}</h3>
                  <span className="text-slate-500">{brandName} &bull; {category} &bull; {campaignType}</span>
                </div>
                <span className="rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[11px] font-bold">
                  {visibility}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-slate-700">
                <div>
                  <span className="text-slate-400 block text-[11px]">Platform</span>
                  <strong>{platform}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Min Followers</span>
                  <strong>{minFollowers.toLocaleString()}+</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Budget Range</span>
                  <strong className="text-emerald-600">₹{budgetMin.toLocaleString()} &ndash; ₹{budgetMax.toLocaleString()}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Deadline</span>
                  <strong>{applicationDeadline}</strong>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                <span className="text-slate-400 block text-[11px]">Deliverables</span>
                <strong>{reelsCount} Reel(s), {storiesCount} Story(ies) &bull; {videoDuration} seconds</strong>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => handlePublish('DRAFT')}
                className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Save className="h-4 w-4" /> Save as Draft
              </button>
              <button
                type="button"
                onClick={() => handlePublish('ACTIVE')}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/30 hover:bg-indigo-700"
              >
                <FileCheck className="h-4 w-4" /> Publish Campaign
              </button>
            </div>
          </div>
        )}

        {/* Wizard Navigation Controls */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-5">
          {activeStep > 1 ? (
            <button
              type="button"
              onClick={() => setActiveStep(activeStep - 1)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" /> Previous Step
            </button>
          ) : (
            <div />
          )}

          {activeStep < 10 && (
            <button
              type="button"
              onClick={() => setActiveStep(activeStep + 1)}
              className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Next: Step {activeStep + 1} <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
