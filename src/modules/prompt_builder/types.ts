export type PromptComponentKind =
  | 'framework'
  | 'rule'
  | 'pipeline'
  | 'skill'
  | 'always_do'
  | 'avoid'
  | 'output_format'
  | 'good_example'
  | 'bad_example';

export interface PromptVariableDef {
  key: string;
  label: string;
  placeholder?: string;
}

export interface PromptComponent {
  id: string;
  kind: PromptComponentKind;
  title: string;
  category: string;
  content: string;
  variables?: PromptVariableDef[];
  isBuiltIn?: boolean;
  createdAt: string;
}

export interface PromptAttachment {
  id: string;
  fileName: string;
  purpose: string;
}

export type PromptOutputStyle = 'markdown' | 'xml';

export interface PromptDraftInput {
  task: string;
  context: string;
  attachments: PromptAttachment[];
  selectedComponentIds: string[];
  variableValues: Record<string, string>;
  customByKind: Partial<Record<PromptComponentKind, string>>;
  recommendation: string;
  expectedOutcome: string;
  outputStyle: PromptOutputStyle;
}

export interface PromptTemplate {
  id: string;
  name: string;
  category: string;
  description?: string;
  draft: PromptDraftInput;
  isBuiltIn?: boolean;
  createdAt: string;
}

export interface PromptHistoryItem {
  id: string;
  title: string;
  renderedPrompt: string;
  finalOutput?: string;
  draft: PromptDraftInput;
  createdAt: string;
}

export interface PromptBuilderState {
  categories: string[];
  components: PromptComponent[];
  templates: PromptTemplate[];
  history: PromptHistoryItem[];
}

export const PROMPT_KIND_META: Record<
  PromptComponentKind,
  { label: string; shortLabel: string; sectionTitle: string; xmlTag: string }
> = {
  framework: {
    label: 'Framework',
    shortLabel: 'Framework',
    sectionTitle: 'FRAMEWORK BERPIKIR',
    xmlTag: 'framework'
  },
  skill: {
    label: 'Skills & Peran AI',
    shortLabel: 'Skills',
    sectionTitle: 'PERAN & KEAHLIAN (SKILLS)',
    xmlTag: 'skills'
  },
  rule: {
    label: 'Rules (Aturan Wajib)',
    shortLabel: 'Rules',
    sectionTitle: 'ATURAN WAJIB (RULES)',
    xmlTag: 'rules'
  },
  pipeline: {
    label: 'Pipelines (Alur Kerja)',
    shortLabel: 'Pipelines',
    sectionTitle: 'ALUR KERJA (PIPELINE)',
    xmlTag: 'pipeline'
  },
  always_do: {
    label: 'Yang Selalu Dikerjakan',
    shortLabel: 'Selalu Kerjakan',
    sectionTitle: 'YANG SELALU DIKERJAKAN',
    xmlTag: 'always_do'
  },
  avoid: {
    label: 'Yang Perlu Dihindari',
    shortLabel: 'Hindari',
    sectionTitle: 'YANG PERLU DIHINDARI',
    xmlTag: 'avoid'
  },
  output_format: {
    label: 'Format Output',
    shortLabel: 'Format',
    sectionTitle: 'FORMAT OUTPUT',
    xmlTag: 'output_format'
  },
  good_example: {
    label: 'Contoh yang Baik',
    shortLabel: 'Contoh Baik',
    sectionTitle: 'CONTOH YANG BAIK',
    xmlTag: 'good_examples'
  },
  bad_example: {
    label: 'Contoh yang Buruk',
    shortLabel: 'Contoh Buruk',
    sectionTitle: 'CONTOH YANG BURUK (JANGAN DITIRU)',
    xmlTag: 'bad_examples'
  }
};
