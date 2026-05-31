export class PlanConfigDto {
  plan: string;
  displayName: string;
  monthlyPriceCents: number;
  yearlyPriceCents: number;
  maxWorkspaces: number;
  maxMembersPerWorkspace: number;
  maxAccountsPerWorkspace: number;
  historyMonths: number;
  canExportData: boolean;
  canUseRecurring: boolean;
  canInviteMembers: boolean;
  canViewReports: boolean;
  canManageContacts: boolean;
}
