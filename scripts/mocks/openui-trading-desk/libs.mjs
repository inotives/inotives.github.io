// Builds the two libraries and their system prompts, for capture.mjs and measure.mjs.
import React from 'react';
import { z } from 'zod/v4';
import { defineComponent, createLibrary, useTriggerAction, useIsStreaming, createParser, generateSystemPrompt } from '@openuidev/react-lang';
import { openuiChatLibrary, openuiChatPromptOptions } from '@openuidev/react-ui/genui-lib';
import { createDeskLibrary, DESK_TOOLS, DESK_PREAMBLE, DESK_RULES, DESK_EXAMPLES } from '../../../public/mocks/data/openui-desk-library.js';

// Same instruction as the shadcn AI SDK post's baseline (scripts/mocks/shadcn-ai-sdk-chat/capture.mjs).
export const BASELINE_SYSTEM = "You are the assistant inside a crypto trading app's chat panel. Answer the user's question about crypto markets concisely. You have no live data or tools; if you would need live data, say what you would fetch and give a plausible illustrative answer clearly marked as illustrative.";

const desk = createDeskLibrary({ React, defineComponent, createLibrary, useTriggerAction, useIsStreaming, z });

export const LIBS = {
  stock: {
    label: 'OpenUI built-in chat library (openuiChatLibrary), no tools',
    library: openuiChatLibrary,
    system: generateSystemPrompt({ library: openuiChatLibrary.toSpec(), promptOptions: { ...openuiChatPromptOptions, preamble: BASELINE_SYSTEM } }),
  },
  desk: {
    label: 'Custom trading-desk library (10 components), 3 tools',
    library: desk,
    system: generateSystemPrompt({ library: desk.toSpec(), promptOptions: { preamble: DESK_PREAMBLE, additionalRules: DESK_RULES, examples: DESK_EXAMPLES, tools: DESK_TOOLS } }),
  },
};
for (const l of Object.values(LIBS)) l.parser = createParser(l.library.toJSONSchema(), l.library.root);
