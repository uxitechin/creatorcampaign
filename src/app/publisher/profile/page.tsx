'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Building2, Briefcase, Users, Save, ShieldCheck, Globe, MapPin, Mail, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { PublisherType } from '@/types';

export default function PublisherProfilePage() {
  const { publisherProfile, currentUser, updatePublisherProfile } = useApp();

  const [publisherType, setPublisherType] = useState<PublisherType>(publisherProfile.publisher_type);
  const [orgName, setOrgName] = useState(publisherProfile.organization_name || '');
  const [contactName, setContactName] = useState(currentUser.full_name || '');
  const [email, setEmail] = useState(currentUser.email || '');
  const [phone, setPhone] = useState(publisherProfile.phone || '+91 98111 22233');
  const [websiteUrl, setWebsiteUrl] = useState(publisherProfile.website_url || '');
  const [city, setCity] = useState(publisherProfile.city || 'Hyderabad');
  const [stateName, setStateName] = useState(publisherProfile.state || 'Telangana');
  const [country, setCountry] = useState(publisherProfile.country || 'India');
  const [description, setDescription] = useState(
    publisherProfile.description || 'Regional influencer marketing and brand campaign lead orchestrating campaigns across South India.'
  );

  // Type-specific fields (Req §3 Step 3)
  const [industry, setIndustry] = useState(publisherProfile.industry || 'Consumer Electronics / Retail');
  const [services, setServices] = useState(publisherProfile.services || 'Influencer Marketing, Campaign Strategy, Reel Production');
  const [representedBrands, setRepresentedBrands] = useState(
    publisherProfile.represented_brands || 'FreshRoot Organics, NovaTech Mobiles, Telangana Tourism'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updatePublisherProfile({
      organization_name: orgName,
      publisher_type: publisherType,
      website_url: websiteUrl,
      city,
      state: stateName,
      country,
      phone,
      description,
      industry: publisherType === 'BRAND' ? industry : undefined,
      services: publisherType === 'AGENCY' ? services : undefined,
      represented_brands: publisherType !== 'BRAND' ? representedBrands : undefined,
      full_name: contactName,
    });
    toast.success('Organization profile updated successfully!');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Organization Settings</span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">Publisher & Brand Profile</h1>
          <p className="mt-1 text-xs text-slate-500">
            Define your business identity as a direct Brand, an Agency, or an Independent Coordinator.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700 w-fit">
          <ShieldCheck className="h-4 w-4" /> Verified Organization
        </span>
      </div>

      <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
        {/* Publisher Type Switcher */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">Publisher Classification *</label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { type: 'BRAND' as const, label: 'Direct Brand / Business', icon: Building2 },
              { type: 'AGENCY' as const, label: 'Marketing Agency', icon: Briefcase },
              { type: 'COORDINATOR' as const, label: 'Independent Coordinator', icon: Users },
            ].map((item) => {
              const Icon = item.icon;
              const isSelected = publisherType === item.type;
              return (
                <button
                  type="button"
                  key={item.type}
                  onClick={() => setPublisherType(item.type)}
                  className={`flex items-center gap-2.5 rounded-xl border p-3 text-xs font-semibold text-left transition-all ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-800 font-bold shadow-2xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${isSelected ? 'text-indigo-600' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Basic Organization Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {publisherType === 'BRAND' ? 'Official Brand Name *' : 'Organization / Practice Name *'}
            </label>
            <input
              type="text"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Contact Person *</label>
            <input
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Official Email</label>
            <input
              type="email"
              value={email}
              disabled
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-500 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone Number</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>
        </div>

        {/* Dynamic Fields tailored by Publisher Type (Req §3 Step 3) */}
        {publisherType === 'BRAND' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Brand Industry / Sector</label>
            <input
              type="text"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="e.g. Organic Food, Consumer Tech, Apparel, Fintech"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>
        )}

        {publisherType === 'AGENCY' && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Services Offered</label>
              <input
                type="text"
                value={services}
                onChange={(e) => setServices(e.target.value)}
                placeholder="e.g. Influencer Marketing, Creative Direction, Media Buying"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Key Client Brands Represented</label>
              <input
                type="text"
                value={representedBrands}
                onChange={(e) => setRepresentedBrands(e.target.value)}
                placeholder="e.g. Client Brands you manage campaigns for"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>
        )}

        {publisherType === 'COORDINATOR' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Clients & Brands Represented</label>
            <input
              type="text"
              value={representedBrands}
              onChange={(e) => setRepresentedBrands(e.target.value)}
              placeholder="e.g. Regional politicians, local retail outlets, event organizers"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
            <input
              type="text"
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Website URL</label>
            <input
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://company.com"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">About Organization</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
          />
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-100">
          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white shadow-md shadow-indigo-600/25 hover:bg-indigo-700 transition-colors"
          >
            <Save className="h-4 w-4" /> Save Organization Profile
          </button>
        </div>
      </form>
    </div>
  );
}
