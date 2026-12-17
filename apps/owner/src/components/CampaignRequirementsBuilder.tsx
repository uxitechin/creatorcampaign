'use client';

import React, { useState } from 'react';
import type { CampaignRequirement, RequirementInputType } from '@promo/shared-types';
import { ArrowDown, ArrowUp, ListPlus, Plus, Trash2, X } from 'lucide-react';

export type EditableRequirement = Omit<CampaignRequirement, 'campaignId'>;

const INPUT_TYPE_OPTIONS: Array<{ value: RequirementInputType; label: string }> = [
  { value: 'SHORT_TEXT', label: 'Short Text' },
  { value: 'LONG_TEXT', label: 'Long Text' },
  { value: 'NUMBER', label: 'Number' },
  { value: 'EMAIL', label: 'Email' },
  { value: 'PHONE', label: 'Phone' },
  { value: 'URL', label: 'URL' },
  { value: 'YES_NO', label: 'Yes / No' },
  { value: 'SINGLE_SELECT', label: 'Single Select' },
  { value: 'MULTI_SELECT', label: 'Multiple Select' },
  { value: 'DATE', label: 'Date' },
];

interface CampaignRequirementsBuilderProps {
  requirements: EditableRequirement[];
  onChange: (next: EditableRequirement[]) => void;
  validationErrors?: Record<number, string>;
}

export function CampaignRequirementsBuilder({
  requirements,
  onChange,
  validationErrors = {},
}: CampaignRequirementsBuilderProps) {
  const [optionDrafts, setOptionDrafts] = useState<Record<string, string>>({});

  const addRequirement = () => {
    const newItem: EditableRequirement = {
      id: `req-${Date.now()}-${requirements.length + 1}`,
      title: '',
      description: '',
      inputType: 'SHORT_TEXT',
      options: [],
      isRequired: true,
      displayOrder: requirements.length,
    };
    onChange([...requirements, newItem]);
  };

  const updateRequirement = (index: number, patch: Partial<EditableRequirement>) => {
    onChange(
      requirements.map((item, idx) => {
        if (idx !== index) return item;
        const nextItem = { ...item, ...patch };
        if (
          patch.inputType &&
          patch.inputType !== 'SINGLE_SELECT' &&
          patch.inputType !== 'MULTI_SELECT'
        ) {
          nextItem.options = [];
        }
        return nextItem;
      })
    );
  };

  const removeRequirement = (index: number) => {
    const next = requirements
      .filter((_, idx) => idx !== index)
      .map((item, idx) => ({ ...item, displayOrder: idx }));
    onChange(next);
  };

  const moveRequirement = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= requirements.length) return;
    const copy = [...requirements];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange(copy.map((item, idx) => ({ ...item, displayOrder: idx })));
  };

  const addSelectOption = (reqIndex: number, reqId: string) => {
    const raw = (optionDrafts[reqId] ?? '').trim();
    if (!raw) return;
    const existing = requirements[reqIndex].options;
    if (existing.some((o) => o.toLowerCase() === raw.toLowerCase())) {
      setOptionDrafts((prev) => ({ ...prev, [reqId]: '' }));
      return;
    }
    updateRequirement(reqIndex, { options: [...existing, raw] });
    setOptionDrafts((prev) => ({ ...prev, [reqId]: '' }));
  };

  const removeSelectOption = (reqIndex: number, optIndex: number) => {
    const nextOpts = requirements[reqIndex].options.filter((_, idx) => idx !== optIndex);
    updateRequirement(reqIndex, { options: nextOpts });
  };

  return (
    <section className="rounded-2xl border border-[#EAD9CA] bg-[#FFFDF9]/85 p-4 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EFE3D8] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#D94524]">
            <ListPlus className="h-4 w-4" /> Custom Campaign Requirements
          </div>
          <p className="mt-1 text-xs text-[#665951]">
            Specify the information you want creators to provide when applying to this campaign.
          </p>
        </div>

        <button
          type="button"
          onClick={addRequirement}
          className="clay-btn-secondary inline-flex min-h-[42px] items-center justify-center gap-1.5 px-4 py-2 text-xs font-extrabold text-[#D94524] shrink-0"
        >
          <Plus className="h-4 w-4" /> + Add Requirement
        </button>
      </div>

      {requirements.length === 0 ? (
        <div className="clay-inset p-5 text-center text-xs font-semibold text-[#665951]">
          No custom requirements added yet. Influencers will only see the standard required profile and campaign platform fields unless you click <strong>+ Add Requirement</strong>.
        </div>
      ) : (
        <div className="space-y-4">
          {requirements.map((req, index) => {
            const needsOptions =
              req.inputType === 'SINGLE_SELECT' || req.inputType === 'MULTI_SELECT';
            const cardError = validationErrors[index];

            return (
              <div
                key={req.id}
                className="clay-card p-4 sm:p-5 space-y-3.5 border border-white/90"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#FFE6D9] text-[11px] font-extrabold text-[#C93B1B]">
                      {index + 1}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                        req.isRequired
                          ? 'bg-[#FFE6D9] text-[#C93B1B]'
                          : 'bg-[#EFE4DA] text-[#5C4F47]'
                      }`}
                    >
                      {req.isRequired ? 'Mandatory' : 'Optional'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveRequirement(index, -1)}
                      aria-label={`Move requirement ${index + 1} up`}
                      className="rounded-lg border border-[#EAD9CA] bg-white p-1.5 text-[#544942] hover:bg-[#FAF1E8] disabled:opacity-40"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === requirements.length - 1}
                      onClick={() => moveRequirement(index, 1)}
                      aria-label={`Move requirement ${index + 1} down`}
                      className="rounded-lg border border-[#EAD9CA] bg-white p-1.5 text-[#544942] hover:bg-[#FAF1E8] disabled:opacity-40"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRequirement(index)}
                      aria-label={`Delete requirement ${index + 1}`}
                      className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {cardError ? (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-[11px] font-bold text-rose-700">
                    {cardError}
                  </div>
                ) : null}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-[#433A34] mb-1">
                      Requirement Title *
                    </label>
                    <input
                      type="text"
                      value={req.title}
                      onChange={(e) => updateRequirement(index, { title: e.target.value })}
                      placeholder="e.g. Your City, Have you visited our restaurant?"
                      className="clay-input w-full px-3 py-2 text-xs font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#433A34] mb-1">
                      Expected Input Type *
                    </label>
                    <select
                      value={req.inputType}
                      onChange={(e) =>
                        updateRequirement(index, {
                          inputType: e.target.value as RequirementInputType,
                        })
                      }
                      className="clay-input w-full px-3 py-2 text-xs font-semibold"
                    >
                      {INPUT_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-[#433A34] mb-1">
                      Description / Helper Text (Optional)
                    </label>
                    <input
                      type="text"
                      value={req.description}
                      onChange={(e) => updateRequirement(index, { description: e.target.value })}
                      placeholder="Explain what creators should share here..."
                      className="clay-input w-full px-3 py-2 text-xs font-semibold"
                    />
                  </div>

                  <label className="clay-inset flex min-h-[38px] cursor-pointer items-center justify-between gap-2 px-3 py-2 text-xs font-bold text-[#1F1A17]">
                    <span>Mandatory field</span>
                    <input
                      type="checkbox"
                      checked={req.isRequired}
                      onChange={(e) => updateRequirement(index, { isRequired: e.target.checked })}
                      className="h-4 w-4 accent-[#F15A24]"
                    />
                  </label>
                </div>

                {needsOptions ? (
                  <div className="rounded-xl bg-[#FAF2EA] p-3.5 border border-[#EAD9CA] space-y-2.5">
                    <div className="text-[11px] font-extrabold text-[#433A34]">
                      Options for {req.inputType === 'SINGLE_SELECT' ? 'Dropdown' : 'Checkboxes'} (minimum 2)
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={optionDrafts[req.id] ?? ''}
                        onChange={(e) =>
                          setOptionDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addSelectOption(index, req.id);
                          }
                        }}
                        placeholder="Type an option and click Add"
                        className="clay-input flex-1 min-w-[180px] px-3 py-1.5 text-xs font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() => addSelectOption(index, req.id)}
                        className="clay-btn-secondary px-3 py-1.5 text-xs font-bold text-[#D94524]"
                      >
                        + Add Option
                      </button>
                    </div>

                    {req.options.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {req.options.map((opt, optIdx) => (
                          <span
                            key={`${opt}-${optIdx}`}
                            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#1F1A17] ring-1 ring-[#E6D4C6]"
                          >
                            {opt}
                            <button
                              type="button"
                              onClick={() => removeSelectOption(index, optIdx)}
                              aria-label={`Remove option ${opt}`}
                              className="text-[#847267] hover:text-rose-700"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-[#75665D]">No options added yet.</p>
                    )}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
