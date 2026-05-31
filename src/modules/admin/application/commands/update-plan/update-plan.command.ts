export class UpdatePlanCommand {
  constructor(
    public readonly plan: string,
    public readonly updates: {
      monthlyPriceCents?: number;
      yearlyPriceCents?: number;
      maxWorkspaces?: number;
      maxMembersPerWorkspace?: number;
      maxAccountsPerWorkspace?: number;
      canInviteMembers?: boolean;
      canExportData?: boolean;
      canUseRecurring?: boolean;
      canViewReports?: boolean;
      canManageContacts?: boolean;
      displayName?: string;
    },
  ) {}
}
