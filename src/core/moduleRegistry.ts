import type { ComponentType } from 'react';

export interface FeatureModule {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  accentColor: string;
  icon: ComponentType<{ className?: string }>;
  Component: ComponentType;
  status: 'active' | 'coming_soon';
  badge?: 'BETA' | 'RECOMMENDED';
}

export class ModuleRegistry {
  private readonly modules: FeatureModule[] = [];

  register(module: FeatureModule): void {
    const exists = this.modules.some((m) => m.id === module.id);
    if (exists) return;
    this.modules.push(module);
  }

  getAll(): readonly FeatureModule[] {
    return this.modules;
  }

  getActive(): readonly FeatureModule[] {
    return this.modules.filter((m) => m.status === 'active');
  }

  getById(id: string): FeatureModule | undefined {
    return this.modules.find((m) => m.id === id);
  }
}

export const appModuleRegistry = new ModuleRegistry();
