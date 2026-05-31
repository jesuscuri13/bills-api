import type { Milestone } from '../entities';

export interface IMilestoneRepository {
  save(milestone: Milestone): Promise<Milestone>;
  update(milestone: Milestone): Promise<Milestone>;
  findById(id: string): Promise<Milestone | null>;
  findByWorkspaceId(workspaceId: string, includeUnpaidOnly?: boolean): Promise<Milestone[]>;
  findPendingForMonth(workspaceId: string, year: number, month: number): Promise<Milestone[]>;
}
